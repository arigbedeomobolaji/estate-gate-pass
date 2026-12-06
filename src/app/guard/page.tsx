import { redirect } from 'next/navigation';
import { getGateSession } from '@/lib/auth';
import GateShell from '@/components/layout/GateShell';
import GuardClient from './GuardClient';

export default async function Guard() {
  const gate = await getGateSession();
  if (!gate) redirect('/login');
  return (
    <GateShell gateName={gate.gateName}>
      <GuardClient gateId={gate.gateId} gateName={gate.gateName} />
    </GateShell>
  );
}
