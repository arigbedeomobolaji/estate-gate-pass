'use client';
import { useState } from 'react';
import { Share2, ImageDown, FileDown, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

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
};

function buildShareText(p: Props) {
  return [
    `✅ NAF Base Access Permit`,
    ``,
    `Visitor:  ${p.visitorName}`,
    `Phone:    ${p.visitorPhone}`,
    ``,
    `Date:     ${p.dateRange}`,
    `Time:     ${p.timeWindow}`,
    `Host:     ${p.residentName} · ${p.houseNumber}`,
    `Purpose:  ${p.purpose}`,
    ``,
    `Permit No: ${p.permitNumber}`,
    ``,
    `Show this permit number at the gate or present the QR code from the resident's app.`,
  ].join('\n');
}

async function fetchPermitImageBlob(permitId: string): Promise<Blob> {
  const res = await fetch(`/api/permits/${permitId}/image`);
  if (!res.ok) throw new Error(`Image generation failed: ${res.status}`);
  return res.blob();
}

export default function PermitActions(props: Props) {
  const [copied, setCopied] = useState(false);
  const [imgBusy, setImgBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);

  async function share() {
    const text = buildShareText(props);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'NAF Base Access Permit', text });
        return;
      } catch { /* user cancelled */ }
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Permit details copied — paste into WhatsApp or SMS');
    setTimeout(() => setCopied(false), 3000);
  }

  async function downloadImage() {
    setImgBusy(true);
    try {
      const blob = await fetchPermitImageBlob(props.permitId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `permit-${props.permitNumber}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      toast.error('Could not generate image. Try again.');
    } finally {
      setImgBusy(false);
    }
  }

  async function downloadPDF() {
    setPdfBusy(true);
    try {
      const blob = await fetchPermitImageBlob(props.permitId);
      const imgUrl = URL.createObjectURL(blob);

      // Load jsPDF lazily
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a5' });

      const pageW = pdf.internal.pageSize.getWidth();   // 210mm (A5 landscape)
      const pageH = pdf.internal.pageSize.getHeight();  // 148mm

      // The image is 800×440px — keep aspect ratio inside 10mm margins
      const margin = 10;
      const maxW = pageW - margin * 2;
      const maxH = pageH - margin * 2;
      const imgAspect = 800 / 440;
      let drawW = maxW;
      let drawH = drawW / imgAspect;
      if (drawH > maxH) { drawH = maxH; drawW = drawH * imgAspect; }
      const x = (pageW - drawW) / 2;
      const y = (pageH - drawH) / 2;

      pdf.addImage(imgUrl, 'PNG', x, y, drawW, drawH);
      pdf.save(`permit-${props.permitNumber}.pdf`);
      URL.revokeObjectURL(imgUrl);
    } catch (e) {
      console.error(e);
      toast.error('Could not generate PDF. Try again.');
    } finally {
      setPdfBusy(false);
    }
  }

  const busy = imgBusy || pdfBusy;

  return (
    <div className="flex gap-2 flex-wrap mt-4">
      <Button variant="navy" onClick={share} disabled={busy}>
        {copied ? <Check size={15} /> : <Share2 size={15} />}
        {copied ? 'Copied!' : 'Share'}
      </Button>

      <Button variant="outline" onClick={downloadImage} disabled={busy}>
        {imgBusy ? <Loader2 size={15} className="animate-spin" /> : <ImageDown size={15} />}
        {imgBusy ? 'Generating…' : 'Download Image'}
      </Button>

      <Button variant="outline" onClick={downloadPDF} disabled={busy}>
        {pdfBusy ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} />}
        {pdfBusy ? 'Generating…' : 'Download PDF'}
      </Button>
    </div>
  );
}
