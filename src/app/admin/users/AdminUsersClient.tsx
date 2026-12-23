"use client";
import { useRef, useState } from "react";
import { toast } from "sonner";
import Badge from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  UserPlus,
  Upload,
  Users,
  KeyRound,
  X,
  UserCog,
  RotateCcw,
  Search,
  MoreHorizontal,
  Pencil,
  Home,
  CheckSquare,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

type UserRow = {
  id: string;
  email: string;
  fullName: string;
  role: string;
  userType: string;
  serviceNumber?: string;
  mustChangePassword: boolean;
  active: boolean;
  createdAt: string;
  resident?: {
    id: string;
    houseNumber: string;
    phone: string;
    linkedByResident?: { user: { fullName: string } } | null;
  };
  guard?: {
    id: string;
    assignedGateId?: string;
    assignedGate?: { name: string };
  };
};
type Gate = { id: string; name: string };
type FormState = {
  fullName: string;
  email: string;
  role: string;
  userType: string;
  serviceNumber: string;
  houseNumber: string;
  phone: string;
  assignedGateId: string;
  maritalStatus: string;
  numDependants: string;
};
const EMPTY: FormState = {
  fullName: "",
  email: "",
  role: "RESIDENT",
  userType: "PERSONNEL",
  serviceNumber: "",
  houseNumber: "",
  phone: "",
  assignedGateId: "",
  maritalStatus: "",
  numDependants: "",
};

type EditState = {
  userId: string;
  fullName: string;
  email: string;
  serviceNumber: string;
  houseNumber: string;
  phone: string;
  role: string;
  userType: string;
};

