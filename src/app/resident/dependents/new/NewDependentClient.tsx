"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Upload, Loader2, X, User } from "lucide-react";

async function uploadPhoto(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: form });
  if (!res.ok) throw new Error("Upload failed");
  const { url } = await res.json();
  return url as string;
}

type SubmitStage = "idle" | "uploading" | "registering";

export default function NewDependentClient() {
  const r = useRouter();
  const photoRef = useRef<HTMLInputElement>(null);

  const [f, setF] = useState({
    fullName: "",
    phone: "",
    relationship: "SPOUSE",
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [stage, setStage] = useState<SubmitStage>("idle");
  const [error, setError] = useState("");

  const set = (k: string, v: string) => setF((x) => ({ ...x, [k]: v }));
  const busy = stage !== "idle";

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setPhotoName(file.name);
  }

  function removePhoto() {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(null);
    setPhotoPreview("");
    setPhotoName("");
    if (photoRef.current) photoRef.current.value = "";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    let photoUrl: string | undefined;
    if (photoFile) {
      setStage("uploading");
      try {
        photoUrl = await uploadPhoto(photoFile);
        if (photoPreview) URL.revokeObjectURL(photoPreview);
      } catch {
        toast.error("Could not upload photo. Please try again.");
        setStage("idle");
        return;
      }
    }

    setStage("registering");
    const res = await fetch("/api/dependents", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...f, photoUrl }),
    });
    const d = await res.json();
    setStage("idle");
    if (!res.ok) {
      setError(d.error || "Failed to register");
      return;
    }
    toast.success("Registered. Awaiting admin approval.");
    r.push("/resident/dependents");
  }

  const submitLabel =
    stage === "uploading"
      ? "Uploading photo…"
      : stage === "registering"
      ? "Registering…"
      : "Submit registration";

  return (
    <form onSubmit={submit} className="max-w-lg flex flex-col gap-5">
      <div
        className="bg-white rounded-2xl p-5 flex flex-col gap-4"
        style={{ border: "1px solid var(--border)" }}
      >
        <div>
          <Label>Full Name *</Label>
          <Input
            value={f.fullName}
            onChange={(e) => set("fullName", e.target.value)}
            required
            placeholder="Full name as on ID"
          />
        </div>
        <div>
          <Label>Phone *</Label>
          <Input
            value={f.phone}
            onChange={(e) => set("phone", e.target.value)}
            required
            placeholder="+234…"
          />
        </div>
        <div>
          <Label>Relationship *</Label>
          <Select
            value={f.relationship}
            onChange={(e) => set("relationship", e.target.value)}
          >
            <option value="SPOUSE">Spouse</option>
            <option value="CHILD">Child</option>
            <option value="SIBLING">Sibling</option>
            <option value="PARENT">Parent</option>
            <option value="DOMESTIC_STAFF">Domestic staff</option>
            <option value="OTHER">Other</option>
          </Select>
        </div>

        <div>
          <Label className="flex items-center gap-1.5">
            <User size={13} /> Photograph
            <span
              className="font-normal text-xs"
              style={{ color: "var(--muted-foreground)" }}
            >
              (recommended)
            </span>
          </Label>
          <div className="flex items-center gap-4 mt-1">
            {photoPreview ? (
              <>
                <img
                  src={photoPreview}
                  alt="Dependent preview"
                  className="w-14 h-14 rounded-xl object-cover shrink-0"
                  style={{ border: "2px solid var(--border)" }}
                />
                <div>
                  <div className="text-sm font-semibold truncate max-w-[180px]">
                    {photoName}
                  </div>
                  <div className="flex gap-3 mt-1">
                    <button
                      type="button"
                      className="text-xs font-semibold"
                      style={{ color: "var(--afit-navy)" }}
                      onClick={() => photoRef.current?.click()}
                      disabled={busy}
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      className="text-xs font-semibold"
                      style={{ color: "var(--danger)" }}
                      onClick={removePhoto}
                      disabled={busy}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => photoRef.current?.click()}
                disabled={busy}
              >
                <Upload size={14} /> Upload photo
              </Button>
            )}
            <input
              ref={photoRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhoto}
            />
          </div>
        </div>
      </div>

      <div
        className="rounded-xl px-4 py-3 text-sm"
        style={{
          background: "oklch(0.69 0.155 73 / 0.06)",
          border: "1px solid oklch(0.69 0.155 73 / 0.2)",
          color: "oklch(0.46 0.14 73)",
        }}
      >
        Your registration will be reviewed by the administrator who will set the
        pass validity dates.
      </div>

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
        <Button type="submit" variant="navy" disabled={busy} size="lg">
          {busy && <Loader2 size={15} className="animate-spin" />}
          {submitLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => r.push("/resident/dependents")}
          disabled={busy}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
