import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';

const schema = z.object({
  name: z.string().min(2).max(60).optional(),
  description: z.string().max(160).optional(),
  active: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getSession();
  if (!u || u.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { id } = await params;
  try {
    const data = schema.parse(await req.json());
    const { prisma } = await import('@/lib/prisma');
    // Deactivating clears the device pairing so the gate can be re-paired on reactivation
    const extra = data.active === false
      ? { deviceToken: null, devicePairedAt: null, setupToken: null, setupTokenExpiry: null }
      : {};
    const gate = await prisma.gate.update({ where: { id }, data: { ...data, ...extra } });
    await prisma.auditLog.create({
      data: { userId: u.id, action: 'UPDATE_GATE', targetType: 'Gate', targetId: id, metadata: data },
    });
    return NextResponse.json({ gate });
  } catch (e: any) {
    if (e?.code === 'P2002') return NextResponse.json({ error: 'Gate name already in use' }, { status: 409 });
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Unable to update gate' }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getSession();
  if (!u || u.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { id } = await params;
  const { prisma } = await import('@/lib/prisma');
  const gate = await prisma.gate.findUnique({
    where: { id },
    include: { _count: { select: { entryVisits: true, dependentEntries: true } } },
  });
  if (!gate) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (gate._count.entryVisits > 0 || gate._count.dependentEntries > 0) {
    return NextResponse.json(
      { error: 'Cannot delete a gate that has recorded entries. Deactivate it instead.' },
      { status: 409 }
    );
  }
  await prisma.gate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
