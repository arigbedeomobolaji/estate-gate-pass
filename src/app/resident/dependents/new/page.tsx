import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/PageHeader';
import NewDependentClient from './NewDependentClient';

export default async function NewDependentPage() {
  const u = await getSession();
  if (!u || u.role !== 'RESIDENT') redirect('/login');
  if (!u.resident) redirect('/resident');

  return (
    <AppShell user={u} title="Register Base Resident">
      <PageHeader title="Register Base Resident" description="Add someone living in your accommodation." backHref="/resident/dependents" />
      <NewDependentClient />
    </AppShell>
  );
}
