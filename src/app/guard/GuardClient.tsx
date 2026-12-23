"use client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import QrScanner from "./QrScanner";
import Badge from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  CheckCircle,
  XCircle,
  AlertCircle,
  ScanLine,
  DoorOpen,
  LogIn,
  LogOut,
  UserCheck,
  Users,
  Clock,
  Search,
  WifiOff,
  User,
  RefreshCw,
} from "lucide-react";
import { permitDisplayStatus, validTimeWindow } from "@/lib/permit-utils";
import {
  cachePermit,
  cachePermits,
  getCachedPermit,
  queueAction,
  getPendingQueue,
  removeFromQueue,
  pruneOldPermits,
  type CachedPermit,
} from "@/lib/gate-offline";

type Gate = { id: string; name: string };
type VerifyResult = {
  ok: boolean;
  code: string;
  overstaying?: boolean;
  _cached?: boolean;
  _cacheAgeSeconds?: number;
  type?: string;
  dependent?: {
    id: string;
    passNumber: string;
    fullName: string;
    photoUrl: string | null;
    relationship: string;
    phone: string;
    status: string;
    startDate: string | null;
    endDate: string | null;
    resident: { fullName: string; houseNumber: string };
    isInside: boolean;
  };
  permit?: {
    id: string;
    permitNumber: string;
    purpose: string;
    visitDate: string;
    visitEndDate?: string | null;
    startTime: string;
    endTime: string;
    vehicleRegistration?: string | null;
    vehicleType?: string | null;
    visitorPhotoUrl?: string | null;
    visitor: { fullName: string; phone: string };
    resident: { fullName: string; houseNumber: string };
    visit?: {
      status: string;
      entryAt?: string | null;
      exitAt?: string | null;
    } | null;
  };
};

type SearchResult = {
  id: string;
  permitNumber: string;
  visitDate: string;
  status: string;
  visitStatus: string;
  visitor: { fullName: string };
  resident: { fullName: string; houseNumber: string };
};

type GuardStats = {
  insideCount: number;
  expectedCount: number;
  entriesToday: number;
  overstayingCount: number;
};

type DepResult = {
  id: string;
  passNumber: string;
  fullName: string;
  photoUrl: string | null;
  relationship: string;
  phone: string;
  status: string;
  endDate: string | null;
  resident: { houseNumber: string; user: { fullName: string } };
  entries: { entryAt: string; exitAt: string | null }[];
};

const REL_LABEL: Record<string, string> = {
  SPOUSE: "Spouse",
  CHILD: "Child",
  SIBLING: "Sibling",
  PARENT: "Parent",
  DOMESTIC_STAFF: "Domestic staff",
  OTHER: "Other",
};

const CODE_CONFIG: Record<
  string,
  {
    label: string;
    icon: React.ReactNode;
    variant: "valid" | "invalid" | "warn";
  }
> = {
  VALID: {
    label: "VALID PERMIT",
    icon: <CheckCircle size={20} />,
    variant: "valid",
  },
  NOT_YET_VALID: {
    label: "NOT YET VALID",
    icon: <AlertCircle size={20} />,
    variant: "warn",
  },
  EXPIRED: {
    label: "PERMIT EXPIRED",
    icon: <XCircle size={20} />,
    variant: "invalid",
  },
  CANCELLED: {
    label: "PERMIT CANCELLED",
    icon: <XCircle size={20} />,
    variant: "invalid",
  },
  ALREADY_USED: {
    label: "ALREADY USED",
    icon: <AlertCircle size={20} />,
    variant: "warn",
  },
  NOT_FOUND: {
    label: "PERMIT NOT FOUND",
    icon: <XCircle size={20} />,
    variant: "invalid",
  },
  OFFLINE: {
    label: "NO CONNECTION",
    icon: <WifiOff size={20} />,
    variant: "warn",
  },
  REVOKED: {
    label: "PASS REVOKED",
    icon: <XCircle size={20} />,
    variant: "invalid",
  },
  PENDING: {
    label: "PENDING APPROVAL",
    icon: <Clock size={20} />,
    variant: "warn",
  },
  INSIDE: {
    label: "CURRENTLY INSIDE",
    icon: <CheckCircle size={20} />,
    variant: "valid",
  },
};

const VARIANT_STYLES = {
  valid: {
    bg: "oklch(0.52 0.15 145 / 0.07)",
    border: "oklch(0.52 0.15 145 / 0.3)",
    color: "oklch(0.32 0.12 145)",
  },
  invalid: {
    bg: "oklch(0.577 0.245 27.325 / 0.07)",
    border: "oklch(0.577 0.245 27.325 / 0.3)",
    color: "oklch(0.42 0.18 27)",
  },
  warn: {
    bg: "oklch(0.69 0.155 73 / 0.07)",
    border: "oklch(0.69 0.155 73 / 0.3)",
    color: "oklch(0.46 0.14 73)",
  },
};

