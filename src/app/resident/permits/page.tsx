import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/PageHeader';
import { fetchPermits } from '@/lib/data';
import PermitsClient from './PermitsClient';

export default async function Permits() {
  const u = await getSession();
  if (!u || u.role !== 'RESIDENT') redirect('/login');
  const permits = await fetchPermits(u);

  return (
    <AppShell user={u} title="My Permits">
      <PageHeader
        title="My Permits"
        description="Your visitor authorisations and gate status."
        backHref="/resident"
        backLabel="Dashboard"
        action={
          <Link href="/resident/permits/new" className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium text-white transition-opacity hover:opacity-90" style={{ background: 'var(--sidebar)' }}>
            + New Permit
          </Link>
        }
      />
      <PermitsClient permits={permits as any} />
    </AppShell>
  );
}
