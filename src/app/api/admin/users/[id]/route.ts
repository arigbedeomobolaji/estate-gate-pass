import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';

const actionSchema = z.object({
  action: z.enum(['activate', 'deactivate', 'reset-password', 'update']),
});

const updateSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  email: z.string().email().or(z.literal('')).optional(),
  serviceNumber: z.string().max(50).optional().nullable(),
  houseNumber: z.string().max(60).optional(),
  phone: z.string().max(20).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getSession();
  if (!u || u.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const { action } = actionSchema.parse(body);
  const { prisma } = await import('@/lib/prisma');

  if (action === 'activate' || action === 'deactivate') {
    const active = action === 'activate';
    await prisma.user.update({ where: { id }, data: { active } });
    await prisma.auditLog.create({
      data: { userId: u.id, action: 'DEACTIVATE_USER', targetType: 'User', targetId: id, metadata: { active } },
    });
    return NextResponse.json({ ok: true, active });
  }

  if (action === 'reset-password') {
    const bcrypt = (await import('bcryptjs')).default;
    const crypto = (await import('node:crypto')).default;
    const tempPassword = crypto.randomBytes(5).toString('hex').toUpperCase();
    await prisma.user.update({
      where: { id },
      data: { passwordHash: await bcrypt.hash(tempPassword, 12), mustChangePassword: true },
    });
    await prisma.auditLog.create({
      data: { userId: u.id, action: 'CHANGE_PASSWORD', targetType: 'User', targetId: id, metadata: { reset: true } },
    });
    return NextResponse.json({ ok: true, tempPassword });
  }

  if (action === 'update') {
    const fields = updateSchema.parse(body);

    const userUpdate: Record<string, unknown> = {};
    if (fields.fullName !== undefined) userUpdate.fullName = fields.fullName;
    if (fields.email !== undefined) userUpdate.email = fields.email ? fields.email.toLowerCase() : null;
    if (fields.serviceNumber !== undefined) userUpdate.serviceNumber = fields.serviceNumber || null;

    const user = await prisma.user.findUnique({
      where: { id },
      select: { role: true, resident: { select: { id: true } } },
    });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    await prisma.user.update({ where: { id }, data: userUpdate });

    if (user.role === 'RESIDENT' && user.resident) {
      const residentUpdate: Record<string, unknown> = {};
      if (fields.houseNumber !== undefined) residentUpdate.houseNumber = fields.houseNumber;
      if (fields.phone !== undefined) residentUpdate.phone = fields.phone;
      if (Object.keys(residentUpdate).length > 0) {
        await prisma.resident.update({ where: { id: user.resident.id }, data: residentUpdate });
      }
    }

    await prisma.auditLog.create({
      data: {
        userId: u.id,
        action: 'UPDATE_RESIDENT',
        targetType: 'User',
        targetId: id,
        metadata: { fields: Object.keys({ ...userUpdate, ...(fields.houseNumber ? { houseNumber: fields.houseNumber } : {}) }) },
      },
    });

    const updated = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, fullName: true, role: true, userType: true,
        serviceNumber: true, mustChangePassword: true, active: true, createdAt: true,
        resident: { select: { id: true, houseNumber: true, phone: true } },
        guard: { select: { id: true, assignedGateId: true, assignedGate: { select: { name: true } } } },
      },
    });
    return NextResponse.json({ ok: true, user: updated });
  }
}
