"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { toast } from "sonner";
import Badge from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Pencil, Check, X, DoorOpen, KeyRound, Smartphone, Trash2, Eye, EyeOff, ClipboardList, MoreHorizontal, Unlink } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";

type GateRow = {
  id: string;
  name: string;
  description?: string;
  active: boolean;
  hasCredentials: boolean;
  isPaired: boolean;
  devicePairedAt: string | null;
  _count: { guards: number; entryVisits: number };
};

export default function GatesClient({
  initialGates,
}: {
  initialGates: GateRow[];
}) {
  const router = useRouter();
  const [gates, setGates] = useState(initialGates);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<{
    id: string;
    name: string;
    description: string;
  } | null>(null);
  const [toggleConfirm, setToggleConfirm] = useState<GateRow | null>(null);
  const [toggleBusy, setToggleBusy] = useState(false);

  // Credentials dialog
  const [credTarget, setCredTarget] = useState<GateRow | null>(null);
  const [credForm, setCredForm] = useState({ username: "", password: "" });
  const [credBusy, setCredBusy] = useState(false);
  const [showCredPwd, setShowCredPwd] = useState(false);

  // Pair device dialog
  const [pairTarget, setPairTarget] = useState<GateRow | null>(null);
  const [pairUrl, setPairUrl] = useState<string | null>(null);
  const [pairQr, setPairQr] = useState<string | null>(null);
  const [pairBusy, setPairBusy] = useState(false);

  useEffect(() => {
    if (!pairUrl) { setPairQr(null); return; }
    const full = typeof window !== "undefined" ? `${window.location.origin}${pairUrl}` : pairUrl;
    QRCode.toDataURL(full, { margin: 1, width: 240, color: { dark: "#1e3659", light: "#ffffff" } })
      .then(setPairQr)
      .catch(() => setPairQr(null));
  }, [pairUrl]);

  // Reset pairing
  const [resetConfirm, setResetConfirm] = useState<GateRow | null>(null);
  const [resetBusy, setResetBusy] = useState(false);

  // Delete
  const [deleteConfirm, setDeleteConfirm] = useState<GateRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/gates", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, description: desc || undefined }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Unable to create gate");
      return;
    }
    setGates((prev) => [
      ...prev,
      { ...data.gate, hasCredentials: false, isPaired: false, devicePairedAt: null, _count: { guards: 0, entryVisits: 0 } },
    ]);
    setName("");
    setDesc("");
    toast.success(`Gate "${data.gate.name}" created`);
  }

  async function patch(
    id: string,
    update: Partial<{ name: string; description: string; active: boolean }>
  ) {
    const res = await fetch(`/api/admin/gates/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(update),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Update failed");
      return;
    }
    setGates((prev) =>
      prev.map((g) => (g.id === id ? { ...g, ...data.gate } : g))
    );
    setEditing(null);
    return data;
  }

  async function confirmToggle() {
    if (!toggleConfirm) return;
    setToggleBusy(true);
    await patch(toggleConfirm.id, { active: !toggleConfirm.active });
    toast.success(
      `Gate "${toggleConfirm.name}" ${toggleConfirm.active ? "deactivated" : "activated"}`
    );
    setToggleBusy(false);
    setToggleConfirm(null);
  }

  async function saveCredentials() {
    if (!credTarget) return;
    setCredBusy(true);
    const res = await fetch(`/api/admin/gates/${credTarget.id}/credentials`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(credForm),
    });
    const data = await res.json();
    setCredBusy(false);
    if (!res.ok) {
      toast.error(data.error || "Failed to save credentials");
      return;
    }
    setGates((prev) =>
      prev.map((g) => g.id === credTarget.id ? { ...g, hasCredentials: true } : g)
    );
    toast.success(`Credentials set for "${credTarget.name}"`);
    setCredTarget(null);
    setCredForm({ username: "", password: "" });
  }

  async function resetPairing() {
    if (!resetConfirm) return;
    setResetBusy(true);
    const res = await fetch(`/api/admin/gates/${resetConfirm.id}/pair`, { method: "DELETE" });
    const data = await res.json();
    setResetBusy(false);
    if (!res.ok) { toast.error(data.error || "Reset failed"); setResetConfirm(null); return; }
    setGates((prev) =>
      prev.map((g) => g.id === resetConfirm.id ? { ...g, isPaired: false, devicePairedAt: null } : g)
    );
    toast.success(`Device pairing reset for "${resetConfirm.name}"`);
    setResetConfirm(null);
  }

  async function deleteGate() {
    if (!deleteConfirm) return;
    setDeleteBusy(true);
    const res = await fetch(`/api/admin/gates/${deleteConfirm.id}`, { method: "DELETE" });
    const data = await res.json();
    setDeleteBusy(false);
    if (!res.ok) {
      toast.error(data.error || "Delete failed");
      setDeleteConfirm(null);
      return;
    }
    setGates((prev) => prev.filter((g) => g.id !== deleteConfirm.id));
    toast.success(`Gate "${deleteConfirm.name}" deleted`);
    setDeleteConfirm(null);
  }

  async function generatePairLink(gate: GateRow) {
    setPairTarget(gate);
    setPairUrl(null);
    setPairBusy(true);
    const res = await fetch(`/api/admin/gates/${gate.id}/pair`, {
      method: "POST",
    });
    const data = await res.json();
    setPairBusy(false);
    if (!res.ok) {
      toast.error(data.error || "Failed to generate pairing link");
      setPairTarget(null);
      return;
    }
    setPairUrl(data.setupUrl);
    setGates((prev) =>
      prev.map((g) => g.id === gate.id ? { ...g, isPaired: true } : g)
    );
  }

  return (
    <div className="max-w-4xl flex flex-col gap-5">
      <ConfirmDialog
        open={!!resetConfirm}
        title="Reset device pairing?"
        description={`The current device paired to "${resetConfirm?.name}" will be disconnected and will no longer be able to log in. You will need to generate a new setup link and pair a replacement device.`}
        confirmLabel="Reset pairing"
        destructive
        loading={resetBusy}
        onConfirm={resetPairing}
        onCancel={() => setResetConfirm(null)}
      />
      <ConfirmDialog
        open={!!deleteConfirm}
        title="Delete Gate?"
        description={`"${deleteConfirm?.name}" will be permanently removed. This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        loading={deleteBusy}
        onConfirm={deleteGate}
        onCancel={() => setDeleteConfirm(null)}
      />
      <ConfirmDialog
        open={!!toggleConfirm}
        title={toggleConfirm?.active ? "Deactivate Gate?" : "Activate Gate?"}
        description={
          toggleConfirm?.active
            ? `Guards will no longer be able to use "${toggleConfirm?.name}" for entry/exit.`
            : `Restore "${toggleConfirm?.name}" for use at the gate.`
        }
        confirmLabel={toggleConfirm?.active ? "Deactivate" : "Activate"}
        destructive={!!toggleConfirm?.active}
        loading={toggleBusy}
        onConfirm={confirmToggle}
        onCancel={() => setToggleConfirm(null)}
      />

      {/* Set Credentials Dialog */}
      <Dialog open={!!credTarget} onOpenChange={(open) => { if (!open) { setCredTarget(null); setCredForm({ username: "", password: "" }); setShowCredPwd(false); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set Gate Credentials: {credTarget?.name}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div>
              <Label>Username</Label>
              <Input
                value={credForm.username}
                onChange={(e) => setCredForm((f) => ({ ...f, username: e.target.value }))}
                placeholder="main-gate"
                minLength={3}
              />
            </div>
            <div>
              <Label>Password</Label>
              <div className="relative">
                <Input
                  type={showCredPwd ? "text" : "password"}
                  value={credForm.password}
                  onChange={(e) => setCredForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="Min 8 characters"
                  minLength={8}
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowCredPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg transition-colors hover:bg-muted"
                  style={{ color: "var(--muted-foreground)" }}
                >
                  {showCredPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCredTarget(null); setCredForm({ username: "", password: "" }); }} disabled={credBusy}>
              Cancel
            </Button>
            <Button
              variant="navy"
              onClick={saveCredentials}
              disabled={credBusy || credForm.username.length < 3 || credForm.password.length < 8}
            >
              {credBusy ? "Saving…" : "Save credentials"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pair Device Dialog */}
      <Dialog open={!!pairTarget} onOpenChange={(open) => { if (!open) { setPairTarget(null); setPairUrl(null); setPairQr(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pair Device: {pairTarget?.name}</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            {pairBusy && (
              <p className="text-sm text-center py-4" style={{ color: "var(--muted-foreground)" }}>
                Generating link…
              </p>
            )}
            {pairUrl && (
              <div className="flex flex-col gap-4">
                <p className="text-sm" style={{ color: "var(--muted-foreground)" }}>
                  Scan the QR code on the gate tablet, or copy the link and open it there. Expires in 2 hours.
                </p>

                {/* QR code */}
                {pairQr && (
                  <div className="flex justify-center">
                    <div
                      className="rounded-2xl p-4 flex flex-col items-center gap-2"
                      style={{ background: "#f8fafc", border: "1px solid var(--border)" }}
                    >
                      <img src={pairQr} width={200} height={200} alt="Pairing QR code" style={{ borderRadius: 8 }} />
                      <p className="text-xs font-medium" style={{ color: "var(--muted-foreground)" }}>
                        Scan with gate tablet camera
                      </p>
                    </div>
                  </div>
                )}

                {/* URL + copy */}
                <div className="flex flex-col gap-2">
                  <div
                    className="rounded-xl px-4 py-3 font-mono text-xs break-all"
                    style={{ background: "var(--muted)", border: "1px solid var(--border)", color: "var(--muted-foreground)" }}
                  >
                    {typeof window !== "undefined" ? `${window.location.origin}${pairUrl}` : pairUrl}
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      const full = typeof window !== "undefined" ? `${window.location.origin}${pairUrl}` : pairUrl!;
                      navigator.clipboard.writeText(full).then(() => toast.success("Link copied"));
                    }}
                  >
                    Copy link
                  </Button>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setPairTarget(null); setPairUrl(null); setPairQr(null); }}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add gate */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{
                background: "oklch(0.38 0.28 265 / 0.1)",
                color: "var(--afit-navy)",
              }}
            >
              <Plus size={16} />
            </div>
            <CardTitle>Add Gate</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={create} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Gate name *</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Main Gate"
                  required
                />
              </div>
              <div>
                <Label>Description</Label>
                <Input
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Primary visitor entrance"
                />
              </div>
            </div>
            {error && (
              <div
                className="rounded-lg px-3 py-2.5 text-sm"
                style={{
                  background: "oklch(0.577 0.245 27.325 / 0.08)",
                  color: "var(--danger)",
                  border: "1px solid oklch(0.577 0.245 27.325 / 0.2)",
                }}
              >
                {error}
              </div>
            )}
            <div>
              <Button type="submit" variant="navy" disabled={busy}>
                <DoorOpen size={15} /> {busy ? "Creating…" : "Add gate"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Gates table */}
      <Card>
        <CardHeader>
          <CardTitle>All Gates ({gates.length})</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="afit-gradient-soft">
                {[
                  "Name",
                  "Description",
                  "Guards",
                  "Total entries",
                  "Login",
                  "Status",
                  "",
                ].map((h) => (
                  <th
                    key={h}
                    className="h-10 px-4 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
                    style={{
                      color: "var(--afit-navy)",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {gates.map((g) => (
                <tr
                  key={g.id}
                  className="hover:bg-muted/40 transition-colors"
                  style={{ borderBottom: "1px solid var(--border)" }}
                >
                  <td className="px-4 py-3 whitespace-nowrap">
                    {editing?.id === g.id ? (
                      <Input
                        value={editing.name}
                        onChange={(e) =>
                          setEditing((x) => x && { ...x, name: e.target.value })
                        }
                        className="w-40"
                      />
                    ) : (
                      <span className="font-semibold">{g.name}</span>
                    )}
                  </td>
                  <td
                    className="px-4 py-3"
                    style={{ color: "var(--muted-foreground)", minWidth: 160 }}
                  >
                    {editing?.id === g.id ? (
                      <Input
                        value={editing.description}
                        onChange={(e) =>
                          setEditing(
                            (x) => x && { ...x, description: e.target.value }
                          )
                        }
                        className="w-48"
                      />
                    ) : (
                      g.description || ""
                    )}
                  </td>
                  <td
                    className="px-4 py-3 whitespace-nowrap"
                    style={{ color: "var(--muted-foreground)" }}
                  >
                    {g._count.guards}
                  </td>
                  <td
                    className="px-4 py-3 whitespace-nowrap"
                    style={{ color: "var(--muted-foreground)" }}
                  >
                    {g._count.entryVisits}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1 text-xs"
                        title={g.hasCredentials ? "Credentials set" : "No credentials"}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ background: g.hasCredentials ? "oklch(0.52 0.15 145)" : "#d1d5db" }}
                        />
                        Creds
                      </span>
                      <span
                        className="inline-flex items-center gap-1 text-xs"
                        title={g.isPaired && g.devicePairedAt ? `Paired on ${new Date(g.devicePairedAt).toLocaleString('en-GB')}` : "No device paired"}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ background: g.isPaired ? "oklch(0.52 0.15 145)" : "#d1d5db" }}
                        />
                        {g.isPaired && g.devicePairedAt
                          ? `Paired ${new Date(g.devicePairedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}`
                          : "Not paired"}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Badge status={g.active ? "ACTIVE" : "INACTIVE"} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {editing?.id === g.id ? (
                      <div className="flex gap-2">
                        <Button size="xs" variant="navy" onClick={() => patch(g.id, { name: editing.name, description: editing.description })}>
                          <Check size={12} /> Save
                        </Button>
                        <Button size="xs" variant="outline" onClick={() => setEditing(null)}>
                          <X size={12} /> Cancel
                        </Button>
                      </div>
                    ) : (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="xs" variant="outline" className="w-8 px-0">
                            <MoreHorizontal size={14} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => router.push(`/admin/gates/${g.id}`)}>
                            <ClipboardList size={13} /> Activity log
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => setEditing({ id: g.id, name: g.name, description: g.description || "" })}>
                            <Pencil size={13} /> Edit name
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setCredTarget(g); setCredForm({ username: "", password: "" }); }}>
                            <KeyRound size={13} /> Set credentials
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={(e) => { e.preventDefault(); if (!g.isPaired) generatePairLink(g); }}
                            disabled={g.isPaired}
                          >
                            <Smartphone size={13} /> {g.isPaired ? "Device paired" : "Pair device"}
                          </DropdownMenuItem>
                          {g.isPaired && (
                            <DropdownMenuItem
                              onSelect={(e) => { e.preventDefault(); setResetConfirm(g); }}
                              destructive
                            >
                              <Unlink size={13} /> Reset pairing
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setToggleConfirm(g); }} destructive={g.active}>
                            {g.active ? "Deactivate" : "Activate"}
                          </DropdownMenuItem>
                          {g._count.entryVisits === 0 && g._count.guards === 0 && (
                            <DropdownMenuItem destructive onSelect={(e) => { e.preventDefault(); setDeleteConfirm(g); }}>
                              <Trash2 size={13} /> Delete gate
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
