import { NextResponse } from 'next/server';
import { getGateOrGuardActor } from '@/lib/auth';
import { sendPushToUser } from '@/lib/push';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getGateOrGuardActor();
  if (!actor) {
    return NextResponse.json({ error: 'Guards only' }, { status: 403 });
  }

  const { id } = await params;
  const { action, gateId: reqGateId } = await req.json() as { action: 'entry' | 'exit'; gateId?: string };

  const { prisma } = await import('@/lib/prisma');

  const dependent = await prisma.dependent.findUnique({
    where: { id },
    include: { resident: { include: { user: true } }, entries: { where: { exitAt: null }, orderBy: { entryAt: 'desc' }, take: 1 } },
  });

  if (!dependent) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (dependent.status !== 'ACTIVE') {
    return NextResponse.json({ error: `Pass is ${dependent.status.toLowerCase()}` }, { status: 409 });
  }

  const gateId = reqGateId ?? (actor.type === 'gate' ? actor.gateId : (actor.gateId ?? null));
  const guardId = actor.type === 'guard' ? actor.guardId : null;
  const gate = gateId ? await prisma.gate.findUnique({ where: { id: gateId } }) : null;

  if (action === 'entry') {
    const entry = await prisma.dependentEntry.create({
      data: { dependentId: id, gateId: gateId ?? null, guardId },
    });

    const title = 'Dependent entered base';
    const body = `${dependent.fullName} entered at ${gate?.name ?? 'the gate'} at ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}.`;

    await prisma.notification.create({
      data: { userId: dependent.resident.userId, type: 'DEPENDENT_ENTRY', title, message: body, metadata: { dependentId: id } },
    });
    sendPushToUser(prisma, dependent.resident.userId, { title, body, tag: `dep-entry-${id}`, data: { url: '/resident/dependents' } }).catch(() => {});

    await prisma.auditLog.create({
      data: {
        userId: actor.type === 'guard' ? actor.userId : null,
        guardId,
        action: 'DEPENDENT_ENTRY',
        targetType: 'Dependent',
        targetId: id,
        gateId: gateId ?? null,
      },
    });

    return NextResponse.json({ ok: true, entry });
  }

  if (action === 'exit') {
    const openEntry = dependent.entries[0];
    if (!openEntry) return NextResponse.json({ error: 'No open entry to close' }, { status: 409 });

    const entry = await prisma.dependentEntry.update({
      where: { id: openEntry.id },
      data: { exitAt: new Date(), gateId: gateId ?? openEntry.gateId },
    });

    await prisma.auditLog.create({
      data: {
        userId: actor.type === 'guard' ? actor.userId : null,
        guardId,
        action: 'DEPENDENT_EXIT',
        targetType: 'Dependent',
        targetId: id,
        gateId: gateId ?? null,
      },
    });

    return NextResponse.json({ ok: true, entry });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
