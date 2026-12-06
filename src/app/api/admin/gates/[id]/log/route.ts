import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getSession();
  if (!u || u.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const from = searchParams.get('from');
  const to = searchParams.get('to');

  const dateFilter = {
    ...(from ? { gte: new Date(from) } : {}),
    ...(to   ? { lte: new Date(new Date(to).setHours(23, 59, 59, 999)) } : {}),
  };

  const { prisma } = await import('@/lib/prisma');

  // Confirm gate exists
  const gate = await prisma.gate.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!gate) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // All visits where this gate was the entry or exit gate
  const visits = await prisma.visit.findMany({
    where: {
      OR: [
        { entryGateId: id, ...(from || to ? { entryAt: dateFilter } : {}) },
        { exitGateId: id,  ...(from || to ? { exitAt:  dateFilter } : {}) },
      ],
    },
    include: {
      permit: {
        include: {
          visitor:  { select: { fullName: true, phone: true } },
          resident: { include: { user: { select: { fullName: true } } } },
        },
      },
      entryGuard: { include: { user: { select: { fullName: true, serviceNumber: true } } } },
      exitGuard:  { include: { user: { select: { fullName: true, serviceNumber: true } } } },
    },
    orderBy: { updatedAt: 'desc' },
    take: 500,
  });

  // All dependent entries at this gate
  const depEntries = await prisma.dependentEntry.findMany({
    where: {
      gateId: id,
      ...(from || to ? { entryAt: dateFilter } : {}),
    },
    include: {
      dependent: {
        include: {
          resident: { include: { user: { select: { fullName: true } } } },
        },
      },
      guard: { include: { user: { select: { fullName: true, serviceNumber: true } } } },
    },
    orderBy: { entryAt: 'desc' },
    take: 500,
  });

  // Flatten visits into discrete events
  type Event = {
    id: string;
    type: 'ENTRY' | 'EXIT' | 'DENIED' | 'DEP_ENTRY' | 'DEP_EXIT';
    at: string;
    personName: string;
    personPhone: string;
    residentName: string;
    houseNumber: string;
    guardName: string | null;
    guardServiceNumber: string | null;
    permitNumber: string | null;
    denialReason: string | null;
  };

  const events: Event[] = [];

  for (const v of visits) {
    const base = {
      personName: v.permit.visitor.fullName,
      personPhone: v.permit.visitor.phone,
      residentName: v.permit.resident.user.fullName,
      houseNumber: v.permit.resident.houseNumber,
      permitNumber: v.permit.permitNumber,
      denialReason: null as string | null,
    };

    if (v.status === 'DENIED' && v.entryGateId === id && v.entryAt) {
      events.push({
        id: `${v.id}-denied`,
        type: 'DENIED',
        at: v.entryAt.toISOString(),
        ...base,
        guardName: v.entryGuard?.user.fullName ?? null,
        guardServiceNumber: v.entryGuard?.user.serviceNumber ?? null,
        denialReason: v.denialReason ?? null,
      });
    } else {
      if (v.entryGateId === id && v.entryAt) {
        events.push({
          id: `${v.id}-entry`,
          type: 'ENTRY',
          at: v.entryAt.toISOString(),
          ...base,
          guardName: v.entryGuard?.user.fullName ?? null,
          guardServiceNumber: v.entryGuard?.user.serviceNumber ?? null,
        });
      }
      if (v.exitGateId === id && v.exitAt) {
        events.push({
          id: `${v.id}-exit`,
          type: 'EXIT',
          at: v.exitAt.toISOString(),
          ...base,
          guardName: v.exitGuard?.user.fullName ?? null,
          guardServiceNumber: v.exitGuard?.user.serviceNumber ?? null,
        });
      }
    }
  }

  for (const d of depEntries) {
    const base = {
      personName: d.dependent.fullName,
      personPhone: '',
      residentName: d.dependent.resident.user.fullName,
      houseNumber: d.dependent.resident.houseNumber,
      permitNumber: null,
      denialReason: null,
      guardName: d.guard?.user.fullName ?? null,
      guardServiceNumber: d.guard?.user.serviceNumber ?? null,
    };
    events.push({ id: `dep-${d.id}-entry`, type: 'DEP_ENTRY', at: d.entryAt.toISOString(), ...base });
    if (d.exitAt) {
      events.push({ id: `dep-${d.id}-exit`, type: 'DEP_EXIT', at: d.exitAt.toISOString(), ...base });
    }
  }

  events.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  return NextResponse.json({ gate, events });
}
