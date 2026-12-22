import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/PageHeader";
import GatesClient from "./GatesClient";

export default async function AdminGates() {
  const u = await getSession();
  if (!u || u.role !== "ADMIN") redirect("/login");
  const { prisma } = await import("@/lib/prisma");
  const rawGates = await prisma.gate.findMany({
    select: {
      id: true,
      name: true,
      description: true,
      active: true,
      username: true,
      deviceToken: true,
      devicePairedAt: true,
      _count: { select: { guards: true, entryVisits: true } },
    },
    orderBy: { name: "asc" },
  });
  const gates = rawGates.map(
    ({ username, deviceToken, devicePairedAt, description, ...rest }) => ({
      ...rest,
      description: description ?? undefined,
      hasCredentials: !!username,
      isPaired: !!deviceToken,
      devicePairedAt: devicePairedAt?.toISOString() ?? null,
    })
  );
  return (
    <AppShell user={u} title="Gate Management">
      <PageHeader
        title="Gates"
        description="Create, rename and activate gates across the NAF Base."
        backHref="/admin"
        backLabel="Admin Dashboard"
      />
      <GatesClient initialGates={gates} />
    </AppShell>
  );
}
