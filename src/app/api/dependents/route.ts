import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { makePassNumber } from '@/lib/permit';

const schema = z.object({
  fullName: z.string().min(2).max(120),
  phone: z.string().min(7).max(20),
  relationship: z.enum(['SPOUSE', 'CHILD', 'SIBLING', 'PARENT', 'DOMESTIC_STAFF', 'OTHER']),
  photoUrl: z.string().url().optional(),
});

export async function GET() {
  const u = await getSession();
  if (!u || u.role !== 'RESIDENT' || !u.resident) {
    return NextResponse.json({ error: 'Residents only' }, { status: 403 });
  }
  const { prisma } = await import('@/lib/prisma');
  const dependents = await prisma.dependent.findMany({
    where: { residentId: u.resident.id },
    include: { resident: { include: { user: true } }, entries: { orderBy: { entryAt: 'desc' }, take: 1 } },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ dependents });
}

export async function POST(req: Request) {
  const u = await getSession();
  if (!u || u.role !== 'RESIDENT' || !u.resident) {
    return NextResponse.json({ error: 'Residents only' }, { status: 403 });
  }
  try {
    const input = schema.parse(await req.json());
    const { prisma } = await import('@/lib/prisma');
    const dependent = await prisma.dependent.create({
      data: {
        passNumber: makePassNumber(),
        residentId: u.resident.id,
        fullName: input.fullName,
        phone: input.phone,
        relationship: input.relationship,
        photoUrl: input.photoUrl ?? null,
        status: 'PENDING',
      },
      include: { resident: { include: { user: true } } },
    });
    await prisma.auditLog.create({
      data: { userId: u.id, action: 'REGISTER_DEPENDENT', targetType: 'Dependent', targetId: dependent.id },
    });
    return NextResponse.json({ dependent }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed to register' }, { status: 400 });
  }
}
