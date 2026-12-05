"use client";
import { useEffect, useRef, useState } from "react";
import { ScanLine } from "lucide-react";

export default function QrScanner({
  onToken,
}: {
  onToken: (token: string) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [scanning, setScanning] = useState(true);
  const [unsupported, setUnsupported] = useState(false);
  const [permDenied, setPermDenied] = useState(false);

  const onTokenRef = useRef(onToken);
  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  // Controls whether the tick loop is active
  const scanningRef = useRef(true);
  useEffect(() => {
    scanningRef.current = scanning;
  }, [scanning]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let destroyed = false;

    async function start() {
      if (!("BarcodeDetector" in window)) {
        setUnsupported(true);
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
        });
        if (video.current) video.current.srcObject = stream;
        await video.current?.play();

        const detector = new (window as any).BarcodeDetector({
          formats: ["qr_code"],
        });

        const tick = async () => {
          if (destroyed || !video.current) return;
          if (!scanningRef.current) {
            // Paused  check again shortly
            timer = window.setTimeout(tick, 300);
            return;
          }
          try {
            const codes = await detector.detect(video.current);
            if (codes?.[0]?.rawValue) {
              onTokenRef.current(codes[0].rawValue);
              setScanning(false); // stop until guard taps "Scan next"
              timer = window.setTimeout(tick, 300);
              return;
            }
          } catch {
            /* frame decode error */
          }
          timer = window.setTimeout(tick, 400);
        };

        tick();
      } catch {
        setPermDenied(true);
      }
    }

    start();
    return () => {
      destroyed = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  if (unsupported) {
    return (
      <p className="text-sm py-2" style={{ color: "var(--muted-foreground)" }}>
        QR scanning not supported in this browser use the permit number field
        below.
      </p>
    );
  }

  if (permDenied) {
    return (
      <p className="text-sm py-2" style={{ color: "oklch(0.42 0.18 27)" }}>
        Camera permission denied use the permit number field below.
      </p>
    );
  }

  return (
    <div style={{ width: "100%" }}>
      <div style={{ position: "relative" }}>
        <video
          ref={video}
          muted
          playsInline
          style={{
            width: "100%",
            maxHeight: 280,
            objectFit: "cover",
            borderRadius: 10,
            background: "#050b14",
            display: "block",
          }}
        />

        {/* Overlay when paused */}
        {!scanning && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 10,
              background: "rgba(0,0,0,0.55)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
            }}
          >
            <p
              style={{
                color: "white",
                fontWeight: 700,
                fontSize: 15,
                margin: 0,
              }}
            >
              QR captured
            </p>
            <button
              onClick={() => setScanning(true)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "white",
                color: "#1e3659",
                border: "none",
                borderRadius: 8,
                padding: "8px 20px",
                fontWeight: 700,
                fontSize: 14,
                cursor: "pointer",
              }}
            >
              <ScanLine size={16} /> Scan next
            </button>
          </div>
        )}
      </div>

      <p className="text-xs mt-2" style={{ color: "var(--muted-foreground)" }}>
        {scanning
          ? "Scanning QR code…"
          : 'Tap "Scan next" when ready for the next visitor.'}
      </p>
    </div>
  );
}
