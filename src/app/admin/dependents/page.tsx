import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/PageHeader';
import { prisma } from '@/lib/prisma';
import AdminDependentsClient from './AdminDependentsClient';

export default async function AdminDependents() {
  const u = await getSession();
  if (!u || u.role !== 'ADMIN') redirect('/login');

  // Auto-expire passes before rendering
  await prisma.dependent.updateMany({
    where: { status: 'ACTIVE', endDate: { lt: new Date() } },
    data: { status: 'EXPIRED' },
  });

  const dependents = await prisma.dependent.findMany({
    include: {
      resident: { include: { user: true } },
      approvedBy: { select: { fullName: true } },
      entries: { orderBy: { entryAt: 'desc' }, take: 1 },
    },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
  });

  return (
    <AppShell user={u} title="Dependent Passes">
      <PageHeader title="Dependent Passes" description="Review registrations, approve passes, and manage renewals." backHref="/admin" />
      <AdminDependentsClient dependents={JSON.parse(JSON.stringify(dependents))} />
    </AppShell>
  );
}
