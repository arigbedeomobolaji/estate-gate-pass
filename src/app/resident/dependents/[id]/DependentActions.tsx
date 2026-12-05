"use client";
import { useState } from "react";
import { Share2, ImageDown, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type Props = {
  depId: string;
  passNumber: string;
  fullName: string;
  relationship: string;
  residentName: string;
  houseNumber: string;
};

async function fetchPassBlob(depId: string): Promise<Blob> {
  const res = await fetch(`/api/dependents/${depId}/image`);
  if (!res.ok) throw new Error(`Image generation failed: ${res.status}`);
  return res.blob();
}

export default function DependentActions({ depId, passNumber, fullName, relationship, residentName, houseNumber }: Props) {
  const [shareBusy, setShareBusy] = useState(false);
  const [dlBusy, setDlBusy] = useState(false);

  async function viewPass() {
    window.open(`/api/dependents/${depId}/image`, "_blank");
  }

  async function downloadPass() {
    setDlBusy(true);
    try {
      const blob = await fetchPassBlob(depId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pass-${passNumber}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Could not generate pass. Try again.");
    } finally {
      setDlBusy(false);
    }
  }

  async function sharePass() {
    setShareBusy(true);
    try {
      const blob = await fetchPassBlob(depId);
      const file = new File([blob], `pass-${passNumber}.png`, {
        type: "image/png",
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "NAF Base Dependent Pass",
          text: `${fullName} (${relationship}) is authorized to enter NAF Base · ${residentName}, House ${houseNumber}`,
        });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `pass-${passNumber}.png`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Pass saved. Share it from your files.");
      }
    } catch (e: unknown) {
      if (e instanceof Error && e.name !== "AbortError") {
        toast.error("Could not share pass. Try again.");
      }
    } finally {
      setShareBusy(false);
    }
  }

  const busy = shareBusy || dlBusy;

  return (
    <div className="flex gap-2 flex-wrap">
      <Button variant="navy" onClick={viewPass} disabled={busy}>
        <ExternalLink size={15} />
        View Pass
      </Button>

      <Button variant="outline" onClick={sharePass} disabled={busy}>
        {shareBusy ? (
          <Loader2 size={15} className="animate-spin" />
        ) : (
          <Share2 size={15} />
        )}
        {shareBusy ? "Preparing…" : "Share Pass"}
      </Button>

      <Button variant="outline" onClick={downloadPass} disabled={busy}>
        {dlBusy ? (
          <Loader2 size={15} className="animate-spin" />
        ) : (
          <ImageDown size={15} />
        )}
        {dlBusy ? "Generating…" : "Download Pass"}
      </Button>
    </div>
  );
}
