import { NextResponse } from 'next/server';
import { getGateOrGuardActor } from '@/lib/auth';
import { validTimeWindow } from '@/lib/permit-utils';

export async function GET() {
  const actor = await getGateOrGuardActor();
  if (!actor) {
    return NextResponse.json({ error: 'Guards only' }, { status: 403 });
  }

  if (process.env.DEMO_MODE === 'true') {
    return NextResponse.json({ insideCount: 3, expectedCount: 7, entriesToday: 5, overstayingCount: 0 });
  }

  const { prisma } = await import('@/lib/prisma');

  const todayStart = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');
  const todayEnd = new Date(new Date().toISOString().slice(0, 10) + 'T23:59:59.999Z');

  const [insideVisits, expectedCount, entriesToday] = await Promise.all([
    prisma.visit.findMany({
      where: { status: 'INSIDE' },
      include: {
        permit: { select: { startTime: true, endTime: true, visitDate: true, visitEndDate: true } },
      },
    }),
    prisma.permit.count({
      where: {
        visitDate: { gte: todayStart, lte: todayEnd },
        status: 'APPROVED',
        OR: [{ visit: null }, { visit: { status: 'EXPECTED' } }],
      },
    }),
    prisma.visit.count({ where: { entryAt: { gte: todayStart, lte: todayEnd } } }),
  ]);

  const now = new Date();
  const overstayingCount = insideVisits.filter(v =>
    validTimeWindow(
      v.permit.visitDate.toISOString().slice(0, 10),
      v.permit.startTime,
      v.permit.endTime,
      now,
      v.permit.visitEndDate?.toISOString().slice(0, 10),
    ) === 'EXPIRED'
  ).length;

  return NextResponse.json({ insideCount: insideVisits.length, expectedCount, entriesToday, overstayingCount });
}
