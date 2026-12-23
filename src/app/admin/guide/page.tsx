import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AppShell from '@/components/layout/AppShell';

export default async function GuidePage() {
  const u = await getSession();
  if (!u || u.role !== 'ADMIN') redirect('/login');

  return (
    <AppShell user={u} title="Documentation">
      <iframe
        src="/api/admin/guide"
        title="NAF Base UAT Guide"
        style={{
          width: '100%',
          height: 'calc(100vh - 64px)',
          border: 'none',
          display: 'block',
        }}
      />
    </AppShell>
  );
}
