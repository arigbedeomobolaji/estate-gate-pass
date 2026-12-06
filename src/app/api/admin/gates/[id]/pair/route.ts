import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import crypto from 'crypto';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const u = await getSession();
  if (!u || u.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }

  const { id } = await params;

  const { prisma } = await import('@/lib/prisma');
  const gate = await prisma.gate.findUnique({ where: { id } });
  if (!gate) return NextResponse.json({ error: 'Gate not found' }, { status: 404 });

  const setupToken = crypto.randomBytes(32).toString('hex');
  // Only generate a new deviceToken if gate doesn't have one yet
  const deviceToken = gate.deviceToken ?? crypto.randomBytes(32).toString('hex');
  const setupTokenExpiry = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours

  await prisma.gate.update({
    where: { id },
    data: { setupToken, deviceToken, setupTokenExpiry },
  });

  await prisma.auditLog.create({
    data: {
      userId: u.id,
      action: 'PAIR_GATE_DEVICE',
      targetType: 'Gate',
      targetId: id,
      gateId: id,
    },
  });

  return NextResponse.json({ setupUrl: `/gate-setup/${setupToken}` });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const u = await getSession();
  if (!u || u.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }

  const { id } = await params;
  const { prisma } = await import('@/lib/prisma');

  const gate = await prisma.gate.findUnique({ where: { id } });
  if (!gate) return NextResponse.json({ error: 'Gate not found' }, { status: 404 });

  await prisma.gate.update({
    where: { id },
    data: { deviceToken: null, devicePairedAt: null, setupToken: null, setupTokenExpiry: null },
  });

  await prisma.auditLog.create({
    data: { userId: u.id, action: 'UPDATE_GATE', targetType: 'Gate', targetId: id, metadata: { action: 'reset_pairing' } },
  });

  return NextResponse.json({ ok: true });
}
