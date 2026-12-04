import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const schema = z.object({
  purpose: z.string().min(2).max(200).optional(),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  visitEndDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  vehicleRegistration: z.string().max(20).nullable().optional(),
  vehicleType: z.string().max(50).nullable().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getSession();
  if (!u || u.role !== 'RESIDENT') return NextResponse.json({ error: 'Residents only' }, { status: 403 });

  const { id } = await params;

  let input;
  try {
    input = schema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }

  const { prisma } = await import('@/lib/prisma');

  const permit = await prisma.permit.findFirst({
    where: { id, resident: { userId: u.id } },
    include: { visit: true },
  });

  if (!permit) return NextResponse.json({ error: 'Permit not found' }, { status: 404 });
  if (permit.status === 'CANCELLED') return NextResponse.json({ error: 'Cannot edit a cancelled permit' }, { status: 409 });
  if (permit.visit && permit.visit.status !== 'EXPECTED') {
    return NextResponse.json({ error: 'Cannot edit after visitor has arrived' }, { status: 409 });
  }

  // Single-day time order check
  const newStart = input.startTime ?? permit.startTime;
  const newEnd = input.endTime ?? permit.endTime;
  const resolvedEndDate = input.visitEndDate !== undefined
    ? input.visitEndDate
    : (permit.visitEndDate?.toISOString().slice(0, 10) ?? null);
  if (!resolvedEndDate && newStart >= newEnd) {
    return NextResponse.json({ error: 'Start time must be before end time' }, { status: 400 });
  }

  await prisma.permit.update({
    where: { id },
    data: {
      ...(input.purpose !== undefined && { purpose: input.purpose }),
      ...(input.visitDate !== undefined && { visitDate: new Date(input.visitDate) }),
      ...(input.visitEndDate !== undefined && { visitEndDate: input.visitEndDate ? new Date(input.visitEndDate) : null }),
      ...(input.startTime !== undefined && { startTime: input.startTime }),
      ...(input.endTime !== undefined && { endTime: input.endTime }),
      ...(input.vehicleRegistration !== undefined && { vehicleRegistration: input.vehicleRegistration }),
      ...(input.vehicleType !== undefined && { vehicleType: input.vehicleType }),
    },
  });

  await prisma.auditLog.create({
    data: { userId: u.id, action: 'UPDATE_PERMIT', targetType: 'Permit', targetId: id },
  });

  return NextResponse.json({ ok: true });
}
