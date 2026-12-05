"use client";
import { useState } from "react";
import { toast } from "sonner";
import { UserPlus, KeyRound, X, UserCog, Home } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

type Member = {
  id: string;
  houseNumber: string;
  linkedByResidentId: string;
  phone?: string;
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

export default function HouseholdClient({
  initialMembers,
  houseNumber,
}: {
  initialMembers: Member[];
  houseNumber: string;
}) {
  const [members, setMembers] = useState(initialMembers);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [creds, setCreds] = useState<{
    name: string;
    loginLabel: string;
    loginId: string;
    tempPassword: string;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const set = (k: keyof FormState, v: string) =>
    setForm((x) => ({ ...x, [k]: v }));

  async function submit(e: React.FormEvent) {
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
      loginLabel: data.user.email ? 'Email' : 'Phone',
      loginId: data.user.email ?? form.phone,
      tempPassword: data.tempPassword,
    });
    setMembers((prev) => [
      {
        id: data.user.resident?.id ?? "",
        houseNumber,
        linkedByResidentId: "",
        user: data.user,
      },
      ...prev,
    ]);
    setForm(EMPTY);
    setShowForm(false);
    toast.success(`Account created for ${data.user.fullName}`);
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
              Account created share these credentials with {creds.name} (shown
              once only)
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
            <form onSubmit={submit} className="flex flex-col gap-4">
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
            Add your spouse, children, or other family members so they can
            invite their own visitors.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {members.map((m) => (
            <Card key={m.user.id}>
              <CardContent className="py-4">
                <div className="flex items-center gap-4">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-bold text-sm text-white"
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
                    <div className="font-semibold text-sm">
                      {m.user.fullName}
                    </div>
                    <div
                      className="text-xs mt-0.5"
                      style={{ color: "var(--muted-foreground)" }}
                    >
                      {m.user.email ?? m.phone ?? ""}
                    </div>
                    {m.user.mustChangePassword && (
                      <div
                        className="text-xs mt-0.5"
                        style={{ color: "oklch(0.46 0.14 73)" }}
                      >
                        Awaiting first login
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="text-xs font-semibold px-2 py-0.5 rounded-full"
                      style={
                        m.user.active
                          ? {
                              background: "oklch(0.52 0.15 145 / 0.1)",
                              color: "oklch(0.32 0.12 145)",
                              border: "1px solid oklch(0.52 0.15 145 / 0.3)",
                            }
                          : {
                              background: "oklch(0.577 0.245 27 / 0.08)",
                              color: "oklch(0.42 0.18 27)",
                              border: "1px solid oklch(0.577 0.245 27 / 0.25)",
                            }
                      }
                    >
                      {m.user.active ? "Active" : "Inactive"}
                    </span>
                    <Button
                      variant={m.user.active ? "destructive" : "success"}
                      size="xs"
                      disabled={actionBusy === m.id}
                      onClick={() => toggleActive(m)}
                    >
                      <UserCog size={12} />
                      {actionBusy === m.id
                        ? "…"
                        : m.user.active
                        ? "Deactivate"
                        : "Activate"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
