'use client';
import { useState } from 'react';
import { Share2, ImageDown, FileDown, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

type Props = {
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

async function captureCard(): Promise<HTMLCanvasElement> {
  const html2canvas = (await import('html2canvas')).default;
  const el = document.getElementById('permit-card');
  if (!el) throw new Error('Permit card not found');
  return html2canvas(el, {
    useCORS: true,
    scale: 2,
    backgroundColor: '#ffffff',
    logging: false,
  });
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
      const canvas = await captureCard();
      const link = document.createElement('a');
      link.download = `permit-${props.permitNumber}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      toast.error('Could not generate image. Try again.');
    } finally {
      setImgBusy(false);
    }
  }

  async function downloadPDF() {
    setPdfBusy(true);
    try {
      const canvas = await captureCard();
      const { jsPDF } = await import('jspdf');
      const imgData = canvas.toDataURL('image/png');

      // A4 portrait, fit card width
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const imgW = pageW - 20; // 10mm margin each side
      const imgH = (canvas.height / canvas.width) * imgW;
      const y = (pageH - imgH) / 2; // vertically centred

      pdf.addImage(imgData, 'PNG', 10, y, imgW, imgH);
      pdf.save(`permit-${props.permitNumber}.pdf`);
    } catch {
      toast.error('Could not generate PDF. Try again.');
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <div className="flex gap-2 flex-wrap mt-4">
      <Button variant="navy" onClick={share} disabled={imgBusy || pdfBusy}>
        {copied ? <Check size={15} /> : <Share2 size={15} />}
        {copied ? 'Copied!' : 'Share'}
      </Button>

      <Button variant="outline" onClick={downloadImage} disabled={imgBusy || pdfBusy}>
        {imgBusy ? <Loader2 size={15} className="animate-spin" /> : <ImageDown size={15} />}
        {imgBusy ? 'Generating…' : 'Download Image'}
      </Button>

      <Button variant="outline" onClick={downloadPDF} disabled={imgBusy || pdfBusy}>
        {pdfBusy ? <Loader2 size={15} className="animate-spin" /> : <FileDown size={15} />}
        {pdfBusy ? 'Generating…' : 'Download PDF'}
      </Button>
    </div>
  );
}
