"use client";
import { useState } from "react";
import { toast } from "sonner";
import {
  User,
  CheckCircle,
  XCircle,
  AlertCircle,
  Clock,
  RefreshCw,
  MoreHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type Dep = {
  id: string;
  passNumber: string;
  fullName: string;
  photoUrl: string | null;
  relationship: string;
  phone: string;
  status: string;
  startDate: string | null;
  endDate: string | null;
  approvedAt: string | null;
  createdAt: string;
  resident: { houseNumber: string; user: { fullName: string } };
  approvedBy: { fullName: string } | null;
  entries: { entryAt: string; exitAt: string | null }[];
};

const STATUS_STYLES: Record<
  string,
  {
    icon: React.ReactNode;
    label: string;
    color: string;
    bg: string;
    border: string;
  }
> = {
  PENDING: {
    icon: <Clock size={12} />,
    label: "Pending",
    color: "oklch(0.46 0.14 73)",
    bg: "oklch(0.69 0.155 73 / 0.08)",
    border: "oklch(0.69 0.155 73 / 0.3)",
  },
  ACTIVE: {
    icon: <CheckCircle size={12} />,
    label: "Active",
    color: "oklch(0.32 0.12 145)",
    bg: "oklch(0.52 0.15 145 / 0.07)",
    border: "oklch(0.52 0.15 145 / 0.3)",
  },
  EXPIRED: {
    icon: <AlertCircle size={12} />,
    label: "Expired",
    color: "oklch(0.42 0.18 27)",
    bg: "oklch(0.577 0.245 27 / 0.07)",
    border: "oklch(0.577 0.245 27 / 0.3)",
  },
  REVOKED: {
    icon: <XCircle size={12} />,
    label: "Revoked",
    color: "oklch(0.42 0.18 27)",
    bg: "oklch(0.577 0.245 27 / 0.07)",
    border: "oklch(0.577 0.245 27 / 0.3)",
  },
};
const REL_LABEL: Record<string, string> = {
  SPOUSE: "Spouse",
  CHILD: "Child",
  SIBLING: "Sibling",
  PARENT: "Parent",
  DOMESTIC_STAFF: "Domestic staff",
  OTHER: "Other",
};

function fmt(d: string | null) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function AdminDependentsClient({
  dependents: initial,
}: {
  dependents: Dep[];
}) {
  const [dependents, setDependents] = useState(initial);
  const [filter, setFilter] = useState<string>("ALL");

  // Approve dialog
  const [approveTarget, setApproveTarget] = useState<Dep | null>(null);
  const [startDate, setStartDate] = useState(today());
  const [endDate, setEndDate] = useState("");
  const [approveBusy, setApproveBusy] = useState(false);

  // Renew dialog
  const [renewTarget, setRenewTarget] = useState<Dep | null>(null);
  const [renewEndDate, setRenewEndDate] = useState("");
  const [renewBusy, setRenewBusy] = useState(false);

  // Revoke dialog
  const [revokeTarget, setRevokeTarget] = useState<Dep | null>(null);
  const [revokeBusy, setRevokeBusy] = useState(false);

  async function patch(id: string, body: object) {
    const res = await fetch(`/api/admin/dependents/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return res;
  }

  async function doApprove() {
    if (!approveTarget || !endDate) return;
    setApproveBusy(true);
    const res = await patch(approveTarget.id, {
      action: "approve",
      startDate,
      endDate,
    });
    setApproveBusy(false);
    if (!res.ok) {
      toast.error("Approval failed");
      return;
    }
    toast.success(`${approveTarget.fullName}'s pass approved`);
    setDependents((prev) =>
      prev.map((d) =>
        d.id === approveTarget.id
          ? { ...d, status: "ACTIVE", startDate, endDate }
          : d
      )
    );
    setApproveTarget(null);
  }

  async function doRevoke() {
    if (!revokeTarget) return;
    setRevokeBusy(true);
    const res = await patch(revokeTarget.id, { action: "revoke" });
    setRevokeBusy(false);
    if (!res.ok) {
      toast.error("Revoke failed");
      return;
    }
    toast.success("Pass revoked");
    setDependents((prev) =>
      prev.map((d) => (d.id === revokeTarget.id ? { ...d, status: "REVOKED" } : d))
    );
    setRevokeTarget(null);
  }

  async function doRenew() {
    if (!renewTarget || !renewEndDate) return;
    setRenewBusy(true);
    const res = await patch(renewTarget.id, {
      action: "renew",
      endDate: renewEndDate,
    });
    setRenewBusy(false);
    if (!res.ok) {
      toast.error("Renewal failed");
      return;
    }
    toast.success("Pass renewed");
    setDependents((prev) =>
      prev.map((d) =>
        d.id === renewTarget.id
          ? { ...d, status: "ACTIVE", endDate: renewEndDate }
          : d
      )
    );
    setRenewTarget(null);
  }

  const FILTERS = ["ALL", "PENDING", "ACTIVE", "EXPIRED", "REVOKED"];
  const counts: Record<string, number> = {};
  dependents.forEach((d) => {
    counts[d.status] = (counts[d.status] ?? 0) + 1;
  });

  const visible =
    filter === "ALL"
      ? dependents
      : dependents.filter((d) => d.status === filter);

  return (
    <>
      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap mb-5">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-all"
            style={
              filter === f
                ? {
                    background: "var(--afit-navy)",
                    color: "white",
                    borderColor: "var(--afit-navy)",
                  }
                : {
                    background: "var(--gray-bg, #f9fafb)",
                    color: "var(--muted-foreground)",
                    borderColor: "var(--border)",
                  }
            }
          >
            {f === "ALL"
              ? `All (${dependents.length})`
              : `${f.charAt(0) + f.slice(1).toLowerCase()} (${counts[f] ?? 0})`}
          </button>
        ))}
      </div>

      {visible.length === 0 && (
        <p
          className="text-sm py-10 text-center"
          style={{ color: "var(--muted-foreground)" }}
        >
          No records in this filter.
        </p>
      )}

      <div className="flex flex-col gap-4 max-w-3xl">
        {visible.map((dep) => {
          const st = STATUS_STYLES[dep.status] ?? STATUS_STYLES.PENDING;
          const lastEntry = dep.entries[0];
          const isInside = lastEntry && !lastEntry.exitAt;

          return (
            <Card key={dep.id}>
              <CardContent className="py-4">
                <div className="flex items-start gap-4">
                  {dep.photoUrl ? (
                    <img
                      src={dep.photoUrl}
                      alt={dep.fullName}
                      className="w-14 h-14 rounded-xl object-cover shrink-0"
                      style={{ border: "2px solid var(--border)" }}
                    />
                  ) : (
                    <div
                      className="w-14 h-14 rounded-xl shrink-0 flex items-center justify-center"
                      style={{ background: "oklch(0.38 0.28 265 / 0.08)" }}
                    >
                      <User size={22} style={{ color: "var(--afit-navy)" }} />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap mb-2">
                      <div>
                        <div className="font-bold text-sm">{dep.fullName}</div>
                        <div
                          className="text-xs mt-0.5"
                          style={{ color: "var(--muted-foreground)" }}
                        >
                          {REL_LABEL[dep.relationship] ?? dep.relationship} of{" "}
                          <strong>{dep.resident.user.fullName}</strong> · House{" "}
                          {dep.resident.houseNumber}
                        </div>
                        <div
                          className="text-xs mt-0.5"
                          style={{ color: "var(--muted-foreground)" }}
                        >
                          {dep.phone} · {dep.passNumber}
                        </div>
                      </div>
                      <span
                        className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full shrink-0"
                        style={{
                          color: st.color,
                          background: st.bg,
                          border: `1px solid ${st.border}`,
                        }}
                      >
                        {st.icon}
                        {st.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-x-6 gap-y-1 text-xs mb-3">
                      <div>
                        <span style={{ color: "var(--muted-foreground)" }}>
                          From:
                        </span>{" "}
                        <strong>{fmt(dep.startDate)}</strong>
                      </div>
                      <div>
                        <span style={{ color: "var(--muted-foreground)" }}>
                          Until:
                        </span>{" "}
                        <strong>{fmt(dep.endDate)}</strong>
                      </div>
                      <div>
                        <span style={{ color: "var(--muted-foreground)" }}>
                          Last seen:
                        </span>{" "}
                        <strong
                          style={{
                            color: isInside
                              ? "oklch(0.32 0.12 145)"
                              : undefined,
                          }}
                        >
                          {isInside
                            ? "● Inside"
                            : fmt(lastEntry?.entryAt ?? null)}
                        </strong>
                      </div>
                    </div>

                    {dep.status !== "REVOKED" && <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm">
                          <MoreHorizontal size={14} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {dep.status === "PENDING" && (
                          <DropdownMenuItem
                            onSelect={() =>
                              setTimeout(() => {
                                setApproveTarget(dep);
                                setStartDate(today());
                                setEndDate("");
                              }, 0)
                            }
                          >
                            <CheckCircle size={13} /> Approve
                          </DropdownMenuItem>
                        )}
                        {(dep.status === "ACTIVE" || dep.status === "EXPIRED") && (
                          <DropdownMenuItem
                            onSelect={() =>
                              setTimeout(() => {
                                setRenewTarget(dep);
                                setRenewEndDate("");
                              }, 0)
                            }
                          >
                            <RefreshCw size={13} /> Renew
                          </DropdownMenuItem>
                        )}
                        {(dep.status === "ACTIVE" || dep.status === "PENDING") && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              destructive
                              onSelect={() =>
                                setTimeout(() => setRevokeTarget(dep), 0)
                              }
                            >
                              <XCircle size={13} /> Revoke
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Approve dialog */}
      <Dialog
        open={!!approveTarget}
        onOpenChange={(o) => !o && setApproveTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Pass {approveTarget?.fullName}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div>
              <Label>Start date</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <Label>End date *</Label>
              <Input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setApproveTarget(null)}
              disabled={approveBusy}
            >
              Cancel
            </Button>
            <Button
              variant="navy"
              onClick={doApprove}
              disabled={approveBusy || !endDate}
            >
              {approveBusy ? "Approving…" : "Approve pass"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke dialog */}
      <ConfirmDialog
        open={!!revokeTarget}
        title="Revoke pass?"
        description={`${revokeTarget?.fullName}'s pass will be revoked immediately. They will no longer be allowed entry at any gate.`}
        confirmLabel="Revoke pass"
        cancelLabel="Keep pass"
        destructive
        loading={revokeBusy}
        onConfirm={doRevoke}
        onCancel={() => setRevokeTarget(null)}
      />

      {/* Renew dialog */}
      <Dialog
        open={!!renewTarget}
        onOpenChange={(o) => !o && setRenewTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renew Pass {renewTarget?.fullName}</DialogTitle>
          </DialogHeader>
          <div>
            <Label>New end date *</Label>
            <Input
              type="date"
              value={renewEndDate}
              min={today()}
              onChange={(e) => setRenewEndDate(e.target.value)}
              required
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRenewTarget(null)}
              disabled={renewBusy}
            >
              Cancel
            </Button>
            <Button
              variant="navy"
              onClick={doRenew}
              disabled={renewBusy || !renewEndDate}
            >
              {renewBusy ? "Renewing…" : "Renew pass"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
