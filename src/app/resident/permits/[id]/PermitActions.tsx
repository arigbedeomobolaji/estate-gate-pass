"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Share2,
  ImageDown,
  FileDown,
  Loader2,
  XCircle,
  Pencil,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "sonner";

type Props = {
  permitId: string;
  permitNumber: string;
  visitorName: string;
  visitorPhone: string;
  residentName: string;
  houseNumber: string;
  purpose: string;
  dateRange: string;
  timeWindow: string;
  status: string;
  visitStatus?: string | null;
};

async function fetchPermitImageBlob(permitId: string): Promise<Blob> {
  const res = await fetch(`/api/permits/${permitId}/image`);
  if (!res.ok) throw new Error(`Image generation failed: ${res.status}`);
  return res.blob();
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function PermitActions(props: Props) {
  const router = useRouter();
  const [shareBusy, setShareBusy] = useState(false);
  const [imgBusy, setImgBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);

  async function share() {
    setShareBusy(true);
    try {
      const blob = await fetchPermitImageBlob(props.permitId);
      const file = new File([blob], `permit-${props.permitNumber}.png`, {
        type: "image/png",
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "NAF Base Access Permit",
          text: `Visitor permit for ${props.visitorName} · ${props.purpose} · ${props.dateRange}`,
        });
      } else {
        // Browser doesn't support file sharing  download the image instead
        triggerBlobDownload(blob, `permit-${props.permitNumber}.png`);
        toast.success("Image saved. Share it from your files.");
      }
    } catch (e: unknown) {
      if (e instanceof Error && e.name !== "AbortError") {
        toast.error("Could not share permit. Try again.");
      }
    } finally {
      setShareBusy(false);
    }
  }

  async function downloadImage() {
    setImgBusy(true);
    try {
      const blob = await fetchPermitImageBlob(props.permitId);
      triggerBlobDownload(blob, `permit-${props.permitNumber}.png`);
    } catch (e) {
      console.error(e);
      toast.error("Could not generate image. Try again.");
    } finally {
      setImgBusy(false);
    }
  }

  async function cancelPermit() {
    setCancelBusy(true);
    try {
      const res = await fetch("/api/permits/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permitId: props.permitId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Could not cancel permit.");
        return;
      }
      toast.success("Permit cancelled.");
      setConfirmOpen(false);
      router.refresh();
    } catch {
      toast.error("Network error. Try again.");
    } finally {
      setCancelBusy(false);
    }
  }

  async function downloadPDF() {
    setPdfBusy(true);
    try {
      const blob = await fetchPermitImageBlob(props.permitId);
      const imgUrl = URL.createObjectURL(blob);

      // Load jsPDF lazily
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a5",
      });

      const pageW = pdf.internal.pageSize.getWidth(); // 148mm (A5 portrait)
      const pageH = pdf.internal.pageSize.getHeight(); // 210mm

      // The image is 500×700px — keep aspect ratio inside 10mm margins
      const margin = 10;
      const maxW = pageW - margin * 2;
      const maxH = pageH - margin * 2;
      const imgAspect = 500 / 700;
      let drawW = maxW;
      let drawH = drawW / imgAspect;
      if (drawH > maxH) {
        drawH = maxH;
        drawW = drawH * imgAspect;
      }
      const x = (pageW - drawW) / 2;
      const y = (pageH - drawH) / 2;

      pdf.addImage(imgUrl, "PNG", x, y, drawW, drawH);
      pdf.save(`permit-${props.permitNumber}.pdf`);
      URL.revokeObjectURL(imgUrl);
    } catch (e) {
      console.error(e);
      toast.error("Could not generate PDF. Try again.");
    } finally {
      setPdfBusy(false);
    }
  }

  const busy = shareBusy || imgBusy || pdfBusy || cancelBusy;
  const cancellable =
    props.status !== "CANCELLED" &&
    props.visitStatus !== "INSIDE" &&
    props.visitStatus !== "EXITED";
  const editable =
    props.status !== "CANCELLED" &&
    (!props.visitStatus || props.visitStatus === "EXPECTED");

  return (
    <>
      <div className="flex gap-2 flex-wrap mt-4">
        <Button variant="navy" onClick={share} disabled={busy}>
          {shareBusy ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Share2 size={15} />
          )}
          {shareBusy ? "Preparing…" : "Share"}
        </Button>

        <Button variant="outline" onClick={downloadImage} disabled={busy}>
          {imgBusy ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <ImageDown size={15} />
          )}
          {imgBusy ? "Generating…" : "Download Image"}
        </Button>

        <Button variant="outline" onClick={downloadPDF} disabled={busy}>
          {pdfBusy ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <FileDown size={15} />
          )}
          {pdfBusy ? "Generating…" : "Download PDF"}
        </Button>

        {editable && (
          <Button
            variant="outline"
            onClick={() =>
              router.push(`/resident/permits/${props.permitId}/edit`)
            }
            disabled={busy}
          >
            <Pencil size={15} />
            Edit
          </Button>
        )}

        {cancellable && (
          <Button
            variant="destructive"
            onClick={() => setConfirmOpen(true)}
            disabled={busy}
          >
            <XCircle size={15} />
            Cancel Permit
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Cancel this permit?"
        description={`This will permanently cancel the permit for ${props.visitorName}. The visitor will no longer be able to use it at the gate.`}
        confirmLabel="Yes, cancel permit"
        cancelLabel="Keep permit"
        destructive
        loading={cancelBusy}
        onConfirm={cancelPermit}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
