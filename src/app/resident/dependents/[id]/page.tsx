import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/PageHeader";
import DependentActions from "./DependentActions";

const REL_LABEL: Record<string, string> = {
  SPOUSE: "Spouse",
  CHILD: "Child",
  SIBLING: "Sibling",
  PARENT: "Parent",
  DOMESTIC_STAFF: "Domestic Staff",
  OTHER: "Other",
};

function fmt(d: Date | null) {
  if (!d) return ",";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function DependentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const u = await getSession();
  if (!u || u.role !== "RESIDENT") redirect("/login");
  if (!u.resident) redirect("/resident");

  const { id } = await params;
  const dep = await prisma.dependent.findUnique({
    where: { id },
    include: {
      resident: { include: { user: true } },
      entries: { orderBy: { entryAt: "desc" }, take: 5 },
    },
  });

  if (!dep || dep.residentId !== u.resident.id) notFound();

  const isInside = dep.entries[0] && !dep.entries[0].exitAt;

  const STATUS_STYLE: Record<
    string,
    { color: string; bg: string; border: string }
  > = {
    ACTIVE: {
      color: "oklch(0.32 0.12 145)",
      bg: "oklch(0.52 0.15 145 / 0.07)",
      border: "oklch(0.52 0.15 145 / 0.3)",
    },
    PENDING: {
      color: "oklch(0.46 0.14 73)",
      bg: "oklch(0.69 0.155 73 / 0.08)",
      border: "oklch(0.69 0.155 73 / 0.3)",
    },
    EXPIRED: {
      color: "oklch(0.42 0.18 27)",
      bg: "oklch(0.577 0.245 27 / 0.07)",
      border: "oklch(0.577 0.245 27 / 0.3)",
    },
    REVOKED: {
      color: "oklch(0.42 0.18 27)",
      bg: "oklch(0.577 0.245 27 / 0.07)",
      border: "oklch(0.577 0.245 27 / 0.3)",
    },
  };
  const st = STATUS_STYLE[dep.status] ?? STATUS_STYLE.PENDING;

  const fields = [
    {
      label: "Pass No.",
      value: (
        <span className="font-mono text-xs font-semibold">
          {dep.passNumber}
        </span>
      ),
    },
    {
      label: "Relationship",
      value: REL_LABEL[dep.relationship] ?? dep.relationship,
    },
    { label: "Phone", value: dep.phone },
    { label: "Valid from", value: fmt(dep.startDate) },
    { label: "Valid until", value: fmt(dep.endDate) },
    {
      label: "Base status",
      value: isInside ? "● Currently inside" : "Not on base",
    },
  ];

  return (
    <AppShell user={u} title="Dependent Pass">
      <PageHeader
        title={dep.fullName}
        description={`${
          REL_LABEL[dep.relationship] ?? dep.relationship
        } · Base resident pass`}
        backHref="/resident/dependents"
      />

      <div className="max-w-xl flex flex-col gap-5">
        {/* Profile card */}
        <div
          className="bg-white rounded-2xl p-5 flex flex-col gap-5"
          style={{ border: "1px solid var(--border)" }}
        >
          <div className="flex items-start gap-4">
            {dep.photoUrl ? (
              <img
                src={dep.photoUrl}
                alt={dep.fullName}
                className="w-20 h-20 rounded-xl object-cover shrink-0"
                style={{ border: "2px solid var(--border)" }}
              />
            ) : (
              <div
                className="w-20 h-20 rounded-xl shrink-0 flex items-center justify-center"
                style={{ background: "oklch(0.38 0.28 265 / 0.08)" }}
              >
                <span
                  style={{
                    fontSize: 32,
                    color: "var(--afit-navy)",
                    opacity: 0.3,
                  }}
                >
                  ?
                </span>
              </div>
            )}
            <div>
              <div className="text-xl font-extrabold leading-tight">
                {dep.fullName}
              </div>
              <div
                className="text-sm mt-0.5"
                style={{ color: "var(--muted-foreground)" }}
              >
                {dep.resident.user.fullName} · House {dep.resident.houseNumber}
              </div>
              <span
                className="inline-block mt-2 text-xs font-bold px-2.5 py-1 rounded-full"
                style={{
                  color: st.color,
                  background: st.bg,
                  border: `1px solid ${st.border}`,
                }}
              >
                {dep.status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {fields.map(({ label, value }) => (
              <div key={label}>
                <div
                  className="text-[10px] font-bold uppercase tracking-widest mb-0.5"
                  style={{ color: "var(--muted-foreground)" }}
                >
                  {label}
                </div>
                <div className="font-semibold">{value}</div>
              </div>
            ))}
          </div>
        </div>

        {dep.status === "PENDING" && (
          <div
            className="rounded-xl px-4 py-3 text-sm"
            style={{
              background: "oklch(0.69 0.155 73 / 0.06)",
              border: "1px solid oklch(0.69 0.155 73 / 0.2)",
              color: "oklch(0.46 0.14 73)",
            }}
          >
            Awaiting admin approval. The pass image will be available once your
            registration is activated.
          </div>
        )}

        {/* Pass actions */}
        {dep.status === "ACTIVE" && (
          <DependentActions
            depId={dep.id}
            passNumber={dep.passNumber}
            fullName={dep.fullName}
            relationship={REL_LABEL[dep.relationship] ?? dep.relationship}
            residentName={dep.resident.user.fullName}
            houseNumber={dep.resident.houseNumber}
          />
        )}

        {/* Recent entries */}
        {dep.entries.length > 0 && (
          <div
            className="bg-white rounded-2xl p-5"
            style={{ border: "1px solid var(--border)" }}
          >
            <div
              className="text-sm font-bold mb-3"
              style={{ color: "var(--afit-navy)" }}
            >
              Recent entries
            </div>
            <div className="flex flex-col gap-2">
              {dep.entries.map((e, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between text-sm"
                >
                  <span>
                    {new Date(e.entryAt).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <span
                    style={{
                      color: e.exitAt
                        ? "var(--muted-foreground)"
                        : "oklch(0.32 0.12 145)",
                    }}
                  >
                    {e.exitAt
                      ? `Exited ${new Date(e.exitAt).toLocaleString("en-GB", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`
                      : "● Inside"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