function buildResultFromCache(cp: CachedPermit): VerifyResult {
  const code =
    cp.permitStatus === "CANCELLED"
      ? "CANCELLED"
      : validTimeWindow(
          cp.visitDate,
          cp.startTime,
          cp.endTime,
          new Date(),
          cp.visitEndDate ?? undefined
        );
  const used =
    cp.visitStatus === "INSIDE" || cp.visitStatus === "EXITED";
  const overstaying = cp.visitStatus === "INSIDE" && code === "EXPIRED";
  const finalCode = used
    ? cp.visitStatus === "INSIDE"
      ? "INSIDE"
      : "ALREADY_USED"
    : code;
  return {
    ok: code === "VALID" && !used,
    code: finalCode,
    overstaying,
    _cached: true,
    _cacheAgeSeconds: (Date.now() - cp.cachedAt) / 1000,
    permit: {
      id: cp.permitId,
      permitNumber: cp.token,
      purpose: cp.purpose,
      visitDate: cp.visitDate,
      visitEndDate: cp.visitEndDate,
      startTime: cp.startTime,
      endTime: cp.endTime,
      vehicleRegistration: cp.vehicleRegistration,
      vehicleType: cp.vehicleType,
      visitorPhotoUrl: cp.visitorPhotoUrl,
      visitor: cp.visitor,
      resident: cp.resident,
      visit: cp.visitStatus
        ? { status: cp.visitStatus, entryAt: cp.entryAt, exitAt: cp.exitAt }
        : null,
    },
  };
}

