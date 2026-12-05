"use client";
import { useEffect, useState } from "react";
import { Download, Smartphone, X, Share } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "pwa-install-dismissed-at";
const DISMISS_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days

export default function PwaInstall() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIOS, setShowIOS] = useState(false);
  const [hidden, setHidden] = useState(true); // start hidden, reveal after client checks

  useEffect(() => {
    // Already running as installed PWA  don't show
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in window.navigator &&
        (window.navigator as { standalone?: boolean }).standalone === true);
    if (standalone) return;

    // Dismissed recently  respect for 7 days
    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    if (Date.now() - dismissedAt < DISMISS_TTL) return;

    const isIOS =
      /iPad|iPhone|iPod/.test(navigator.userAgent) && !("MSStream" in window);
    if (isIOS) {
      setShowIOS(true);
      setHidden(false);
      return;
    }

    // Chrome / Edge / Android  listen for browser install prompt
    const handler = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BeforeInstallPromptEvent);
      setHidden(false);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, Date.now().toString());
    setPrompt(null);
    setShowIOS(false);
    setHidden(true);
  }

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") dismiss();
    else setPrompt(null);
  }

  if (hidden) return null;

  // iOS  Add to Home Screen instructions
  if (showIOS) {
    return (
      <div
        className="rounded-xl px-4 py-3 mb-4 flex items-start gap-3"
        style={{
          background: "oklch(0.38 0.28 265 / 0.06)",
          border: "1px solid oklch(0.38 0.28 265 / 0.2)",
        }}
      >
        <Smartphone
          size={16}
          className="mt-0.5 shrink-0"
          style={{ color: "var(--afit-navy)" }}
        />
        <div className="flex-1">
          <div
            className="text-sm font-semibold mb-0.5"
            style={{ color: "var(--afit-navy)" }}
          >
            Install on iPhone / iPad
          </div>
          <div
            className="text-xs leading-relaxed"
            style={{ color: "var(--muted-foreground)" }}
          >
            Tap <Share size={11} className="inline mx-0.5 align-middle" />{" "}
            <strong>Share</strong> in Safari, then{" "}
            <strong>"Add to Home Screen"</strong> for offline access and faster
            loading.
          </div>
        </div>
        <button
          onClick={dismiss}
          className="p-1 rounded-lg transition-colors hover:bg-muted shrink-0"
          style={{ color: "var(--muted-foreground)" }}
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  // Chrome / Edge / Android  native install prompt
  if (prompt) {
    return (
      <div
        className="rounded-xl px-4 py-3 mb-4 flex items-center gap-3 flex-wrap"
        style={{
          background: "oklch(0.38 0.28 265 / 0.06)",
          border: "1px solid oklch(0.38 0.28 265 / 0.2)",
        }}
      >
        <Download
          size={16}
          className="shrink-0"
          style={{ color: "var(--afit-navy)" }}
        />
        <div className="flex-1" style={{ minWidth: 160 }}>
          <div
            className="text-sm font-semibold"
            style={{ color: "var(--afit-navy)" }}
          >
            Install NAF Base Access Control
          </div>
          <div
            className="text-xs mt-0.5"
            style={{ color: "var(--muted-foreground)" }}
          >
            Add to your home screen for offline access and faster loading.
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button size="sm" variant="navy" onClick={install}>
            <Download size={13} /> Install
          </Button>
          <Button size="sm" variant="outline" onClick={dismiss}>
            <X size={13} />
          </Button>
        </div>
      </div>
    );
  }

  return null;
}
