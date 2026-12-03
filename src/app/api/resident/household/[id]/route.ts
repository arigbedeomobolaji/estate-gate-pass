import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';

const schema = z.object({ action: z.enum(['deactivate', 'activate']) });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getSession();
  if (!u || u.role !== 'RESIDENT' || !u.resident) {
    return NextResponse.json({ error: 'Residents only' }, { status: 403 });
  }
  const { id } = await params;
  try {
    const { action } = schema.parse(await req.json());
    const { prisma } = await import('@/lib/prisma');

    // Confirm this member actually belongs to this resident
    const member = await prisma.resident.findUnique({
      where: { id },
      select: { id: true, linkedByResidentId: true, user: { select: { id: true, active: true } } },
    });
    if (!member || member.linkedByResidentId !== u.resident.id) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const active = action === 'activate';
    await prisma.user.update({ where: { id: member.user.id }, data: { active } });

    await prisma.auditLog.create({
      data: {
        userId: u.id,
        action: 'DEACTIVATE_HOUSEHOLD_MEMBER',
        targetType: 'User',
        targetId: member.user.id,
        metadata: { action, managedByResident: u.resident.id },
      },
    });

    return NextResponse.json({ active });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Action failed' }, { status: 400 });
  }
}
