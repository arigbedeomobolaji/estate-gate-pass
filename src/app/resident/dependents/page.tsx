import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/PageHeader';
import { prisma } from '@/lib/prisma';
import DependentsClient from './DependentsClient';

export default async function ResidentDependents() {
  const u = await getSession();
  if (!u || u.role !== 'RESIDENT') redirect('/login');
  if (!u.resident) redirect('/resident');

  const dependents = await prisma.dependent.findMany({
    where: { residentId: u.resident.id },
    include: { entries: { orderBy: { entryAt: 'desc' }, take: 1 } },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <AppShell user={u} title="Base Residents">
      <PageHeader
        title="Base Residents"
        description="People living in your accommodation who have standing base access."
        action={<Link href="/resident/dependents/new" className="btn-navy text-sm px-4 py-2 rounded-xl font-semibold">+ Register resident</Link>}
      />
      <DependentsClient dependents={JSON.parse(JSON.stringify(dependents))} />
    </AppShell>
  );
}
