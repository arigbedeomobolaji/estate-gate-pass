"use client";
import { useState } from "react";
import { toast } from "sonner";
import {
  UserPlus,
  KeyRound,
  X,
  UserCog,
  Home,
  Pencil,
  RefreshCw,
  Loader2,
  MoreHorizontal,
  Phone,
  Heart,
  Users,
  User,
  Mail,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";

type Profile = {
  fullName: string;
  email: string | null;
  phone: string;
  maritalStatus: string | null;
  numDependants: number | null;
};

type Member = {
  id: string;
  houseNumber: string;
  linkedByResidentId: string;
  phone: string;
  user: {
    id: string;
    fullName: string;
    email: string | null;
    active: boolean;
    mustChangePassword: boolean;
    createdAt: string;
  };
};

type FormState = {
  fullName: string;
  email: string;
  phone: string;
  relationship: string;
};

type Creds = {
  name: string;
  loginLabel: string;
  loginId: string;
  tempPassword: string;
};

const EMPTY: FormState = {
  fullName: "",
  email: "",
  phone: "",
  relationship: "SPOUSE",
};

const REL_LABEL: Record<string, string> = {
  SPOUSE: "Spouse",
  CHILD: "Child",
  SIBLING: "Sibling",
  PARENT: "Parent",
  OTHER: "Other",
};

const MARITAL_LABELS: Record<string, string> = {
  SINGLE: "Single", MARRIED: "Married", DIVORCED: "Divorced", WIDOWED: "Widowed",
};

export default function HouseholdClient({
  initialMembers,
  houseNumber,
  profile: initialProfile,
}: {
  initialMembers: Member[];
  houseNumber: string;
  profile: Profile;
}) {
  const [members, setMembers] = useState(initialMembers);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [creds, setCreds] = useState<Creds | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  // My Profile
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [profileForm, setProfileForm] = useState({ fullName: initialProfile.fullName, email: initialProfile.email ?? "", phone: initialProfile.phone, maritalStatus: initialProfile.maritalStatus ?? "", numDependants: initialProfile.numDependants?.toString() ?? "" });
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileError, setProfileError] = useState("");

  // Edit dialog
  const [editTarget, setEditTarget] = useState<Member | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    email: "",
    phone: "",
  });
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState("");

  const set = (k: keyof FormState, v: string) =>
    setForm((x) => ({ ...x, [k]: v }));

  function openEdit(m: Member) {
    setEditTarget(m);
    setEditForm({
      fullName: m.user.fullName,
      email: m.user.email ?? "",
      phone: m.phone,
    });
    setEditError("");
  }

  async function submitProfileEdit(e: React.FormEvent) {
    e.preventDefault();
    setProfileBusy(true);
    setProfileError("");
    const res = await fetch("/api/resident/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        fullName: profileForm.fullName || undefined,
        email: profileForm.email || undefined,
        phone: profileForm.phone || undefined,
        maritalStatus: profileForm.maritalStatus || null,
        numDependants: profileForm.numDependants !== "" ? parseInt(profileForm.numDependants) : null,
      }),
    });
    const data = await res.json();
    setProfileBusy(false);
    if (!res.ok) { setProfileError(data.error || "Update failed"); return; }
    setProfile({ fullName: data.user.fullName, email: data.user.email, phone: data.resident.phone, maritalStatus: data.resident.maritalStatus, numDependants: data.resident.numDependants });
    setShowProfileEdit(false);
    toast.success("Profile updated");
  }

  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/resident/household", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Failed to create account");
      return;
    }
    setCreds({
      name: data.user.fullName,
      loginLabel: data.user.email ? "Email" : "Phone",
      loginId: data.user.email ?? form.phone,
      tempPassword: data.tempPassword,
    });
    setMembers((prev) => [
      {
        id: data.user.resident?.id ?? "",
        houseNumber,
        linkedByResidentId: "",
        phone: form.phone,
        user: data.user,
      },
      ...prev,
    ]);
    setForm(EMPTY);
    setShowForm(false);
    toast.success(`Account created for ${data.user.fullName}`);
  }

  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setEditBusy(true);
    setEditError("");
    const res = await fetch(`/api/resident/household/${editTarget.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "update", ...editForm }),
    });
    const data = await res.json();
    setEditBusy(false);
    if (!res.ok) {
      setEditError(data.error || "Update failed");
      return;
    }
    setMembers((prev) =>
      prev.map((m) =>
        m.id === editTarget.id
          ? {
              ...m,
              phone: data.resident.phone,
              user: {
                ...m.user,
                fullName: data.user.fullName,
                email: data.user.email,
              },
            }
          : m
      )
    );
    toast.success("Details updated");
    setEditTarget(null);
  }

  async function resetCredentials(member: Member) {
    setActionBusy(`reset-${member.id}`);
    const res = await fetch(`/api/resident/household/${member.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "reset-credentials" }),
    });
    const data = await res.json();
    setActionBusy(null);
    if (!res.ok) {
      toast.error(data.error || "Could not reset credentials");
      return;
    }
    setCreds({
      name: member.user.fullName,
      loginLabel: data.loginLabel,
      loginId: data.loginId,
      tempPassword: data.tempPassword,
    });
    toast.success("New credentials generated");
  }

  async function toggleActive(member: Member) {
    const action = member.user.active ? "deactivate" : "activate";
    setActionBusy(member.id);
    const res = await fetch(`/api/resident/household/${member.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    setActionBusy(null);
    if (!res.ok) {
      toast.error(data.error || "Action failed");
      return;
    }
    setMembers((prev) =>
      prev.map((m) =>
        m.id === member.id
          ? { ...m, user: { ...m.user, active: data.active } }
          : m
      )
    );
    toast.success(
      action === "deactivate"
        ? `${member.user.fullName} deactivated`
        : `${member.user.fullName} reactivated`
    );
  }

  return (
    <div className="flex flex-col gap-5 max-w-2xl">
      {/* My Profile card */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center justify-between mb-3">
            <div className="font-semibold text-sm">My Profile</div>
            <Button variant="outline" size="xs" onClick={() => { setProfileForm({ fullName: profile.fullName, email: profile.email ?? "", phone: profile.phone, maritalStatus: profile.maritalStatus ?? "", numDependants: profile.numDependants?.toString() ?? "" }); setProfileError(""); setShowProfileEdit(true); }}>
              <Pencil size={12} /> Edit
            </Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { icon: <User size={13} />, label: "Full Name", value: profile.fullName || <span style={{ color: "var(--muted-foreground)", fontStyle: "italic" }}>Not set</span> },
              { icon: <Mail size={13} />, label: "Email", value: profile.email || <span style={{ color: "var(--muted-foreground)", fontStyle: "italic" }}>Not set</span> },
              { icon: <Home size={13} />, label: "House", value: houseNumber },
              { icon: <Phone size={13} />, label: "Phone", value: profile.phone || <span style={{ color: "var(--muted-foreground)", fontStyle: "italic" }}>Not set</span> },
              { icon: <Heart size={13} />, label: "Marital Status", value: profile.maritalStatus ? MARITAL_LABELS[profile.maritalStatus] : <span style={{ color: "var(--muted-foreground)", fontStyle: "italic" }}>Not set</span> },
              { icon: <Users size={13} />, label: "Dependants", value: profile.numDependants !== null ? profile.numDependants : <span style={{ color: "var(--muted-foreground)", fontStyle: "italic" }}>Not set</span> },
            ].map(({ icon, label, value }) => (
              <div key={label} className="rounded-xl px-3 py-2.5" style={{ background: "oklch(0.38 0.28 265 / 0.05)", border: "1px solid oklch(0.38 0.28 265 / 0.1)" }}>
                <div className="flex items-center gap-1.5 mb-1" style={{ color: "var(--muted-foreground)" }}>
                  {icon}
                  <span className="text-xs">{label}</span>
                </div>
                <div className="text-sm font-semibold">{value}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Profile edit dialog */}
      <Dialog open={showProfileEdit} onOpenChange={(o) => { if (!o) setShowProfileEdit(false); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit My Profile</DialogTitle>
            <DialogDescription>Update your contact and personal details.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitProfileEdit} className="flex flex-col gap-4">
            <div>
              <Label>Full name *</Label>
              <Input value={profileForm.fullName} onChange={(e) => setProfileForm(x => ({ ...x, fullName: e.target.value }))} required placeholder="Your full name" />
            </div>
            <div>
              <Label>Email <span className="font-normal text-xs" style={{ color: "var(--muted-foreground)" }}>(optional)</span></Label>
              <Input type="email" value={profileForm.email} onChange={(e) => setProfileForm(x => ({ ...x, email: e.target.value }))} placeholder="your@email.com" />
            </div>
            <div>
              <Label>Phone</Label>
              <Input value={profileForm.phone} onChange={(e) => setProfileForm(x => ({ ...x, phone: e.target.value }))} placeholder="08030000001" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Marital Status</Label>
                <Select value={profileForm.maritalStatus} onChange={(e) => setProfileForm(x => ({ ...x, maritalStatus: e.target.value }))}>
                  <option value="">— Select —</option>
                  {Object.entries(MARITAL_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </Select>
              </div>
              <div>
                <Label>No. of Dependants</Label>
                <Input type="number" min="0" max="99" value={profileForm.numDependants} onChange={(e) => setProfileForm(x => ({ ...x, numDependants: e.target.value }))} placeholder="0" />
              </div>
            </div>
            {profileError && <div className="rounded-lg px-3 py-2.5 text-sm" style={{ background: "oklch(0.577 0.245 27.325 / 0.08)", color: "var(--danger)", border: "1px solid oklch(0.577 0.245 27.325 / 0.2)" }}>{profileError}</div>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowProfileEdit(false)} disabled={profileBusy}>Cancel</Button>
              <Button type="submit" variant="navy" disabled={profileBusy}>
                {profileBusy ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Credentials banner */}
      {creds && (
        <div
          className="rounded-2xl p-4 flex items-start gap-3"
          style={{
            background: "oklch(0.52 0.15 145 / 0.1)",
            border: "1px solid oklch(0.52 0.15 145 / 0.25)",
          }}
        >
          <KeyRound
            size={18}
            className="shrink-0 mt-0.5"
            style={{ color: "oklch(0.35 0.12 145)" }}
          />
          <div className="flex-1">
            <div
              className="font-semibold text-sm mb-2"
              style={{ color: "oklch(0.35 0.12 145)" }}
            >
              Share these credentials with {creds.name} , shown once only
            </div>
            <div className="font-mono text-sm space-y-0.5">
              <div>
                {creds.loginLabel}: <strong>{creds.loginId}</strong>
              </div>
              <div>
                Temp password: <strong>{creds.tempPassword}</strong>
              </div>
            </div>
            <div
              className="text-xs mt-2"
              style={{ color: "oklch(0.45 0.1 145)" }}
            >
              They will be prompted to set a new password on first login.
            </div>
          </div>
          <button
            onClick={() => setCreds(null)}
            className="shrink-0 p-1 rounded"
          >
            <X size={16} style={{ color: "oklch(0.35 0.12 145)" }} />
          </button>
        </div>
      )}

      {/* Add member button */}
      {!showForm && (
        <div>
          <Button
            variant="navy"
            onClick={() => {
              setShowForm(true);
              setError("");
            }}
          >
            <UserPlus size={15} /> Add household member
          </Button>
        </div>
      )}

      {/* Add member form */}
      {showForm && (
        <Card>
          <CardContent className="pt-5">
            <div className="font-semibold text-sm mb-4">
              New household member account
            </div>
            <form onSubmit={submitCreate} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Full name *</Label>
                  <Input
                    value={form.fullName}
                    onChange={(e) => set("fullName", e.target.value)}
                    required
                    placeholder="Amina Ibrahim"
                  />
                </div>
                <div>
                  <Label>
                    Email{" "}
                    <span
                      className="font-normal text-xs"
                      style={{ color: "var(--muted-foreground)" }}
                    >
                      (optional)
                    </span>
                  </Label>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                    placeholder="amina@example.com"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Phone *</Label>
                  <Input
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                    required
                    placeholder="08030000001"
                  />
                </div>
                <div>
                  <Label>Relationship *</Label>
                  <Select
                    value={form.relationship}
                    onChange={(e) => set("relationship", e.target.value)}
                  >
                    {Object.entries(REL_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div
                className="rounded-lg px-3 py-2.5 text-xs flex items-center gap-2"
                style={{
                  background: "oklch(0.38 0.28 265 / 0.06)",
                  border: "1px solid oklch(0.38 0.28 265 / 0.15)",
                  color: "var(--muted-foreground)",
                }}
              >
                <Home
                  size={13}
                  style={{ color: "var(--afit-navy)", flexShrink: 0 }}
                />
                Account will be linked to{" "}
                <strong style={{ color: "var(--text-primary)" }}>
                  &nbsp;{houseNumber}&nbsp;
                </strong>{" "}
                same as yours.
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
              <div className="flex gap-2">
                <Button type="submit" variant="navy" disabled={busy}>
                  <UserPlus size={15} /> {busy ? "Creating…" : "Create account"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowForm(false);
                    setError("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Member list */}
      {members.length === 0 && !showForm ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
            style={{ background: "oklch(0.38 0.28 265 / 0.08)" }}
          >
            <UserPlus size={24} style={{ color: "var(--afit-navy)" }} />
          </div>
          <div className="font-semibold text-base mb-1">
            No household members yet
          </div>
          <p
            className="text-sm mb-5"
            style={{ color: "var(--muted-foreground)" }}
          >
            Add your spouse, children or other family members so they can
            invite their own visitors.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {members.map((m) => {
            const resetting = actionBusy === `reset-${m.id}`;
            const toggling = actionBusy === m.id;
            const anyBusy = resetting || toggling;
            const loginId = m.user.email ?? m.phone;

            return (
              <Card key={m.user.id}>
                <CardContent className="py-4">
                  <div className="flex items-start gap-4">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold text-sm text-white mt-0.5"
                      style={{ background: "var(--afit-navy)" }}
                    >
                      {m.user.fullName
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap mb-1">
                        <div>
                          <div className="font-semibold text-sm">
                            {m.user.fullName}
                          </div>
                          <div
                            className="text-xs mt-0.5"
                            style={{ color: "var(--muted-foreground)" }}
                          >
                            {loginId}
                          </div>
                        </div>
                        <span
                          className="text-xs font-semibold px-2 py-0.5 rounded-full shrink-0"
                          style={
                            m.user.active
                              ? {
                                  background: "oklch(0.52 0.15 145 / 0.1)",
                                  color: "oklch(0.32 0.12 145)",
                                  border:
                                    "1px solid oklch(0.52 0.15 145 / 0.3)",
                                }
                              : {
                                  background: "oklch(0.577 0.245 27 / 0.08)",
                                  color: "oklch(0.42 0.18 27)",
                                  border:
                                    "1px solid oklch(0.577 0.245 27 / 0.25)",
                                }
                          }
                        >
                          {m.user.active ? "Active" : "Inactive"}
                        </span>
                      </div>

                      {m.user.mustChangePassword && (
                        <div
                          className="text-xs mb-2 flex items-center gap-1"
                          style={{ color: "oklch(0.46 0.14 73)" }}
                        >
                          <KeyRound size={11} />
                          Awaiting first login
                        </div>
                      )}

                      <div className="mt-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="xs" disabled={anyBusy}>
                              {anyBusy ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <MoreHorizontal size={14} />
                              )}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onSelect={() => setTimeout(() => openEdit(m), 0)}
                            >
                              <Pencil size={13} /> Edit
                            </DropdownMenuItem>
                            {m.user.mustChangePassword && (
                              <DropdownMenuItem
                                onSelect={() => setTimeout(() => resetCredentials(m), 0)}
                              >
                                <RefreshCw size={13} /> Reset credentials
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              destructive={m.user.active}
                              onSelect={() => setTimeout(() => toggleActive(m), 0)}
                            >
                              <UserCog size={13} />
                              {m.user.active ? "Deactivate" : "Activate"}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Edit dialog */}
      <Dialog
        open={!!editTarget}
        onOpenChange={(o) => {
          if (!o) setEditTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit member</DialogTitle>
            <DialogDescription>
              Update details for {editTarget?.user.fullName}. Phone is their
              login credential if no email is set.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitEdit} className="flex flex-col gap-4">
            <div>
              <Label>Full name *</Label>
              <Input
                value={editForm.fullName}
                onChange={(e) =>
                  setEditForm((x) => ({ ...x, fullName: e.target.value }))
                }
                required
              />
            </div>
            <div>
              <Label>
                Email{" "}
                <span
                  className="font-normal text-xs"
                  style={{ color: "var(--muted-foreground)" }}
                >
                  (optional)
                </span>
              </Label>
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) =>
                  setEditForm((x) => ({ ...x, email: e.target.value }))
                }
                placeholder="amina@example.com"
              />
            </div>
            <div>
              <Label>Phone *</Label>
              <Input
                value={editForm.phone}
                onChange={(e) =>
                  setEditForm((x) => ({ ...x, phone: e.target.value }))
                }
                required
                placeholder="08030000001"
              />
            </div>
            {editError && (
              <div
                className="rounded-lg px-3 py-2.5 text-sm"
                style={{
                  background: "oklch(0.577 0.245 27.325 / 0.08)",
                  color: "var(--danger)",
                  border: "1px solid oklch(0.577 0.245 27.325 / 0.2)",
                }}
              >
                {editError}
              </div>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditTarget(null)}
                disabled={editBusy}
              >
                Cancel
              </Button>
              <Button type="submit" variant="navy" disabled={editBusy}>
                {editBusy ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Saving…
                  </>
                ) : (
                  "Save changes"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
