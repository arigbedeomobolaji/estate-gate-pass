import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';

const approveSchema = z.object({
  action: z.literal('approve'),
  startDate: z.string(),
  endDate: z.string(),
});

const revokeSchema = z.object({
  action: z.literal('revoke'),
});

const renewSchema = z.object({
  action: z.literal('renew'),
  endDate: z.string(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getSession();
  if (!u || u.role !== 'ADMIN') return NextResponse.json({ error: 'Admins only' }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const { prisma } = await import('@/lib/prisma');

  const existing = await prisma.dependent.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (body.action === 'approve') {
    const input = approveSchema.parse(body);
    const dependent = await prisma.dependent.update({
      where: { id },
      data: {
        status: 'ACTIVE',
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        approvedById: u.id,
        approvedAt: new Date(),
      },
    });
    await prisma.auditLog.create({
      data: { userId: u.id, action: 'APPROVE_DEPENDENT', targetType: 'Dependent', targetId: id },
    });
    // Notify resident
    await prisma.notification.create({
      data: {
        userId: (await prisma.resident.findUnique({ where: { id: existing.residentId }, select: { userId: true } }))!.userId,
        type: 'DEPENDENT_APPROVED',
        title: 'Dependent pass approved',
        message: `${existing.fullName}'s base pass has been approved and is valid until ${input.endDate}.`,
        metadata: { dependentId: id },
      },
    });
    return NextResponse.json({ dependent });
  }

  if (body.action === 'revoke') {
    revokeSchema.parse(body);
    const dependent = await prisma.dependent.update({
      where: { id },
      data: { status: 'REVOKED' },
    });
    await prisma.auditLog.create({
      data: { userId: u.id, action: 'REVOKE_DEPENDENT', targetType: 'Dependent', targetId: id },
    });
    return NextResponse.json({ dependent });
  }

  if (body.action === 'renew') {
    const input = renewSchema.parse(body);
    const dependent = await prisma.dependent.update({
      where: { id },
      data: {
        status: 'ACTIVE',
        endDate: new Date(input.endDate),
        approvedById: u.id,
        approvedAt: new Date(),
      },
    });
    await prisma.auditLog.create({
      data: { userId: u.id, action: 'RENEW_DEPENDENT', targetType: 'Dependent', targetId: id },
    });
    await prisma.notification.create({
      data: {
        userId: (await prisma.resident.findUnique({ where: { id: existing.residentId }, select: { userId: true } }))!.userId,
        type: 'DEPENDENT_RENEWED',
        title: 'Dependent pass renewed',
        message: `${existing.fullName}'s base pass has been renewed and is now valid until ${input.endDate}.`,
        metadata: { dependentId: id },
      },
    });
    return NextResponse.json({ dependent });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
