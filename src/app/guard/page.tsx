import { redirect } from 'next/navigation';
import { getGateSession, getSession } from '@/lib/auth';
import GateShell from '@/components/layout/GateShell';
import GuardClient from './GuardClient';

export default async function Guard() {
  // Accept both gate sessions AND legacy guard user sessions (backward compat)
  const gate = await getGateSession();
  if (gate) {
    return (
      <GateShell gateName={gate.gateName}>
        <GuardClient gateId={gate.gateId} gateName={gate.gateName} />
      </GateShell>
    );
  }
  // Legacy guard user session fallback
  const u = await getSession();
  if (!u || u.role !== 'GUARD') redirect('/login');
  return (
    <GateShell gateName={u.guard?.assignedGateId ? 'Gate' : 'Gate Verification'}>
      <GuardClient gateId={u.guard?.assignedGateId ?? null} gateName={u.fullName} />
    </GateShell>
  );
}