export default function AdminUsersClient({
  initialUsers,
  gates,
}: {
  initialUsers: UserRow[];
  gates: Gate[];
}) {
  const [tab, setTab] = useState<"list" | "create" | "bulk">("list");
  const [users, setUsers] = useState(initialUsers);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{
    tempPassword: string;
    name: string;
    login: string;
  } | null>(null);
  const [bulkResult, setBulkResult] = useState<{
    created: number;
    failed: { row: number; name: string; error: string }[];
    credentials: {
      name: string;
      email: string;
      login: string;
      tempPassword: string;
    }[];
  } | null>(null);
  const [confirm, setConfirm] = useState<{
    userId: string;
    action: "deactivate" | "activate" | "reset-password";
    name: string;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Single edit
  const [editUser, setEditUser] = useState<EditState | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState("");
  const setEdit = (k: keyof EditState, v: string) =>
    setEditUser((x) => (x ? { ...x, [k]: v } : x));

  // Batch select
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [batchHouse, setBatchHouse] = useState("");
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchBusy, setBatchBusy] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const set = (k: string, v: string) => setForm((x) => ({ ...x, [k]: v }));

  function handleFileDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) setSelectedFile(f);
  }

  const [userSearch, setUserSearch] = useState("");
  const [userRole, setUserRole] = useState("");
  const [userType, setUserType] = useState("");
  const [userStatus, setUserStatus] = useState("");

  const visibleUsers = users.filter((u) => {
    if (userRole && u.role !== userRole) return false;
    if (userType && u.userType !== userType) return false;
    if (userStatus === "ACTIVE" && (!u.active || u.mustChangePassword))
      return false;
    if (userStatus === "PENDING" && (!u.active || !u.mustChangePassword))
      return false;
    if (userStatus === "INACTIVE" && u.active) return false;
    if (userSearch) {
      const q = userSearch.toLowerCase();
      return (
        u.fullName.toLowerCase().includes(q) ||
        (u.email?.toLowerCase().includes(q) ?? false) ||
        (u.serviceNumber?.toLowerCase().includes(q) ?? false) ||
        (u.resident?.houseNumber?.toLowerCase().includes(q) ?? false)
      );
    }
    return true;
  });

  // only RESIDENT rows can be batch-selected
  const selectableIds = new Set(visibleUsers.filter(u => u.role === "RESIDENT").map(u => u.id));
  const allVisibleSelected = selectableIds.size > 0 && [...selectableIds].every(id => selected.has(id));

  function toggleSelectAll() {
    if (allVisibleSelected) {
      setSelected(prev => { const n = new Set(prev); selectableIds.forEach(id => n.delete(id)); return n; });
    } else {
      setSelected(prev => { const n = new Set(prev); selectableIds.forEach(id => n.add(id)); return n; });
    }
  }

  function toggleSelect(id: string) {
    setSelected(prev => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        fullName: form.fullName,
        email: form.email,
        role: form.role,
        userType: form.userType,
        serviceNumber: form.serviceNumber || undefined,
        houseNumber: form.houseNumber || undefined,
        phone: form.phone || undefined,
        assignedGateId: form.assignedGateId || undefined,
        maritalStatus: form.maritalStatus || undefined,
        numDependants: form.numDependants ? parseInt(form.numDependants) : undefined,
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Unable to create user");
      return;
    }
    setCreated({
      tempPassword: data.tempPassword,
      name: data.user.fullName,
      login: data.user.serviceNumber || data.user.email,
    });
    setUsers((prev) => [data.user, ...prev]);
    setForm(EMPTY);
    setTab("list");
    toast.success(`Account created for ${data.user.fullName}`);
  }

  function downloadTemplate() {
    const rows = [
      "fullName,email,houseNumber,phone,userType,serviceNumber,maritalStatus,numDependants",
      "Aminu Garba,aminu.garba@example.com,Block A Flat 03,08030000010,PERSONNEL,NAF/55001,MARRIED,4",
      "Ngozi Eze,ngozi.eze@example.com,Block D Flat 07,08030000011,PERSONNEL,NAF/55002,SINGLE,0",
      "Blessing Okonkwo,blessing.okonkwo@example.com,House 15,08030000012,CIVILIAN,,WIDOWED,2",
    ].join("\n");
    const blob = new Blob([rows], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "bulk-import-template.csv";
    a.click();
  }

  async function submitBulk(e: React.FormEvent) {
    e.preventDefault();
    const file = selectedFile || fileRef.current?.files?.[0];
    if (!file) {
      setError("Please select a file");
      return;
    }
    setBusy(true);
    setError("");
    setBulkResult(null);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/users/bulk", {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Import failed");
      return;
    }
    setBulkResult(data);
    toast.success(
      `${data.created} account${data.created !== 1 ? "s" : ""} imported`
    );
    const listRes = await fetch("/api/admin/users");
    const listData = await listRes.json();
    if (listData.users) setUsers(listData.users);
    if (fileRef.current) fileRef.current.value = "";
    setSelectedFile(null);
  }

  async function confirmAction() {
    if (!confirm) return;
    setActionBusy(true);
    const res = await fetch(`/api/admin/users/${confirm.userId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: confirm.action }),
    });
    const data = await res.json();
    setActionBusy(false);
    setConfirm(null);
    if (!res.ok) {
      toast.error(data.error || "Action failed");
      return;
    }
    if (confirm.action === "reset-password") {
      setCreated({
        tempPassword: data.tempPassword,
        name: confirm.name,
        login:
          users.find((u) => u.id === confirm.userId)?.serviceNumber ||
          users.find((u) => u.id === confirm.userId)?.email ||
          "",
      });
      toast.success("Password reset. Share the credentials with the user.");
    } else {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === confirm.userId ? { ...u, active: data.active } : u
        )
      );
      toast.success(
        confirm.action === "deactivate"
          ? `${confirm.name} deactivated`
          : `${confirm.name} activated`
      );
    }
  }

  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editUser) return;
    setEditBusy(true);
    setEditError("");
    const res = await fetch(`/api/admin/users/${editUser.userId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "update",
        fullName: editUser.fullName,
        email: editUser.email,
        serviceNumber: editUser.serviceNumber || null,
        houseNumber: editUser.houseNumber,
        phone: editUser.phone,
      }),
    });
    const data = await res.json();
    setEditBusy(false);
    if (!res.ok) {
      setEditError(data.error || "Update failed");
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === editUser.userId ? data.user : u)));
    setEditUser(null);
    toast.success(`${data.user.fullName} updated`);
  }

  async function submitBatchAssign() {
    if (!batchHouse.trim() || selected.size === 0) return;
    setBatchBusy(true);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userIds: [...selected], houseNumber: batchHouse.trim() }),
    });
    const data = await res.json();
    setBatchBusy(false);
    if (!res.ok) {
      toast.error(data.error || "Batch update failed");
      return;
    }
    setUsers((prev) => {
      const map = new Map((data.updated as UserRow[]).map((u: UserRow) => [u.id, u]));
      return prev.map((u) => map.get(u.id) ?? u);
    });
    setSelected(new Set());
    setBatchHouse("");
    setBatchOpen(false);
    toast.success(`House address updated for ${data.updated.length} account${data.updated.length !== 1 ? "s" : ""}`);
  }

  const TABS = [
    { id: "list", label: `All Accounts (${users.length})`, icon: <Users size={14} /> },
    { id: "create", label: "Create Account", icon: <UserPlus size={14} /> },
    { id: "bulk", label: "Bulk Import", icon: <Upload size={14} /> },
  ] as const;

  return (
    <div className="max-w-5xl flex flex-col gap-5">
      <ConfirmDialog
        open={!!confirm}
        title={
          confirm?.action === "reset-password"
            ? "Reset Password?"
            : confirm?.action === "deactivate"
            ? "Deactivate Account?"
            : "Activate Account?"
        }
        description={
          confirm?.action === "reset-password"
            ? `Generate a new temporary password for ${confirm?.name}. They will be required to change it on next login.`
            : confirm?.action === "deactivate"
            ? `${confirm?.name} will no longer be able to sign in.`
            : `Restore access for ${confirm?.name}.`
        }
        confirmLabel={
          confirm?.action === "reset-password"
            ? "Reset"
            : confirm?.action === "deactivate"
            ? "Deactivate"
            : "Activate"
        }
        destructive={confirm?.action === "deactivate"}
        loading={actionBusy}
        onConfirm={confirmAction}
        onCancel={() => setConfirm(null)}
      />

      {/* Edit profile modal */}
      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.5)" }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg m-0">Edit Account</h2>
              <button onClick={() => setEditUser(null)} className="p-1 rounded-lg hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={submitEdit} className="flex flex-col gap-3">
              <div>
                <Label>Full name *</Label>
                <Input value={editUser.fullName} onChange={(e) => setEdit("fullName", e.target.value)} required />
              </div>
              <div>
                <Label>Email address{editUser.userType === "PERSONNEL" ? " (optional)" : " *"}</Label>
                <Input
                  type="email"
                  value={editUser.email}
                  onChange={(e) => setEdit("email", e.target.value)}
                  required={editUser.userType !== "PERSONNEL"}
                  placeholder={editUser.userType === "PERSONNEL" ? "Leave blank — login via service number" : ""}
                />
              </div>
              {editUser.userType === "PERSONNEL" && (
                <div>
                  <Label>Service Number</Label>
                  <Input
                    value={editUser.serviceNumber}
                    onChange={(e) => setEdit("serviceNumber", e.target.value)}
                    placeholder="NAF/12345"
                  />
                </div>
              )}
              {editUser.role === "RESIDENT" && (
                <>
                  <div>
                    <Label>House / flat number</Label>
                    <Input
                      value={editUser.houseNumber}
                      onChange={(e) => setEdit("houseNumber", e.target.value)}
                      placeholder="Block B, Flat 12"
                    />
                  </div>
                  <div>
                    <Label>Phone</Label>
                    <Input
                      value={editUser.phone}
                      onChange={(e) => setEdit("phone", e.target.value)}
                      placeholder="08030000001"
                    />
                  </div>
                </>
              )}
              {editError && (
                <div className="rounded-lg px-3 py-2 text-sm" style={{ background: "oklch(0.577 0.245 27.325 / 0.08)", color: "var(--danger)", border: "1px solid oklch(0.577 0.245 27.325 / 0.2)" }}>
                  {editError}
                </div>
              )}
              <div className="flex gap-2 justify-end pt-1">
                <Button type="button" variant="outline" onClick={() => setEditUser(null)}>Cancel</Button>
                <Button type="submit" variant="navy" disabled={editBusy}>
                  <Pencil size={14} /> {editBusy ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batch house reassign dialog */}
      {batchOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.5)" }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg m-0">Reassign House Address</h2>
              <button onClick={() => setBatchOpen(false)} className="p-1 rounded-lg hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <p className="text-sm m-0" style={{ color: "var(--muted-foreground)" }}>
              Set the same house address for <strong>{selected.size}</strong> selected resident{selected.size !== 1 ? "s" : ""}.
            </p>
            <div>
              <Label>New house / flat address *</Label>
              <Input
                value={batchHouse}
                onChange={(e) => setBatchHouse(e.target.value)}
                placeholder="e.g. Block C, Flat 05"
                autoFocus
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setBatchOpen(false)}>Cancel</Button>
              <Button variant="navy" disabled={batchBusy || !batchHouse.trim()} onClick={submitBatchAssign}>
                <Home size={14} /> {batchBusy ? "Updating…" : "Reassign"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Credentials banner */}
      {created && (
        <div className="rounded-2xl p-4 flex items-start gap-3" style={{ background: "oklch(0.52 0.15 145 / 0.1)", border: "1px solid oklch(0.52 0.15 145 / 0.25)" }}>
          <KeyRound size={18} className="shrink-0 mt-0.5" style={{ color: "oklch(0.35 0.12 145)" }} />
          <div className="flex-1">
            <div className="font-semibold text-sm mb-2" style={{ color: "oklch(0.35 0.12 145)" }}>
              Credentials — share with user (shown once only)
            </div>
            <div className="font-mono text-sm space-y-0.5">
              <div>Name: <strong>{created.name}</strong></div>
              <div>Login: <strong>{created.login}</strong></div>
              <div>Temp password: <strong>{created.tempPassword}</strong></div>
            </div>
            <div className="text-xs mt-2" style={{ color: "oklch(0.45 0.1 145)" }}>
              User will be prompted to change this on first login.
            </div>
          </div>
          <button onClick={() => setCreated(null)} className="shrink-0 p-1 rounded" style={{ color: "oklch(0.35 0.12 145)" }}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Tab bar */}
      <div className="flex gap-2 flex-wrap">
        {TABS.map((t) => (
          <Button key={t.id} variant={tab === t.id ? "navy" : "outline"} size="sm" onClick={() => { setTab(t.id); setError(""); }}>
            {t.icon}
            {t.label}
          </Button>
        ))}
      </div>

      {/* CREATE TAB */}
      {tab === "create" && (
        <Card>
          <CardHeader><CardTitle>Create Account</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={submitCreate} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Full name *</Label>
                  <Input value={form.fullName} onChange={(e) => set("fullName", e.target.value)} required />
                </div>
                <div>
                  <Label>{form.userType === "PERSONNEL" ? "Email address (optional)" : "Email address *"}</Label>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                    required={form.userType !== "PERSONNEL"}
                    placeholder={form.userType === "PERSONNEL" ? "Leave blank — login via service number" : ""}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Role *</Label>
                  <Select value={form.role} onChange={(e) => set("role", e.target.value)}>
                    <option value="RESIDENT">Resident</option>
                    <option value="GUARD">Guard</option>
                    <option value="ADMIN">Admin</option>
                  </Select>
                </div>
                <div>
                  <Label>User type *</Label>
                  <Select value={form.userType} onChange={(e) => set("userType", e.target.value)}>
                    <option value="PERSONNEL">Personnel (has Service Number)</option>
                    <option value="CIVILIAN">Civilian (no Service Number)</option>
                  </Select>
                </div>
              </div>
              {form.userType === "PERSONNEL" && (
                <div>
                  <Label>Service Number *</Label>
                  <Input value={form.serviceNumber} onChange={(e) => set("serviceNumber", e.target.value)} placeholder="NAF/12345" />
                </div>
              )}
              {form.role === "RESIDENT" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>House / flat number *</Label>
                      <Input value={form.houseNumber} onChange={(e) => set("houseNumber", e.target.value)} placeholder="Block B, Flat 12" />
                    </div>
                    <div>
                      <Label>Phone</Label>
                      <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="08030000001" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Marital Status</Label>
                      <Select value={form.maritalStatus} onChange={(e) => set("maritalStatus", e.target.value)}>
                        <option value="">— Select —</option>
                        <option value="SINGLE">Single</option>
                        <option value="MARRIED">Married</option>
                        <option value="DIVORCED">Divorced</option>
                        <option value="WIDOWED">Widowed</option>
                      </Select>
                    </div>
                    <div>
                      <Label>No. of Dependants</Label>
                      <Input type="number" min="0" max="99" value={form.numDependants} onChange={(e) => set("numDependants", e.target.value)} placeholder="0" />
                    </div>
                  </div>
                </>
              )}
              {form.role === "GUARD" && gates.length > 0 && (
                <div>
                  <Label>Assigned gate</Label>
                  <Select value={form.assignedGateId} onChange={(e) => set("assignedGateId", e.target.value)}>
                    <option value="">Unassigned</option>
                    {gates.map((g) => (<option key={g.id} value={g.id}>{g.name}</option>))}
                  </Select>
                </div>
              )}
              {error && (
                <div className="rounded-lg px-3 py-2.5 text-sm" style={{ background: "oklch(0.577 0.245 27.325 / 0.08)", color: "var(--danger)", border: "1px solid oklch(0.577 0.245 27.325 / 0.2)" }}>
                  {error}
                </div>
              )}
              <div>
                <Button type="submit" variant="navy" disabled={busy}>
                  <UserPlus size={15} /> {busy ? "Creating…" : "Create account"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* BULK TAB */}
      {tab === "bulk" && (
        <Card>
          <CardHeader><CardTitle>Bulk Import Residents</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <p className="text-sm m-0" style={{ color: "var(--muted-foreground)" }}>
                Upload a CSV or Excel file. Required columns: <strong>fullName, houseNumber</strong>.<br />
                <strong>email</strong>: optional for PERSONNEL (they log in with service number), required for CIVILIAN.<br />
                Optional: <strong>phone, userType</strong> (PERSONNEL or CIVILIAN, default: PERSONNEL),{" "}
                <strong>serviceNumber</strong> (required for PERSONNEL),{" "}
                <strong>maritalStatus</strong> (SINGLE/MARRIED/DIVORCED/WIDOWED), <strong>numDependants</strong>.
              </p>
              <div>
                <Button type="button" variant="outline" size="sm" onClick={downloadTemplate}>
                  ⬇ Download CSV Template
                </Button>
              </div>
            </div>
            <form onSubmit={submitBulk} className="flex flex-col gap-4">
              <div>
                <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)} />
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleFileDrop}
                  onClick={() => fileRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-150 py-10 px-6 text-center select-none"
                  style={{ borderColor: dragOver ? "var(--sidebar)" : "var(--border)", background: dragOver ? "oklch(0.24 0.08 255 / 0.06)" : "var(--muted)" }}
                >
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-1" style={{ background: dragOver ? "oklch(0.24 0.08 255 / 0.12)" : "oklch(0 0 0 / 0.06)" }}>
                    <Upload size={22} style={{ color: dragOver ? "var(--sidebar)" : "var(--muted-foreground)" }} />
                  </div>
                  {selectedFile ? (
                    <>
                      <p className="text-sm font-semibold m-0" style={{ color: "var(--sidebar)" }}>{selectedFile.name}</p>
                      <p className="text-xs m-0" style={{ color: "var(--muted-foreground)" }}>Click to change file</p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-semibold m-0" style={{ color: "var(--foreground)" }}>Drag &amp; drop your file here</p>
                      <p className="text-xs m-0" style={{ color: "var(--muted-foreground)" }}>or click to browse: CSV or Excel (.xlsx)</p>
                    </>
                  )}
                </div>
              </div>
              {error && (
                <div className="rounded-lg px-3 py-2.5 text-sm" style={{ background: "oklch(0.577 0.245 27.325 / 0.08)", color: "var(--danger)", border: "1px solid oklch(0.577 0.245 27.325 / 0.2)" }}>
                  {error}
                </div>
              )}
              <div>
                <Button type="submit" variant="navy" disabled={busy}>
                  <Upload size={15} /> {busy ? "Importing…" : "Import"}
                </Button>
              </div>
            </form>

            {bulkResult && (
              <div className="flex flex-col gap-3">
                <div className="rounded-lg px-4 py-3 text-sm" style={{ background: "oklch(0.52 0.15 145 / 0.1)", color: "oklch(0.35 0.12 145)", border: "1px solid oklch(0.52 0.15 145 / 0.25)" }}>
                  <strong>{bulkResult.created} account{bulkResult.created !== 1 ? "s" : ""} created</strong>
                  {bulkResult.failed.length > 0 && (
                    <span style={{ color: "var(--muted-foreground)" }}> · {bulkResult.failed.length} row{bulkResult.failed.length !== 1 ? "s" : ""} skipped</span>
                  )}
                </div>
                {bulkResult.credentials.length > 0 && (
                  <details>
                    <summary className="cursor-pointer text-sm font-semibold mb-2">View temporary passwords ({bulkResult.credentials.length})</summary>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr style={{ borderBottom: "1px solid var(--border)" }}>
                            {["Name", "Login", "Temp Password"].map((h) => (
                              <th key={h} className="h-9 px-3 text-left font-medium" style={{ color: "var(--muted-foreground)" }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {bulkResult.credentials.map((c, i) => (
                            <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                              <td className="px-3 py-2">{c.name}</td>
                              <td className="px-3 py-2 font-mono text-xs">{c.login}</td>
                              <td className="px-3 py-2 font-mono text-xs font-bold">{c.tempPassword}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                )}
                {bulkResult.failed.length > 0 && (
                  <details>
                    <summary className="cursor-pointer text-sm font-semibold mb-2" style={{ color: "var(--danger)" }}>Errors ({bulkResult.failed.length})</summary>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr style={{ borderBottom: "1px solid var(--border)" }}>
                            {["Row", "Name", "Error"].map((h) => (
                              <th key={h} className="h-9 px-3 text-left font-medium" style={{ color: "var(--muted-foreground)" }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {bulkResult.failed.map((f, i) => (
                            <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                              <td className="px-3 py-2">{f.row}</td>
                              <td className="px-3 py-2">{f.name}</td>
                              <td className="px-3 py-2 text-xs" style={{ color: "var(--danger)" }}>{f.error}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* LIST TAB */}
      {tab === "list" && (
        <>
          {/* Filters */}
          <Card>
            <div className="p-4 flex flex-col gap-3">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "var(--muted-foreground)" }} />
                <Input className="pl-9" value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search name, email, service no., house…" />
              </div>
              <div className="flex gap-2 flex-wrap">
                {(["", "ADMIN", "GUARD", "RESIDENT"] as const).map((r) => (
                  <button key={r} onClick={() => setUserRole(r)} className="px-3 py-1 rounded-lg text-xs font-semibold transition-colors"
                    style={userRole === r ? { background: "var(--sidebar)", color: "white" } : { background: "var(--muted)", color: "var(--muted-foreground)" }}>
                    {r || "All roles"}
                  </button>
                ))}
                <div className="w-px" style={{ background: "var(--border)" }} />
                {(["", "PERSONNEL", "CIVILIAN"] as const).map((t) => (
                  <button key={t} onClick={() => setUserType(t)} className="px-3 py-1 rounded-lg text-xs font-semibold transition-colors"
                    style={userType === t ? { background: "var(--sidebar)", color: "white" } : { background: "var(--muted)", color: "var(--muted-foreground)" }}>
                    {t || "All types"}
                  </button>
                ))}
                <div className="w-px" style={{ background: "var(--border)" }} />
                {(["", "ACTIVE", "PENDING", "INACTIVE"] as const).map((s) => (
                  <button key={s} onClick={() => setUserStatus(s)} className="px-3 py-1 rounded-lg text-xs font-semibold transition-colors"
                    style={userStatus === s ? { background: "var(--sidebar)", color: "white" } : { background: "var(--muted)", color: "var(--muted-foreground)" }}>
                    {s === "" ? "All statuses" : s === "PENDING" ? "Pending login" : s.charAt(0) + s.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* Batch action bar */}
          {selected.size > 0 && (
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: "oklch(0.24 0.08 255 / 0.08)", border: "1px solid oklch(0.24 0.08 255 / 0.2)" }}>
              <CheckSquare size={16} style={{ color: "var(--sidebar)" }} />
              <span className="text-sm font-semibold flex-1" style={{ color: "var(--sidebar)" }}>
                {selected.size} resident{selected.size !== 1 ? "s" : ""} selected
              </span>
              <Button size="sm" variant="navy" onClick={() => setBatchOpen(true)}>
                <Home size={14} /> Reassign house address
              </Button>
              <Button size="sm" variant="outline" onClick={() => setSelected(new Set())}>
                <X size={14} /> Clear
              </Button>
            </div>
          )}

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>
                  {visibleUsers.length === users.length
                    ? `All Accounts (${users.length})`
                    : `${visibleUsers.length} of ${users.length} accounts`}
                </CardTitle>
                {selected.size === 0 && selectableIds.size > 0 && (
                  <span className="text-xs" style={{ color: "var(--muted-foreground)" }}>
                    Check boxes to batch-reassign house address
                  </span>
                )}
              </div>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="afit-gradient-soft">
                    <th className="w-10 px-3" style={{ borderBottom: "1px solid var(--border)" }}>
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAll}
                        className="rounded"
                        title="Select all residents"
                      />
                    </th>
                    {["Name", "Login", "Role", "House / Gate", "Status", ""].map((h) => (
                      <th key={h} className="h-10 px-4 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
                        style={{ color: "var(--afit-navy)", borderBottom: "1px solid var(--border)" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-sm" style={{ color: "var(--muted-foreground)" }}>
                        No accounts match your filters.
                      </td>
                    </tr>
                  )}
                  {visibleUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-muted/40 transition-colors" style={{ borderBottom: "1px solid var(--border)" }}>
                      <td className="px-3 py-3">
                        {u.role === "RESIDENT" ? (
                          <input
                            type="checkbox"
                            checked={selected.has(u.id)}
                            onChange={() => toggleSelect(u.id)}
                            className="rounded"
                          />
                        ) : null}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-semibold">{u.fullName}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {u.serviceNumber && (
                          <div className="font-mono text-xs font-bold">{u.serviceNumber}</div>
                        )}
                        <div className="text-xs" style={{ color: "var(--muted-foreground)" }}>
                          {u.email ?? <span style={{ fontStyle: "italic" }}>no email</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge status={u.role} />
                      </td>
                      <td className="px-4 py-3 text-sm" style={{ color: "var(--muted-foreground)" }}>
                        {u.resident?.houseNumber || u.guard?.assignedGate?.name || ""}
                        {u.resident?.linkedByResident && (
                          <div className="text-xs mt-0.5" style={{ color: "oklch(0.46 0.14 73)" }}>
                            Household · {u.resident.linkedByResident.user.fullName}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {!u.active ? (
                          <Badge status="INACTIVE" label="Inactive" />
                        ) : u.mustChangePassword ? (
                          <Badge status="EXPECTED" label="Pending login" />
                        ) : (
                          <Badge status="ACTIVE" label="Active" />
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="xs"><MoreHorizontal size={14} /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onSelect={() => setTimeout(() => setEditUser({
                                userId: u.id,
                                fullName: u.fullName,
                                email: u.email ?? "",
                                serviceNumber: u.serviceNumber ?? "",
                                houseNumber: u.resident?.houseNumber ?? "",
                                phone: u.resident?.phone ?? "",
                                role: u.role,
                                userType: u.userType,
                              }), 0)}
                            >
                              <Pencil size={13} /> Edit profile
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onSelect={() => setTimeout(() => setConfirm({
                                userId: u.id,
                                action: u.active ? "deactivate" : "activate",
                                name: u.fullName,
                              }), 0)}
                            >
                              <UserCog size={13} />
                              {u.active ? "Deactivate" : "Activate"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onSelect={() => setTimeout(() => setConfirm({
                                userId: u.id,
                                action: "reset-password",
                                name: u.fullName,
                              }), 0)}
                            >
                              <RotateCcw size={13} /> Reset password
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
