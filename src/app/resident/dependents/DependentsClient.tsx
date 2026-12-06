"use client";
import { useState } from "react";
import { User, Clock, CheckCircle, XCircle, AlertCircle, Share2, ImageDown, Loader2, MoreHorizontal } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

type Entry = { entryAt: string; exitAt: string | null };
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
  createdAt: string;
  entries: Entry[];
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
    icon: <Clock size={13} />,
    label: "Pending approval",
    color: "oklch(0.46 0.14 73)",
    bg: "oklch(0.69 0.155 73 / 0.08)",
    border: "oklch(0.69 0.155 73 / 0.3)",
  },
  ACTIVE: {
    icon: <CheckCircle size={13} />,
    label: "Active",
    color: "oklch(0.32 0.12 145)",
    bg: "oklch(0.52 0.15 145 / 0.07)",
    border: "oklch(0.52 0.15 145 / 0.3)",
  },
  EXPIRED: {
    icon: <AlertCircle size={13} />,
    label: "Expired",
    color: "oklch(0.42 0.18 27)",
    bg: "oklch(0.577 0.245 27 / 0.07)",
    border: "oklch(0.577 0.245 27 / 0.3)",
  },
  REVOKED: {
    icon: <XCircle size={13} />,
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

async function fetchPassBlob(depId: string): Promise<Blob> {
  const res = await fetch(`/api/dependents/${depId}/image`);
  if (!res.ok) throw new Error(`Image generation failed: ${res.status}`);
  return res.blob();
}

export default function DependentsClient({
  dependents,
}: {
  dependents: Dep[];
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  async function downloadPass(dep: Dep) {
    setBusyId(dep.id);
    try {
      const blob = await fetchPassBlob(dep.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pass-${dep.passNumber}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Could not generate pass image. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function sharePass(dep: Dep) {
    setBusyId(dep.id);
    try {
      const blob = await fetchPassBlob(dep.id);
      const file = new File([blob], `pass-${dep.passNumber}.png`, {
        type: "image/png",
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "NAF Base Dependent Pass" });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `pass-${dep.passNumber}.png`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Pass saved. Share it from your files.");
      }
    } catch (e: unknown) {
      if (e instanceof Error && e.name !== "AbortError") {
        toast.error("Could not share pass. Try again.");
      }
    } finally {
      setBusyId(null);
    }
  }

  if (dependents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
          style={{ background: "oklch(0.38 0.28 265 / 0.08)" }}
        >
          <User size={24} style={{ color: "var(--afit-navy)" }} />
        </div>
        <div className="font-semibold text-base mb-1">
          No base residents registered
        </div>
        <p
          className="text-sm mb-5"
          style={{ color: "var(--muted-foreground)" }}
        >
          Register someone living in your accommodation for standing base
          access.
        </p>
        <Link
          href="/resident/dependents/new"
          className="text-sm font-semibold px-4 py-2 rounded-xl"
          style={{ background: "var(--afit-navy)", color: "white" }}
        >
          Register first resident
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 max-w-2xl">
      {dependents.map((dep) => {
        const st = STATUS_STYLES[dep.status] ?? STATUS_STYLES.PENDING;
        const lastEntry = dep.entries[0];
        const isInside = lastEntry && !lastEntry.exitAt;

        return (
          <Link key={dep.id} href={`/resident/dependents/${dep.id}`} className="block hover:no-underline">
          <Card>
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
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div>
                      <div className="font-bold text-base">{dep.fullName}</div>
                      <div
                        className="text-xs mt-0.5"
                        style={{ color: "var(--muted-foreground)" }}
                      >
                        {REL_LABEL[dep.relationship]} · {dep.phone}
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

                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 text-sm">
                    <div>
                      <div
                        className="text-[10px] font-bold uppercase tracking-widest mb-0.5"
                        style={{ color: "var(--muted-foreground)" }}
                      >
                        Pass No.
                      </div>
                      <div className="font-mono font-semibold text-xs">
                        {dep.passNumber}
                      </div>
                    </div>
                    <div>
                      <div
                        className="text-[10px] font-bold uppercase tracking-widest mb-0.5"
                        style={{ color: "var(--muted-foreground)" }}
                      >
                        Valid until
                      </div>
                      <div className="font-semibold text-xs">
                        {fmt(dep.endDate)}
                      </div>
                    </div>
                    <div>
                      <div
                        className="text-[10px] font-bold uppercase tracking-widest mb-0.5"
                        style={{ color: "var(--muted-foreground)" }}
                      >
                        Status
                      </div>
                      <div
                        className="font-semibold text-xs"
                        style={{
                          color: isInside
                            ? "oklch(0.32 0.12 145)"
                            : "var(--muted-foreground)",
                        }}
                      >
                        {isInside
                          ? "● Currently inside"
                          : lastEntry
                          ? `Last entry ${fmt(lastEntry.entryAt)}`
                          : "No entries yet"}
                      </div>
                    </div>
                  </div>

                  {dep.status === "PENDING" && (
                    <p
                      className="mt-3 text-xs rounded-lg px-3 py-2"
                      style={{
                        background: "oklch(0.69 0.155 73 / 0.08)",
                        color: "oklch(0.46 0.14 73)",
                        border: "1px solid oklch(0.69 0.155 73 / 0.25)",
                      }}
                    >
                      Awaiting admin approval. You will be notified once the
                      pass is activated.
                    </p>
                  )}

                  {dep.status === "ACTIVE" && (
                    <div className="mt-3" onClick={(e) => e.preventDefault()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" disabled={busyId === dep.id}>
                            {busyId === dep.id ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <MoreHorizontal size={14} />
                            )}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                          <DropdownMenuItem
                            disabled={busyId === dep.id}
                            onSelect={() => setTimeout(() => sharePass(dep), 0)}
                          >
                            <Share2 size={13} /> Share Pass
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={busyId === dep.id}
                            onSelect={() => setTimeout(() => downloadPass(dep), 0)}
                          >
                            <ImageDown size={13} /> Download Pass
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
          </Link>
        );
      })}
    </div>
  );
}
