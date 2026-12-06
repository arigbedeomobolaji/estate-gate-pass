import { NextResponse } from 'next/server';
import { getGateOrGuardActor } from '@/lib/auth';
import { exitDemo } from '@/lib/demo-store';

export async function POST(req: Request) {
  const actor = await getGateOrGuardActor();
  if (!actor) {
    return NextResponse.json({ error: 'Guards only' }, { status: 403 });
  }

  const { permitId, gateId: reqGateId } = await req.json();

  if (process.env.DEMO_MODE === 'true' && actor.type === 'guard') {
    const { getSession } = await import('@/lib/auth');
    const u = await getSession();
    return NextResponse.json({ ok: exitDemo(u!, permitId, reqGateId) });
  }

  const { prisma } = await import('@/lib/prisma');
  const p = await prisma.permit.findUnique({ where: { id: permitId }, include: { visit: true } });
  if (!p || p.visit?.status !== 'INSIDE') {
    return NextResponse.json({ error: 'Visitor is not currently inside' }, { status: 409 });
  }

  const gate = actor.type === 'gate' ? (reqGateId || actor.gateId) : (reqGateId || actor.gateId);
  const exitGuardId = actor.type === 'guard' ? actor.guardId : null;

  const visit = await prisma.visit.update({
    where: { permitId },
    data: { status: 'EXITED', exitAt: new Date(), exitGateId: gate, exitGuardId },
  });

  await prisma.auditLog.create({
    data: {
      userId: actor.type === 'guard' ? actor.userId : null,
      guardId: actor.type === 'guard' ? actor.guardId : null,
      action: 'RECORD_EXIT',
      targetType: 'Visit',
      targetId: visit.id,
      gateId: gate,
    },
  });

  return NextResponse.json({ ok: true, visit });
}
