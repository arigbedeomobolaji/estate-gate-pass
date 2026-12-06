"use client";
import { useState, useEffect } from 'react';
import { WifiOff, Shield, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GateShell({ gateName, children }: { gateName: string; children: React.ReactNode }) {
  const [isOffline, setIsOffline] = useState(() => typeof navigator !== 'undefined' ? !navigator.onLine : false);
  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const on = () => setIsOffline(false);
    const off = () => setIsOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--background)' }}>
      {isOffline && (
        <div className="flex items-center justify-center gap-2 py-1.5 px-4 text-xs font-semibold text-white" style={{ background: 'oklch(0.52 0.14 73)', flexShrink: 0 }}>
          <WifiOff size={12} />
          You are offline. Cached pages are available, but actions require a connection.
        </div>
      )}
      <header style={{ background: 'var(--sidebar)', flexShrink: 0 }} className="flex items-center justify-between px-5 h-14">
        <div className="flex items-center gap-2.5">
          <Shield size={18} className="text-white opacity-80" />
          <span className="text-white font-bold text-sm">{gateName}</span>
        </div>
        <Button variant="ghost" size="sm" onClick={logout} className="text-white opacity-70 hover:opacity-100 hover:bg-white/10">
          <LogOut size={15} /> Sign out
        </Button>
      </header>
      <main className="flex-1 overflow-auto p-6">
        {children}
      </main>
    </div>
  );
}
