import { NextResponse } from 'next/server';
import { getGateOrGuardActor } from '@/lib/auth';

export async function GET(req: Request) {
  const actor = await getGateOrGuardActor();
  if (!actor) return NextResponse.json({ error: 'Guards only' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.trim() ?? '';
  if (q.length < 2) return NextResponse.json({ dependents: [] });

  const { prisma } = await import('@/lib/prisma');

  // Auto-expire passes whose endDate has passed
  await prisma.dependent.updateMany({
    where: { status: 'ACTIVE', endDate: { lt: new Date() } },
    data: { status: 'EXPIRED' },
  });

  const dependents = await prisma.dependent.findMany({
    where: {
      status: { in: ['ACTIVE', 'EXPIRED'] },
      OR: [
        { fullName: { contains: q, mode: 'insensitive' } },
        { passNumber: { contains: q, mode: 'insensitive' } },
        { resident: { houseNumber: { contains: q, mode: 'insensitive' } } },
        { resident: { user: { fullName: { contains: q, mode: 'insensitive' } } } },
      ],
    },
    include: {
      resident: { include: { user: true } },
      entries: { orderBy: { entryAt: 'desc' }, take: 1 },
    },
    take: 20,
  });

  return NextResponse.json({ dependents });
}
