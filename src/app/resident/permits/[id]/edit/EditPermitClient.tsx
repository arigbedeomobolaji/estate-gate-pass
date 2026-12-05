"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { calcPermitCategory } from "@/lib/permit-utils";
import type { PermitRule } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Calendar, Car, AlertTriangle, X, Loader2 } from "lucide-react";

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{
              background: "oklch(0.38 0.28 265 / 0.1)",
              color: "var(--afit-navy)",
            }}
          >
            {icon}
          </div>
          <CardTitle>{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

type Permit = {
  id: string;
  purpose: string;
  visitDate: string;
  visitEndDate?: string;
  startTime: string;
  endTime: string;
  vehicleRegistration?: string;
  vehicleType?: string;
  visitor: { fullName: string; phone: string };
};

export default function EditPermitClient({ permit }: { permit: Permit }) {
  const r = useRouter();
  const today = new Date().toISOString().slice(0, 10);
  const initEndDate =
    permit.visitEndDate?.slice(0, 10) ?? permit.visitDate.slice(0, 10);

  const [f, setF] = useState({
    purpose: permit.purpose,
    visitDate: permit.visitDate.slice(0, 10),
    multiDay: !!permit.visitEndDate,
    visitEndDate: initEndDate,
    startTime: permit.startTime,
    endTime: permit.endTime,
    vehicleRegistration: permit.vehicleRegistration ?? "",
    vehicleType: permit.vehicleType ?? "",
  });
  const [rule, setRule] = useState<PermitRule | null>(null);
  const [chargeInfo, setChargeInfo] = useState<{
    days: number;
    category: string;
    chargeAmount: number;
  } | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k: string, v: string | boolean) =>
    setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    fetch("/api/permits/rule")
      .then((r) => r.json())
      .then((d) => setRule(d.rule));
  }, []);

  useEffect(() => {
    if (!rule) return;
    const endDate = f.multiDay ? f.visitEndDate : null;
    if (endDate && endDate < f.visitDate) return;
    const info = calcPermitCategory(
      f.visitDate,
      endDate,
      rule.maxFreeDays,
      rule.chargePerDay
    );
    setChargeInfo(info);
    if (info.category === "STANDARD") setAcknowledged(false);
  }, [f.visitDate, f.visitEndDate, f.multiDay, rule]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (chargeInfo?.category === "EXTENDED" && !acknowledged) {
      setError("Please acknowledge the charge before saving.");
      return;
    }
    setBusy(true);
    setError("");

    const res = await fetch(`/api/permits/${permit.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        purpose: f.purpose,
        visitDate: f.visitDate,
        visitEndDate: f.multiDay ? f.visitEndDate : null,
        startTime: f.startTime,
        endTime: f.endTime,
        vehicleRegistration: f.vehicleRegistration || null,
        vehicleType: f.vehicleType || null,
      }),
    });
    const d = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(d.error || "Unable to save changes");
      return;
    }
    toast.success("Permit updated");
    r.push(`/resident/permits/${permit.id}`);
  }

  const isExtended = chargeInfo?.category === "EXTENDED";

  return (
    <form onSubmit={submit} className="max-w-2xl flex flex-col gap-5">
      {/* Read-only visitor info */}
      <div
        className="rounded-xl px-5 py-4 text-sm flex items-center gap-3"
        style={{
          background: "oklch(0.93 0.012 258)",
          border: "1px solid var(--border)",
        }}
      >
        <div style={{ color: "var(--muted-foreground)" }}>Visitor:</div>
        <div className="font-semibold">{permit.visitor.fullName}</div>
        <div style={{ color: "var(--muted-foreground)" }}>·</div>
        <div style={{ color: "var(--muted-foreground)" }}>
          {permit.visitor.phone}
        </div>
        <div
          className="ml-auto text-xs"
          style={{ color: "var(--muted-foreground)" }}
        >
          To change visitor, cancel and create a new permit.
        </div>
      </div>

      {/* Visit details */}
      <Section icon={<Calendar size={15} />} title="Visit Details">
        <div className="flex flex-col gap-4">
          <div>
            <Label>Purpose of visit *</Label>
            <Input
              value={f.purpose}
              onChange={(e) => set("purpose", e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Visit date *</Label>
              <Input
                type="date"
                value={f.visitDate}
                min={today}
                onChange={(e) => {
                  set("visitDate", e.target.value);
                  if (f.visitEndDate < e.target.value)
                    set("visitEndDate", e.target.value);
                }}
                required
              />
            </div>
            <div className="flex items-end pb-0.5">
              <label className="flex items-center gap-2 cursor-pointer text-sm font-medium">
                <input
                  type="checkbox"
                  checked={f.multiDay}
                  onChange={(e) => set("multiDay", e.target.checked)}
                  className="w-4 h-4 rounded accent-afit-navy"
                />
                <span>Multi-day / extend permit</span>
              </label>
            </div>
          </div>

          {f.multiDay && (
            <div>
              <Label>End date *</Label>
              <Input
                type="date"
                value={f.visitEndDate}
                min={f.visitDate}
                onChange={(e) => set("visitEndDate", e.target.value)}
                required={f.multiDay}
              />
              {rule && chargeInfo && (
                <p
                  className="text-xs mt-1.5"
                  style={{ color: "var(--muted-foreground)" }}
                >
                  Duration:{" "}
                  <strong>
                    {chargeInfo.days} day{chargeInfo.days !== 1 ? "s" : ""}
                  </strong>
                  {chargeInfo.days <= rule.maxFreeDays
                    ? `  within the ${rule.maxFreeDays}-day free allowance`
                    : `  exceeds ${rule.maxFreeDays}-day free limit`}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Expected arrival *</Label>
              <Input
                type="time"
                value={f.startTime}
                onChange={(e) => set("startTime", e.target.value)}
                required
              />
            </div>
            <div>
              <Label>Expected departure *</Label>
              <Input
                type="time"
                value={f.endTime}
                onChange={(e) => set("endTime", e.target.value)}
                required
              />
            </div>
          </div>
        </div>
      </Section>

      {/* Vehicle */}
      <Section icon={<Car size={15} />} title="Vehicle (Optional)">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Registration</Label>
            <Input
              value={f.vehicleRegistration}
              onChange={(e) => set("vehicleRegistration", e.target.value)}
              placeholder="e.g. LAG-123-XY"
            />
          </div>
          <div>
            <Label>Vehicle type</Label>
            <Select
              value={f.vehicleType}
              onChange={(e) => set("vehicleType", e.target.value)}
            >
              <option value="">Not specified</option>
              <option>Car</option>
              <option>SUV</option>
              <option>Motorcycle</option>
              <option>Bus</option>
              <option>Other</option>
            </Select>
          </div>
        </div>
      </Section>

      {isExtended && chargeInfo && rule && (
        <div
          className="rounded-2xl p-5"
          style={{
            background: "oklch(0.69 0.155 73 / 0.08)",
            border: "1px solid oklch(0.69 0.155 73 / 0.3)",
          }}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={18}
              className="shrink-0 mt-0.5"
              style={{ color: "oklch(0.52 0.14 73)" }}
            />
            <div>
              <div
                className="font-bold mb-1"
                style={{ color: "oklch(0.4 0.12 73)" }}
              >
                Extended Permit Charge Applies
              </div>
              <p
                className="text-sm mb-3"
                style={{ color: "oklch(0.45 0.1 73)" }}
              >
                {chargeInfo.days} days total{" "}
                {chargeInfo.days - rule.maxFreeDays} day
                {chargeInfo.days - rule.maxFreeDays !== 1 ? "s" : ""} over the
                free allowance. Charge:{" "}
                <strong>
                  {rule.currency} {chargeInfo.chargeAmount.toLocaleString()}
                </strong>{" "}
                ({rule.currency} {rule.chargePerDay.toLocaleString()}/day).
              </p>
              <label
                className="flex items-start gap-2.5 cursor-pointer text-sm font-medium"
                style={{ color: "oklch(0.4 0.12 73)" }}
              >
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  className="w-4 h-4 rounded mt-0.5 shrink-0"
                />
                <span>
                  I acknowledge the charge of {rule.currency}{" "}
                  {chargeInfo.chargeAmount.toLocaleString()}
                </span>
              </label>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          className="rounded-lg px-3 py-2.5 text-sm flex items-center gap-2"
          style={{
            background: "oklch(0.577 0.245 27.325 / 0.08)",
            color: "var(--danger)",
            border: "1px solid oklch(0.577 0.245 27.325 / 0.2)",
          }}
        >
          <X size={14} className="shrink-0" />
          {error}
        </div>
      )}

      <div className="flex gap-3">
        <Button
          type="submit"
          variant="navy"
          disabled={busy || (isExtended && !acknowledged)}
          size="lg"
        >
          {busy ? (
            <>
              <Loader2 size={15} className="animate-spin" /> Saving…
            </>
          ) : (
            "Save changes"
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => r.push(`/resident/permits/${permit.id}`)}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
