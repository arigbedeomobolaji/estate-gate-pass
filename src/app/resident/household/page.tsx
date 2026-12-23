import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AppShell from '@/components/layout/AppShell';
import PageHeader from '@/components/PageHeader';
import { prisma } from '@/lib/prisma';
import HouseholdClient from './HouseholdClient';

export default async function HouseholdPage() {
  const u = await getSession();
  if (!u || u.role !== 'RESIDENT') redirect('/login');
  if (!u.resident) redirect('/resident');

  const [members, myProfile] = await Promise.all([
    prisma.resident.findMany({
      where: { linkedByResidentId: u.resident.id },
      select: {
        id: true, houseNumber: true, linkedByResidentId: true, phone: true,
        user: { select: { id: true, fullName: true, email: true, active: true, mustChangePassword: true, createdAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.resident.findUnique({
      where: { id: u.resident.id },
      select: { phone: true, maritalStatus: true, numDependants: true },
    }),
  ]);

  return (
    <AppShell user={u} title="My Household">
      <PageHeader
        title="My Household"
        description="Family members and others in your accommodation who need their own login to invite visitors."
      />
      <HouseholdClient
        initialMembers={JSON.parse(JSON.stringify(members))}
        houseNumber={u.resident.houseNumber}
        profile={{
          fullName: u.fullName,
          email: u.email ?? null,
          phone: myProfile?.phone ?? '',
          maritalStatus: myProfile?.maritalStatus ?? null,
          numDependants: myProfile?.numDependants ?? null,
        }}
      />
    </AppShell>
  );
}
