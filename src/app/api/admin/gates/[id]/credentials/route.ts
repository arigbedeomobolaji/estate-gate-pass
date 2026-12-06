import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const u = await getSession();
  if (!u || u.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }

  const { id } = await params;

  const body = z.object({
    username: z.string().min(3),
    password: z.string().min(8),
  }).safeParse(await req.json());

  if (!body.success) {
    return NextResponse.json({ error: 'Username min 3 chars, password min 8 chars' }, { status: 400 });
  }

  const { username, password } = body.data;

  const { prisma } = await import('@/lib/prisma');
  const bcrypt = (await import('bcryptjs')).default;

  const gate = await prisma.gate.findUnique({ where: { id } });
  if (!gate) return NextResponse.json({ error: 'Gate not found' }, { status: 404 });

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.gate.update({
    where: { id },
    data: { username, passwordHash },
  });

  await prisma.auditLog.create({
    data: {
      userId: u.id,
      action: 'SET_GATE_CREDENTIALS',
      targetType: 'Gate',
      targetId: id,
      gateId: id,
    },
  });

  return NextResponse.json({ ok: true });
}
