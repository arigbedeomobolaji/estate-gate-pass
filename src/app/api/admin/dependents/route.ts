import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

export async function GET(req: Request) {
  const u = await getSession();
  if (!u || u.role !== 'ADMIN') return NextResponse.json({ error: 'Admins only' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') ?? undefined;
  const q = searchParams.get('q') ?? '';

  const { prisma } = await import('@/lib/prisma');
  const dependents = await prisma.dependent.findMany({
    where: {
      ...(status ? { status: status as never } : {}),
      ...(q ? { fullName: { contains: q, mode: 'insensitive' } } : {}),
    },
    include: {
      resident: { include: { user: true } },
      approvedBy: { select: { fullName: true } },
      entries: { orderBy: { entryAt: 'desc' }, take: 1 },
    },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ dependents });
}