export default function GuardClient({
  gateId: assignedGateId,
  gateName: guardName,
}: {
  gateId: string | null;
  gateName: string;
}) {
  const [token, setToken] = useState("");
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [gates, setGates] = useState<Gate[]>([]);
  const [gateId, setGateId] = useState("");

  const [stats, setStats] = useState<GuardStats | null>(null);

  // Offline queue
  const [queueCount, setQueueCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const [denyOpen, setDenyOpen] = useState(false);
  const [denyReason, setDenyReason] = useState("");
  const [denyBusy, setDenyBusy] = useState(false);

  const primaryBtnRef = useRef<HTMLButtonElement>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchFilter, setSearchFilter] = useState<
    "ALL" | "EXPECTED" | "INSIDE" | "EXITED" | "CANCELLED"
  >("ALL");
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchError, setSearchError] = useState("");

  const [clQuery, setClQuery] = useState("");
  const [clResults, setClResults] = useState<DepResult[]>([]);
  const [clBusy, setClBusy] = useState(false);
  const [clError, setClError] = useState("");
  const [clActionBusy, setClActionBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!result || result._cached) return;
    const hasAction =
      result.ok ||
      result.code === "NOT_YET_VALID" ||
      result.code === "INSIDE" ||
      (!result.ok &&
        result.code !== "NOT_YET_VALID" &&
        result.permit?.visit?.status === "INSIDE");
    if (hasAction) setTimeout(() => primaryBtnRef.current?.focus(), 60);
  }, [result]);

  async function loadStats() {
    try {
      const r = await fetch("/api/guard/stats");
      if (r.ok) setStats(await r.json());
    } catch {
      // non-blocking
    }
  }

  async function refreshQueueCount() {
    const q = await getPendingQueue().catch(() => []);
    setQueueCount(q.length);
  }

  // Ref so the online event listener always calls the latest version
  const flushRef = useRef<(() => Promise<void>) | undefined>(undefined);

  async function flushQueue() {
    if (isSyncing) return;
    setIsSyncing(true);
    const actions = await getPendingQueue().catch(() => []);
    let synced = 0;
    let discarded = 0;

    for (const action of actions) {
      try {
        let url = "";
        let body: object = {};
        if (action.type === "entry") {
          url = "/api/visits/entry";
          body = { permitId: action.permitId, token: action.token, gateId: action.gateId };
        } else if (action.type === "exit") {
          url = "/api/visits/exit";
          body = { permitId: action.permitId, gateId: action.gateId };
        } else {
          url = "/api/visits/deny";
          body = { permitId: action.permitId, gateId: action.gateId, reason: action.reason };
        }
        const r = await fetch(url, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        });
        if (r.ok) {
          await removeFromQueue(action.id!).catch(() => {});
          synced++;
        } else if (r.status === 409 || r.status === 404) {
          // Already processed or permit not found — remove from queue silently
          await removeFromQueue(action.id!).catch(() => {});
          discarded++;
        }
        // Other status codes: leave in queue (transient server error)
      } catch {
        break; // Network still down — stop trying
      }
    }

    setIsSyncing(false);
    await refreshQueueCount();
    if (synced > 0) {
      toast.success(
        `${synced} queued action${synced !== 1 ? "s" : ""} synced successfully.`
      );
      loadStats();
    }
    if (discarded > 0) {
      toast.info(
        `${discarded} action${discarded !== 1 ? "s" : ""} removed (permit already used or expired).`
      );
    }
  }

  // Keep ref up-to-date every render
  useEffect(() => {
    flushRef.current = flushQueue;
  });

  // Initial setup: gates, stats, permit cache, queue count
  useEffect(() => {
    fetch("/api/gates")
      .then((r) => r.json())
      .then((d) => {
        const list: Gate[] = d.gates ?? [];
        setGates(list);
        const preferred = assignedGateId
          ? list.find((g) => g.id === assignedGateId)
          : null;
        setGateId(preferred?.id ?? list[0]?.id ?? "");
      });
    loadStats();

    // Seed the offline permit cache
    pruneOldPermits().catch(() => {});
    fetch("/api/guard/cache-permits")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.permits?.length) {
          return cachePermits(d.permits as CachedPermit[]);
        }
      })
      .catch(() => {});

    // Load initial queue count
    refreshQueueCount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignedGateId]);

  // Flush queued actions when connection returns
  useEffect(() => {
    function handleOnline() {
      flushRef.current?.();
      loadStats();
    }
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function verifyToken(value: string) {
    setResult(null);
    try {
      const r = await fetch("/api/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: value }),
      });
      const data: VerifyResult = await r.json();

      // Service worker returns code:"OFFLINE" (503) when it has no cached
      // verify result. Fall through to IndexedDB before showing NO CONNECTION.
      if (data.code === "OFFLINE") {
        const cached = await getCachedPermit(value).catch(() => null);
        if (cached) {
          setResult(buildResultFromCache(cached));
          return;
        }
      }

      setResult(data);

      // Cache the live result for offline use
      if (data.permit) {
        const p = data.permit;
        cachePermit({
          token: value,
          permitId: p.id,
          visitDate: p.visitDate,
          visitEndDate: p.visitEndDate ?? null,
          startTime: p.startTime,
          endTime: p.endTime,
          permitStatus: data.code === "CANCELLED" ? "CANCELLED" : "APPROVED",
          purpose: p.purpose,
          vehicleRegistration: p.vehicleRegistration ?? null,
          vehicleType: p.vehicleType ?? null,
          visitorPhotoUrl: p.visitorPhotoUrl ?? null,
          visitor: p.visitor,
          resident: p.resident,
          visitStatus: p.visit?.status ?? null,
          entryAt: p.visit?.entryAt ? String(p.visit.entryAt) : null,
          exitAt: p.visit?.exitAt ? String(p.visit.exitAt) : null,
          cachedAt: Date.now(),
        }).catch(() => {});
      }
    } catch {
      // Network unavailable — try offline cache
      const cached = await getCachedPermit(value).catch(() => null);
      if (cached) {
        setResult(buildResultFromCache(cached));
      } else {
        setResult({ ok: false, code: "OFFLINE" });
      }
    }
  }

  async function entry() {
    try {
      const r = await fetch("/api/visits/entry", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ permitId: result!.permit!.id, token, gateId }),
      });
      const d = await r.json();
      if (!r.ok || d.ok === false) {
        toast.error(d.error || "Entry denied");
        return;
      }
      toast.success("Entry granted. Resident notified.");
      verifyToken(token);
      loadStats();
    } catch {
      await queueAction({
        type: "entry",
        permitId: result!.permit!.id,
        token,
        gateId,
        queuedAt: Date.now(),
      }).catch(() => {});
      setQueueCount((c) => c + 1);
      toast.warning("No network — entry queued and will sync automatically.");
      // Optimistic IDB update: prevent double-entry if permit re-scanned offline
      const cp = await getCachedPermit(token).catch(() => null);
      if (cp) {
        cachePermit({
          ...cp,
          visitStatus: "INSIDE",
          entryAt: new Date().toISOString(),
        }).catch(() => {});
      }
    }
  }

  async function exit() {
    try {
      const r = await fetch("/api/visits/exit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ permitId: result!.permit!.id, gateId }),
      });
      const d = await r.json();
      if (r.ok && d.ok) toast.success("Exit recorded");
      else toast.error(d.error || "Unable to record exit");
      verifyToken(token);
      loadStats();
    } catch {
      await queueAction({
        type: "exit",
        permitId: result!.permit!.id,
        token,
        gateId,
        queuedAt: Date.now(),
      }).catch(() => {});
      setQueueCount((c) => c + 1);
      toast.warning("No network — exit queued and will sync automatically.");
      const cp = await getCachedPermit(token).catch(() => null);
      if (cp) {
        cachePermit({
          ...cp,
          visitStatus: "EXITED",
          exitAt: new Date().toISOString(),
        }).catch(() => {});
      }
    }
  }

  async function depEntry() {
    const dep = result?.dependent;
    if (!dep) return;
    try {
      const r = await fetch(`/api/guard/dependents/${dep.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "entry", gateId }),
      });
      const d = await r.json();
      if (!r.ok) {
        toast.error(d.error || "Entry failed");
        return;
      }
      toast.success("Entry logged. Resident notified.");
      verifyToken(token);
      loadStats();
    } catch {
      toast.error("No network — dependent passes cannot be recorded offline.");
    }
  }

  async function depExit() {
    const dep = result?.dependent;
    if (!dep) return;
    try {
      const r = await fetch(`/api/guard/dependents/${dep.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "exit", gateId }),
      });
      const d = await r.json();
      if (!r.ok) {
        toast.error(d.error || "Exit failed");
        return;
      }
      toast.success("Exit recorded");
      verifyToken(token);
      loadStats();
    } catch {
      toast.error("No network — dependent passes cannot be recorded offline.");
    }
  }

  async function confirmDeny() {
    if (!result?.permit) return;
    if (denyReason.trim().length < 5) {
      toast.error("Please provide a reason (at least 5 characters)");
      return;
    }
    setDenyBusy(true);
    try {
      const r = await fetch("/api/visits/deny", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          permitId: result.permit.id,
          gateId,
          reason: denyReason.trim(),
        }),
      });
      const d = await r.json();
      setDenyBusy(false);
      if (r.ok && d.ok) {
        toast.success("Entry denied. Reason recorded.");
        setDenyOpen(false);
        setDenyReason("");
        verifyToken(token);
        loadStats();
      } else {
        toast.error(d.error || "Failed to record denial");
      }
    } catch {
      setDenyBusy(false);
      await queueAction({
        type: "deny",
        permitId: result.permit.id,
        token,
        gateId,
        reason: denyReason.trim(),
        queuedAt: Date.now(),
      }).catch(() => {});
      setQueueCount((c) => c + 1);
      setDenyOpen(false);
      setDenyReason("");
      toast.warning("No network — denial queued and will sync automatically.");
      const cp = await getCachedPermit(token).catch(() => null);
      if (cp) {
        cachePermit({ ...cp, visitStatus: "DENIED" }).catch(() => {});
      }
    }
  }

  async function doSearch() {
    setSearchError("");
    if (searchQuery.trim().length < 2) {
      setSearchError("Enter at least 2 characters to search");
      return;
    }
    setSearchBusy(true);
    const r = await fetch(
      `/api/permits/search?q=${encodeURIComponent(searchQuery.trim())}`
    );
    const d = await r.json();
    setSearchBusy(false);
    if (!r.ok) {
      setSearchError(d.error || "Search failed");
      return;
    }
    setSearchResults(d.permits ?? []);
    if ((d.permits ?? []).length === 0) setSearchError("No permits found");
  }

  function pickSearchResult(r: SearchResult) {
    setToken(r.permitNumber);
    verifyToken(r.permitNumber);
    setSearchResults([]);
    setSearchQuery("");
  }

  async function doClSearch() {
    setClError("");
    if (clQuery.trim().length < 2) {
      setClError("Enter at least 2 characters");
      return;
    }
    setClBusy(true);
    const r = await fetch(
      `/api/guard/dependents?q=${encodeURIComponent(clQuery.trim())}`
    );
    const d = await r.json();
    setClBusy(false);
    setClResults(d.dependents ?? []);
    if ((d.dependents ?? []).length === 0)
      setClError("No matching base residents found");
  }

  async function clAction(dep: DepResult, action: "entry" | "exit") {
    setClActionBusy(dep.id);
    const r = await fetch(`/api/guard/dependents/${dep.id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, gateId }),
    });
    const d = await r.json();
    setClActionBusy(null);
    if (!r.ok) {
      toast.error(d.error || "Action failed");
      return;
    }
    toast.success(
      action === "entry" ? "Entry logged. Resident notified." : "Exit recorded."
    );
    setClResults((prev) =>
      prev.map((dep2) => {
        if (dep2.id !== dep.id) return dep2;
        const now = new Date().toISOString();
        if (action === "entry")
          return {
            ...dep2,
            entries: [{ entryAt: now, exitAt: null }, ...dep2.entries],
          };
        return {
          ...dep2,
          entries: dep2.entries.map((e, i) =>
            i === 0 ? { ...e, exitAt: now } : e
          ),
        };
      })
    );
    loadStats();
  }

  const selectedGateName = gates.find((g) => g.id === gateId)?.name ?? "";
  const p = result?.permit;
  const dep = result?.type === "dependent" ? result.dependent : null;
  const cfg = result
    ? CODE_CONFIG[result.code] ?? {
        label: result.code,
        icon: <AlertCircle size={20} />,
        variant: "warn" as const,
      }
    : null;
  const vstyle = cfg ? VARIANT_STYLES[cfg.variant] : null;

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-5">
      {/* Stats 4 cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center gap-2 mb-2">
              <DoorOpen
                size={16}
                style={{ color: "var(--muted-foreground)" }}
              />
              <span
                className="text-[11px] font-bold uppercase tracking-widest"
                style={{ color: "var(--muted-foreground)" }}
              >
                Gate
              </span>
            </div>
            <div
              className="text-xl font-extrabold"
              style={{ color: "var(--afit-navy)" }}
            >
              {selectedGateName}
            </div>
            <div
              className="text-xs mt-0.5"
              style={{ color: "var(--muted-foreground)" }}
            >
              {guardName}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-4">
            <div className="flex items-center gap-2 mb-2">
              <UserCheck size={16} style={{ color: "oklch(0.52 0.15 145)" }} />
              <span
                className="text-[11px] font-bold uppercase tracking-widest"
                style={{ color: "var(--muted-foreground)" }}
              >
                Inside
              </span>
            </div>
            <div
              className="text-xl font-extrabold"
              style={{ color: "oklch(0.42 0.14 145)" }}
            >
              {stats ? stats.insideCount : ""}
            </div>
            {stats && stats.overstayingCount > 0 ? (
              <div
                className="text-xs mt-0.5 font-semibold"
                style={{ color: "oklch(0.52 0.18 50)" }}
              >
                {stats.overstayingCount} overstaying
              </div>
            ) : (
              <div
                className="text-xs mt-0.5"
                style={{ color: "var(--muted-foreground)" }}
              >
                Currently inside
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock size={16} style={{ color: "var(--muted-foreground)" }} />
              <span
                className="text-[11px] font-bold uppercase tracking-widest"
                style={{ color: "var(--muted-foreground)" }}
              >
                Expected
              </span>
            </div>
            <div
              className="text-xl font-extrabold"
              style={{ color: "var(--afit-navy)" }}
            >
              {stats ? stats.expectedCount : ""}
            </div>
            <div
              className="text-xs mt-0.5"
              style={{ color: "var(--muted-foreground)" }}
            >
              Expected today
            </div>
          </CardContent>
        </Card>

        <div
          className="afit-gradient-hero rounded-2xl p-5 shadow-sm"
          style={{ border: "1px solid oklch(1 0 0 / 0.12)" }}
        >
          <div className="flex items-center gap-2 mb-2">
            <Users size={16} style={{ color: "oklch(1 0 0 / 0.6)" }} />
            <span
              className="text-[11px] font-bold uppercase tracking-widest"
              style={{ color: "oklch(1 0 0 / 0.5)" }}
            >
              Entries
            </span>
          </div>
          <div className="text-xl font-extrabold text-white">
            {stats ? stats.entriesToday : ""}
          </div>
          <div
            className="text-xs mt-0.5"
            style={{ color: "oklch(1 0 0 / 0.5)" }}
          >
            Entries today
          </div>
        </div>
      </div>

      {/* Offline action queue banner */}
      {queueCount > 0 && (
        <div
          className="rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-sm font-semibold"
          style={{
            background: "oklch(0.69 0.155 73 / 0.08)",
            border: "1px solid oklch(0.69 0.155 73 / 0.25)",
            color: "oklch(0.44 0.13 73)",
          }}
        >
          <span className="flex items-center gap-2">
            <WifiOff size={15} className="shrink-0" />
            {queueCount} action{queueCount !== 1 ? "s" : ""} queued — will
            sync when back online
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={flushQueue}
            disabled={isSyncing}
            style={{ flexShrink: 0 }}
          >
            <RefreshCw
              size={13}
              className={isSyncing ? "animate-spin" : ""}
            />
            {isSyncing ? "Syncing…" : "Sync now"}
          </Button>
        </div>
      )}

      {/* Verification panel */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Gate Verification</CardTitle>
            <p
              className="text-sm mt-0.5 m-0"
              style={{ color: "var(--muted-foreground)" }}
            >
              Scan a QR code or enter a permit number manually.
            </p>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <QrScanner
            onToken={(v) => {
              setToken(v);
              verifyToken(v);
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Gate</Label>
              <Select
                value={gateId}
                onChange={(e) => setGateId(e.target.value)}
              >
                {gates.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Permit No. or QR token</Label>
              <Input
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="EST-20260929-A82KF"
              />
            </div>
          </div>

          <Button
            variant="navy"
            onClick={() => verifyToken(token)}
            className="self-start"
          >
            <ScanLine size={15} /> Verify permit
          </Button>
        </CardContent>
      </Card>

      {/* Result */}
      {result && cfg && vstyle && (
        <div
          className="rounded-2xl p-5"
          style={{
            background: vstyle.bg,
            border: `1px solid ${vstyle.border}`,
          }}
        >
          <div
            className="flex items-center gap-2 mb-4"
            style={{ color: vstyle.color }}
          >
            {cfg.icon}
            <span className="font-extrabold text-base tracking-tight">
              {cfg.label}
            </span>
            {result._cached && (
              <span
                className="ml-auto text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{
                  background: "oklch(0.69 0.155 73 / 0.15)",
                  color: "oklch(0.46 0.14 73)",
                }}
              >
                CACHED
              </span>
            )}
          </div>

          {result._cached && (
            <div
              className="flex items-start gap-2.5 rounded-xl px-4 py-3 mb-4 text-sm"
              style={{
                background: "oklch(0.69 0.155 73 / 0.08)",
                border: "1px solid oklch(0.69 0.155 73 / 0.25)",
                color: "oklch(0.44 0.13 73)",
              }}
            >
              <WifiOff size={15} className="shrink-0 mt-0.5" />
              <span>
                <strong>Offline.</strong> Showing cached result from{" "}
                {Math.round((result._cacheAgeSeconds ?? 0) / 60) < 1
                  ? "less than a minute"
                  : `${Math.round(
                      (result._cacheAgeSeconds ?? 0) / 60
                    )} min`}{" "}
                ago. Actions are queued and will sync when the connection
                returns.
              </span>
            </div>
          )}

          {p && (
            <>
              <div className="flex items-start gap-4 mb-5">
                {p.visitorPhotoUrl ? (
                  <img
                    src={p.visitorPhotoUrl}
                    alt={`Photo of ${p.visitor.fullName}`}
                    className="w-24 h-24 rounded-xl object-cover shrink-0"
                    style={{
                      border: "2px solid white",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
                    }}
                  />
                ) : (
                  <div
                    className="w-24 h-24 rounded-xl shrink-0 flex items-center justify-center"
                    style={{ background: "oklch(0.38 0.28 265 / 0.1)" }}
                  >
                    <User size={32} style={{ color: "var(--afit-navy)" }} />
                  </div>
                )}
                <div>
                  <div className="text-2xl font-extrabold tracking-tight leading-tight">
                    {p.visitor.fullName}
                  </div>
                  <div
                    className="text-sm mt-0.5"
                    style={{ color: "var(--muted-foreground)" }}
                  >
                    {p.visitor.phone}
                  </div>
                  <div className="text-sm mt-2">
                    Visiting <strong>{p.resident.fullName}</strong> · House{" "}
                    {p.resident.houseNumber}
                  </div>
                  {p.visit?.status === "INSIDE" && p.visit.entryAt && (
                    <div
                      className="text-xs font-semibold mt-1.5 flex items-center gap-1"
                      style={{ color: "oklch(0.32 0.12 145)" }}
                    >
                      <CheckCircle size={12} />
                      Inside since{" "}
                      {new Date(p.visit.entryAt).toLocaleTimeString("en-NG", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 text-sm mb-5">
                {[
                  ["Purpose", p.purpose],
                  [
                    "Dates",
                    p.visitEndDate
                      ? `${p.visitDate} – ${p.visitEndDate}`
                      : p.visitDate,
                  ],
                  ["Time", `${p.startTime}–${p.endTime}`],
                  ["Vehicle", p.vehicleRegistration || "Not specified"],
                  ["Permit No.", p.permitNumber],
                ].map(([lbl, val]) => (
                  <div key={lbl}>
                    <div
                      className="text-[11px] font-bold uppercase tracking-widest mb-0.5"
                      style={{ color: "var(--muted-foreground)" }}
                    >
                      {lbl}
                    </div>
                    <div className="font-semibold">{val}</div>
                  </div>
                ))}
              </div>

              {p.visit && p.visit.status !== "INSIDE" && (
                <div className="mb-4">
                  <Badge status={p.visit.status} />
                </div>
              )}

              <div className="flex flex-col gap-2 mt-2">
                {/* NOT_YET_VALID callout — only shown when live */}
                {result.code === "NOT_YET_VALID" && !result._cached && (
                  <div
                    className="rounded-xl px-4 py-3 text-sm flex items-start gap-2"
                    style={{
                      background: "oklch(0.69 0.155 73 / 0.08)",
                      border: "1px solid oklch(0.69 0.155 73 / 0.25)",
                      color: "oklch(0.44 0.13 73)",
                    }}
                  >
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <span>
                      Window starts at <strong>{p.startTime}</strong> override
                      will be logged.
                    </span>
                  </div>
                )}

                {/* Grant Entry — available online and offline (queued when offline) */}
                {(result.ok || result.code === "NOT_YET_VALID") && (
                  <button
                    ref={primaryBtnRef}
                    onClick={entry}
                    className="w-full rounded-xl py-4 text-base font-bold flex items-center justify-center gap-2.5 active:opacity-80 transition-opacity"
                    style={{
                      background:
                        result.code === "NOT_YET_VALID"
                          ? "oklch(0.62 0.155 73)"
                          : "var(--afit-navy)",
                      color: "white",
                    }}
                  >
                    <LogIn size={18} />
                    {result.code === "NOT_YET_VALID"
                      ? "Override & Grant Entry"
                      : "Grant Entry"}
                    {result._cached && (
                      <span className="text-xs font-normal opacity-75 ml-1">
                        (queued)
                      </span>
                    )}
                  </button>
                )}

                {/* Deny entry — available online and offline (queued when offline) */}
                {(result.ok || result.code === "NOT_YET_VALID") && (
                  <button
                    onClick={() => setDenyOpen(true)}
                    className="w-full text-sm font-semibold py-2 rounded-xl transition-colors"
                    style={{ color: "oklch(0.42 0.18 27)" }}
                  >
                    <XCircle
                      size={13}
                      className="inline mr-1.5 align-middle"
                    />
                    Deny entry
                    {result._cached && (
                      <span className="text-xs font-normal opacity-75 ml-1">
                        (queued)
                      </span>
                    )}
                  </button>
                )}

                {/* Overstay warning */}
                {result.overstaying && (
                  <div
                    className="rounded-xl px-4 py-3 text-sm flex items-start gap-2"
                    style={{
                      background: "oklch(0.69 0.155 73 / 0.08)",
                      border: "1px solid oklch(0.69 0.155 73 / 0.25)",
                      color: "oklch(0.44 0.13 73)",
                    }}
                  >
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                    <span>
                      Permitted time window has elapsed please record exit or
                      take appropriate action.
                    </span>
                  </div>
                )}

                {/* Mark Exit — available online and offline (queued when offline) */}
                {!result.ok &&
                  result.code !== "NOT_YET_VALID" &&
                  p.visit?.status === "INSIDE" && (
                    <button
                      ref={primaryBtnRef}
                      onClick={exit}
                      className="w-full rounded-xl py-4 text-base font-bold flex items-center justify-center gap-2.5 active:opacity-80 transition-opacity"
                      style={{
                        background: "oklch(0.42 0.14 145)",
                        color: "white",
                      }}
                    >
                      <LogOut size={18} />
                      Mark Exit
                      {result._cached && (
                        <span className="text-xs font-normal opacity-75 ml-1">
                          (queued)
                        </span>
                      )}
                    </button>
                  )}
              </div>
            </>
          )}

          {dep && (
            <>
              <div className="flex items-start gap-4 mb-5">
                {dep.photoUrl ? (
                  <img
                    src={dep.photoUrl}
                    alt={`Photo of ${dep.fullName}`}
                    className="w-24 h-24 rounded-xl object-cover shrink-0"
                    style={{
                      border: "2px solid white",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
                    }}
                  />
                ) : (
                  <div
                    className="w-24 h-24 rounded-xl shrink-0 flex items-center justify-center"
                    style={{ background: "oklch(0.38 0.28 265 / 0.1)" }}
                  >
                    <User size={32} style={{ color: "var(--afit-navy)" }} />
                  </div>
                )}
                <div>
                  <div className="text-2xl font-extrabold tracking-tight leading-tight">
                    {dep.fullName}
                  </div>
                  <div
                    className="text-sm mt-0.5"
                    style={{ color: "var(--muted-foreground)" }}
                  >
                    {REL_LABEL[dep.relationship] ?? dep.relationship} ·{" "}
                    {dep.phone}
                  </div>
                  <div className="text-sm mt-2">
                    Resident of <strong>{dep.resident.fullName}</strong> · House{" "}
                    {dep.resident.houseNumber}
                  </div>
                  {dep.isInside && (
                    <div
                      className="text-xs font-semibold mt-1.5 flex items-center gap-1"
                      style={{ color: "oklch(0.32 0.12 145)" }}
                    >
                      <CheckCircle size={12} />
                      Currently inside
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm mb-5">
                {[
                  ["Pass No.", dep.passNumber],
                  [
                    "Valid until",
                    dep.endDate
                      ? new Date(dep.endDate).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : ",",
                  ],
                  ["Pass status", dep.status],
                ].map(([lbl, val]) => (
                  <div key={lbl}>
                    <div
                      className="text-[11px] font-bold uppercase tracking-widest mb-0.5"
                      style={{ color: "var(--muted-foreground)" }}
                    >
                      {lbl}
                    </div>
                    <div className="font-semibold">{val}</div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-2 mt-2">
                {result.ok && !result._cached && (
                  <button
                    ref={primaryBtnRef}
                    onClick={depEntry}
                    className="w-full rounded-xl py-4 text-base font-bold flex items-center justify-center gap-2.5 active:opacity-80 transition-opacity"
                    style={{ background: "var(--afit-navy)", color: "white" }}
                  >
                    <LogIn size={18} />
                    Log Entry
                  </button>
                )}

                {result.code === "INSIDE" && !result._cached && (
                  <button
                    ref={primaryBtnRef}
                    onClick={depExit}
                    className="w-full rounded-xl py-4 text-base font-bold flex items-center justify-center gap-2.5 active:opacity-80 transition-opacity"
                    style={{
                      background: "oklch(0.42 0.14 145)",
                      color: "white",
                    }}
                  >
                    <LogOut size={18} />
                    Record Exit
                  </button>
                )}

                {result._cached && (
                  <p
                    className="text-xs font-semibold text-center py-2"
                    style={{ color: "oklch(0.46 0.14 73)" }}
                  >
                    <WifiOff size={12} className="inline mr-1" />
                    Reconnect to record dependent entry or exit
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Search by name */}
      <Card>
        <CardHeader>
          <CardTitle>Search permits</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div>
            <Label>Search visitor, resident, house number or permit no.</Label>
            <div className="flex gap-2 mt-1">
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchError("");
                }}
                onKeyDown={(e) => e.key === "Enter" && doSearch()}
                placeholder="e.g. John Doe, House B12, EST-…"
              />
              <Button variant="navy" onClick={doSearch} disabled={searchBusy}>
                <Search size={14} /> {searchBusy ? "Searching…" : "Search"}
              </Button>
            </div>
            {searchError && (
              <p
                className="text-xs mt-1.5"
                style={{ color: "oklch(0.42 0.18 27)" }}
              >
                {searchError}
              </p>
            )}
          </div>

          {searchResults.length > 0 &&
            (() => {
              const FILTER_TABS = [
                { key: "ALL", label: "All" },
                { key: "EXPECTED", label: "Expected" },
                { key: "INSIDE", label: "Inside" },
                { key: "EXITED", label: "Exited" },
                { key: "CANCELLED", label: "Cancelled" },
              ] as const;

              const counts: Record<string, number> = {
                ALL: searchResults.length,
              };
              for (const r of searchResults) {
                const vs = r.visitStatus ?? "EXPECTED";
                counts[vs] = (counts[vs] ?? 0) + 1;
              }

              const visible =
                searchFilter === "ALL"
                  ? searchResults
                  : searchResults.filter(
                      (r) => (r.visitStatus ?? "EXPECTED") === searchFilter
                    );

              return (
                <>
                  <div className="flex gap-1 flex-wrap">
                    {FILTER_TABS.map((t) => (
                      <button
                        key={t.key}
                        onClick={() => setSearchFilter(t.key)}
                        className="px-3 py-1 rounded-lg text-xs font-semibold transition-colors"
                        style={
                          searchFilter === t.key
                            ? { background: "var(--sidebar)", color: "white" }
                            : {
                                background: "var(--muted)",
                                color: "var(--muted-foreground)",
                              }
                        }
                      >
                        {t.label}
                        {counts[t.key === "ALL" ? "ALL" : t.key] != null && (
                          <span className="ml-1.5 opacity-70">
                            {counts[t.key === "ALL" ? "ALL" : t.key] ?? 0}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>

                  {visible.length === 0 ? (
                    <p
                      className="text-xs text-center py-3"
                      style={{ color: "var(--muted-foreground)" }}
                    >
                      No permits match this filter.
                    </p>
                  ) : (
                    <div
                      className="rounded-xl overflow-hidden"
                      style={{ border: "1px solid var(--border)" }}
                    >
                      {visible.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => pickSearchResult(r)}
                          className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors hover:bg-muted/50"
                          style={{ borderBottom: "1px solid var(--border)" }}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-sm">
                              {r.visitor.fullName}
                            </div>
                            <div
                              className="text-xs mt-0.5"
                              style={{ color: "var(--muted-foreground)" }}
                            >
                              {r.resident.fullName} · House{" "}
                              {r.resident.houseNumber}
                            </div>
                          </div>
                          <div className="text-right shrink-0 flex flex-col items-end gap-1">
                            <Badge
                              status={permitDisplayStatus(
                                r.status,
                                r.visitStatus
                              )}
                            />
                            <div
                              className="font-mono text-xs font-bold"
                              style={{ color: "var(--afit-navy)" }}
                            >
                              {r.permitNumber}
                            </div>
                            <div
                              className="text-xs"
                              style={{ color: "var(--muted-foreground)" }}
                            >
                              {r.visitDate}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}
        </CardContent>
      </Card>

      {/* Clearance List */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Clearance List</CardTitle>
            <p
              className="text-sm mt-0.5 m-0"
              style={{ color: "var(--muted-foreground)" }}
            >
              Base residents with standing access no daily QR needed.
            </p>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div>
            <Label>Search by name, house number or pass number</Label>
            <div className="flex gap-2 mt-1">
              <Input
                value={clQuery}
                onChange={(e) => {
                  setClQuery(e.target.value);
                  setClError("");
                }}
                onKeyDown={(e) => e.key === "Enter" && doClSearch()}
                placeholder="e.g. Amaka, House B4, DEP-…"
              />
              <Button variant="navy" onClick={doClSearch} disabled={clBusy}>
                <Search size={14} /> {clBusy ? "Searching…" : "Search"}
              </Button>
            </div>
            {clError && (
              <p
                className="text-xs mt-1.5"
                style={{ color: "oklch(0.42 0.18 27)" }}
              >
                {clError}
              </p>
            )}
          </div>

          {clResults.length > 0 && (
            <div className="flex flex-col gap-3 mt-1">
              {clResults.map((dep) => {
                const isActive = dep.status === "ACTIVE";
                const lastEntry = dep.entries[0];
                const isInside = lastEntry && !lastEntry.exitAt;
                const busy = clActionBusy === dep.id;

                return (
                  <div
                    key={dep.id}
                    className="rounded-xl p-4"
                    style={{
                      border: `1px solid ${
                        isActive
                          ? "oklch(0.52 0.15 145 / 0.3)"
                          : "oklch(0.577 0.245 27 / 0.25)"
                      }`,
                      background: isActive
                        ? "oklch(0.52 0.15 145 / 0.04)"
                        : "oklch(0.577 0.245 27 / 0.04)",
                    }}
                  >
                    <div className="flex items-start gap-3">
                      {dep.photoUrl ? (
                        <img
                          src={dep.photoUrl}
                          alt={dep.fullName}
                          className="w-16 h-16 rounded-xl object-cover shrink-0"
                          style={{
                            border: "2px solid white",
                            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                          }}
                        />
                      ) : (
                        <div
                          className="w-16 h-16 rounded-xl shrink-0 flex items-center justify-center"
                          style={{ background: "oklch(0.38 0.28 265 / 0.1)" }}
                        >
                          <User
                            size={24}
                            style={{ color: "var(--afit-navy)" }}
                          />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                          <div className="font-bold text-base">
                            {dep.fullName}
                          </div>
                          <span
                            className="text-xs font-bold px-2 py-0.5 rounded-full"
                            style={
                              isActive
                                ? {
                                    background: "oklch(0.52 0.15 145 / 0.1)",
                                    color: "oklch(0.32 0.12 145)",
                                  }
                                : {
                                    background: "oklch(0.577 0.245 27 / 0.1)",
                                    color: "oklch(0.42 0.18 27)",
                                  }
                            }
                          >
                            {isActive ? "ACTIVE PASS" : dep.status}
                          </span>
                        </div>
                        <div
                          className="text-sm mb-1"
                          style={{ color: "var(--muted-foreground)" }}
                        >
                          {REL_LABEL[dep.relationship] ?? dep.relationship} of{" "}
                          <strong>{dep.resident.user.fullName}</strong> · House{" "}
                          {dep.resident.houseNumber}
                        </div>
                        <div
                          className="text-xs mb-2"
                          style={{ color: "var(--muted-foreground)" }}
                        >
                          {dep.phone} · {dep.passNumber} · Valid until{" "}
                          {dep.endDate
                            ? new Date(dep.endDate).toLocaleDateString(
                                "en-GB",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                }
                              )
                            : ""}
                        </div>

                        {isActive && (
                          <div className="flex gap-2 flex-wrap">
                            {!isInside ? (
                              <Button
                                size="sm"
                                variant="navy"
                                disabled={busy}
                                onClick={() => clAction(dep, "entry")}
                              >
                                <LogIn size={13} />{" "}
                                {busy ? "Logging…" : "Log Entry"}
                              </Button>
                            ) : (
                              <>
                                <span
                                  className="text-xs font-semibold flex items-center gap-1.5 mr-1"
                                  style={{ color: "oklch(0.32 0.12 145)" }}
                                >
                                  <CheckCircle size={13} /> Currently inside
                                </span>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={busy}
                                  onClick={() => clAction(dep, "exit")}
                                >
                                  <LogOut size={13} />{" "}
                                  {busy ? "Recording…" : "Record Exit"}
                                </Button>
                              </>
                            )}
                          </div>
                        )}

                        {!isActive && (
                          <p
                            className="text-xs font-semibold mt-1"
                            style={{ color: "oklch(0.42 0.18 27)" }}
                          >
                            Pass is {dep.status.toLowerCase()} entry not
                            permitted. Contact admin to renew.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Deny Entry Dialog */}
      <Dialog
        open={denyOpen}
        onOpenChange={(open) => {
          setDenyOpen(open);
          if (!open) setDenyReason("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deny Entry</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <p className="text-sm" style={{ color: "var(--muted-foreground)" }}>
              Provide a reason for denying entry to{" "}
              <strong>{p?.visitor.fullName}</strong>.
            </p>
            <div>
              <Label>Reason for denial</Label>
              <textarea
                value={denyReason}
                onChange={(e) => setDenyReason(e.target.value)}
                placeholder="Reason for denial…"
                className="w-full rounded-lg border px-3 py-2 text-sm mt-1"
                style={{
                  borderColor: "var(--border)",
                  minHeight: "90px",
                  resize: "vertical",
                }}
                minLength={5}
              />
              {denyReason.length > 0 && denyReason.trim().length < 5 && (
                <p
                  className="text-xs mt-1"
                  style={{ color: "oklch(0.42 0.18 27)" }}
                >
                  Reason must be at least 5 characters.
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDenyOpen(false)}
              disabled={denyBusy}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeny}
              disabled={denyBusy || denyReason.trim().length < 5}
            >
              {denyBusy ? "Recording…" : "Confirm denial"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
