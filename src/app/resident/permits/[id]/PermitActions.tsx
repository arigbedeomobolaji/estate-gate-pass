'use client';
import { useState } from 'react';
import { Share2, Download, Copy, Check } from 'lucide-react';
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

export default function PermitActions(props: Props) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const text = buildShareText(props);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'NAF Base Access Permit', text });
        return;
      } catch {
        // user cancelled or share failed — fall through to clipboard
      }
    }
    // Fallback: copy to clipboard
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Permit details copied to clipboard — paste into WhatsApp');
    setTimeout(() => setCopied(false), 3000);
  }

  function downloadPDF() {
    window.print();
  }

  return (
    <div className="flex gap-2 flex-wrap mt-4">
      <Button variant="navy" onClick={share}>
        {copied ? <Check size={15} /> : <Share2 size={15} />}
        {copied ? 'Copied!' : 'Share via WhatsApp / SMS'}
      </Button>
      <Button variant="outline" onClick={downloadPDF}>
        <Download size={15} /> Download PDF
      </Button>
    </div>
  );
}
