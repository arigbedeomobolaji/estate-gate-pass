'use client';
import { useEffect, useRef, useState } from 'react';

export default function QrScanner({ onToken }: { onToken: (token: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState('Camera idle');
  // Keep latest callback in a ref so the scan loop never needs to restart
  const onTokenRef = useRef(onToken);
  useEffect(() => { onTokenRef.current = onToken; }, [onToken]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let stopped = false;

    async function start() {
      if (!('BarcodeDetector' in window)) {
        setState('QR camera scanning is not supported in this browser. Use permit search.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
        if (video.current) video.current.srcObject = stream;
        await video.current?.play();

        const detector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });

        const tick = async () => {
          if (stopped || !video.current) return;
          try {
            const codes = await detector.detect(video.current);
            if (codes?.[0]?.rawValue) {
              onTokenRef.current(codes[0].rawValue);
              setState('QR captured — scanner paused for 3 s');
              // 3-second cooldown so the same code isn't fired repeatedly
              timer = window.setTimeout(() => {
                if (!stopped) { setState('Scanning QR code…'); tick(); }
              }, 3000);
              return;
            }
          } catch { /* frame decode error — ignore */ }
          timer = window.setTimeout(tick, 400);
        };

        tick();
        setState('Scanning QR code…');
      } catch {
        setState('Camera permission denied or unavailable.');
      }
    }

    start();

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach(t => t.stop());
    };
  }, []); // empty — camera starts once, callback updates via ref

  return (
    <div className="scanner">
      <div style={{ width: '100%' }}>
        <video
          ref={video}
          muted
          playsInline
          style={{ width: '100%', maxHeight: 280, objectFit: 'cover', borderRadius: 10, background: '#050b14' }}
        />
        <div style={{ marginTop: 10 }}>{state}</div>
      </div>
    </div>
  );
}
