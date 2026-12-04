import { notFound, redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/PageHeader';
import { fetchPermits } from '@/lib/data';
import EditPermitClient from './EditPermitClient';

export default async function EditPermitPage({ params }: { params: Promise<{ id: string }> }) {
  const u = await getSession();
  if (!u || u.role !== 'RESIDENT') redirect('/login');
  const { id } = await params;
  const permits = await fetchPermits(u);
  const p = permits.find(x => x.id === id);
  if (!p) notFound();

  if (p.status === 'CANCELLED' || (p.visit && p.visit.status !== 'EXPECTED')) {
    redirect(`/resident/permits/${id}`);
  }

  return (
    <AppShell user={u} title="Edit Permit">
      <PageHeader
        title="Edit Permit"
        description={`Updating permit for ${p.visitor.fullName}`}
        backHref={`/resident/permits/${id}`}
        backLabel="Back to permit"
      />
      <EditPermitClient permit={p} />
    </AppShell>
  );
}
