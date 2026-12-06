import { NextResponse } from 'next/server';
import { getSession, getGateOrGuardActor } from '@/lib/auth';
import { verifyDemoPermit } from '@/lib/demo-store';
import { hashToken, validTimeWindow } from '@/lib/permit';

export async function POST(req: Request) {
  const actor = await getGateOrGuardActor();
  if (!actor) {
    const u = await getSession();
    if (!u || u.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
  }
  const { token } = await req.json();
  if (!token) return NextResponse.json({ error: 'Token required' }, { status: 400 });

  if (process.env.DEMO_MODE === 'true') return NextResponse.json(verifyDemoPermit(token));

  const { prisma } = await import('@/lib/prisma');
  const p = await prisma.permit.findFirst({
    where: { OR: [{ permitNumber: token }, { qrTokenHash: hashToken(token) }] },
    include: {
      visitor: true,
      resident: { include: { user: true } },
      visit: { include: { entryGate: true, exitGate: true } },
    },
  });

  if (!p) {
    // Fall back to dependent pass by passNumber
    const dep = await prisma.dependent.findUnique({
      where: { passNumber: token },
      include: {
        resident: { include: { user: true } },
        entries: { where: { exitAt: null }, orderBy: { entryAt: 'desc' }, take: 1 },
      },
    });

    if (!dep) return NextResponse.json({ ok: false, code: 'NOT_FOUND' });

    const passExpired = dep.endDate != null && dep.endDate < new Date();
    const isInside = dep.entries.length > 0;

    let code: string;
    if (dep.status === 'PENDING') code = 'PENDING';
    else if (dep.status === 'REVOKED' || dep.status === 'EXPIRED') code = dep.status;
    else if (passExpired) code = 'EXPIRED';
    else if (isInside) code = 'INSIDE';
    else code = 'VALID';

    return NextResponse.json({
      ok: code === 'VALID',
      code,
      type: 'dependent',
      dependent: {
        id: dep.id,
        passNumber: dep.passNumber,
        fullName: dep.fullName,
        photoUrl: dep.photoUrl ?? null,
        relationship: dep.relationship,
        phone: dep.phone,
        status: dep.status,
        startDate: dep.startDate?.toISOString() ?? null,
        endDate: dep.endDate?.toISOString() ?? null,
        resident: { fullName: dep.resident.user.fullName, houseNumber: dep.resident.houseNumber },
        isInside,
      },
    });
  }

  const code = p.status === 'CANCELLED'
    ? 'CANCELLED'
    : validTimeWindow(
        p.visitDate.toISOString().slice(0, 10),
        p.startTime,
        p.endTime,
        new Date(),
        p.visitEndDate?.toISOString().slice(0, 10),
      );

  const used = p.visit?.status === 'INSIDE' || p.visit?.status === 'EXITED';
  const overstaying = p.visit?.status === 'INSIDE' && code === 'EXPIRED';

  return NextResponse.json({
    ok: code === 'VALID' && !used,
    code: used ? 'ALREADY_USED' : code,
    overstaying,
    permit: {
      id: p.id,
      permitNumber: p.permitNumber,
      purpose: p.purpose,
      visitDate: p.visitDate.toISOString().slice(0, 10),
      visitEndDate: p.visitEndDate?.toISOString().slice(0, 10) ?? null,
      startTime: p.startTime,
      endTime: p.endTime,
      vehicleRegistration: p.vehicleRegistration,
      vehicleType: p.vehicleType,
      visitorPhotoUrl: p.visitorPhotoUrl,
      visitor: { id: p.visitor.id, fullName: p.visitor.fullName, phone: p.visitor.phone },
      resident: { id: p.resident.id, fullName: p.resident.user.fullName, houseNumber: p.resident.houseNumber },
      visit: p.visit ? { status: p.visit.status, entryAt: p.visit.entryAt, exitAt: p.visit.exitAt } : null,
    },
  });
}
