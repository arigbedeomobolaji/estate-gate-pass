'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Eye, EyeOff, Lock, User, ChevronRight, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const FEATURES = [
  'Role-based access control for residents, guards & admins',
  'QR-code permit verification at all entry gates',
  'Real-time push notifications on visitor arrival',
  'Full tamper-evident audit trail',
];

export default function Login() {
  const r = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const on = () => setIsOffline(false);
    const off = () => setIsOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) { setError(data.error || 'Unable to sign in'); return; }
    if (data.type === 'gate') { r.push('/guard'); r.refresh(); return; }
    if (data.user.mustChangePassword) { r.push('/change-password'); return; }
    const roleDashboard = data.user.role === 'RESIDENT' ? '/resident' : data.user.role === 'GUARD' ? '/guard' : '/admin';
    const redirectTo = new URLSearchParams(window.location.search).get('redirect');
    // Only honour local paths to prevent open-redirect attacks
    const dest = redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//') ? redirectTo : roleDashboard;
    r.push(dest);
    r.refresh();
  }

  return (
    <>
      {isOffline && (
        <div className="fixed top-0 inset-x-0 z-50 flex items-center justify-center gap-2 py-1.5 px-4 text-xs font-semibold text-white" style={{ background: 'oklch(0.52 0.14 73)' }}>
          <WifiOff size={12} />
          You are offline. Sign-in requires a connection.
        </div>
      )}
    <main className="min-h-screen flex flex-col lg:grid lg:grid-cols-2" style={isOffline ? { paddingTop: '28px' } : {}}>

      {/* ── Left hero panel (exactly 50 % on lg+) ── */}
      <div className="afit-gradient-hero hidden lg:flex flex-col justify-between p-14 relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full" style={{ background: 'oklch(1 0 0 / 0.04)', filter: 'blur(40px)' }} />
        <div className="absolute bottom-10 -left-16 w-64 h-64 rounded-full" style={{ background: 'oklch(0.68 0.145 73 / 0.08)', filter: 'blur(32px)' }} />

        <div className="relative flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: 'oklch(1 0 0 / 0.15)' }}>
            <Shield size={22} className="text-white" />
          </div>
          <div>
            <div className="text-white font-extrabold text-base tracking-tight leading-tight">NAF Base Access Control</div>
            <div className="text-[11px] font-medium" style={{ color: 'oklch(1 0 0 / 0.45)' }}>NAF Base Visitor Management</div>
          </div>
        </div>

        <div className="relative">
          <h2 className="text-[2.4rem] font-extrabold text-white leading-tight tracking-tight mb-5">
            Secure Gate Access<br />Management
          </h2>
          <p className="text-sm leading-relaxed mb-8" style={{ color: 'oklch(1 0 0 / 0.65)' }}>
            Manage visitor permits, verify gate entry and maintain a full audit trail for the estate.
          </p>
          <div className="space-y-3.5">
            {FEATURES.map(f => (
              <div key={f} className="flex items-start gap-3 text-sm" style={{ color: 'oklch(1 0 0 / 0.75)' }}>
                <ChevronRight size={15} className="mt-0.5 shrink-0" style={{ color: 'oklch(1 0 0 / 0.45)' }} />
                {f}
              </div>
            ))}
          </div>
        </div>

        <div className="relative text-xs font-medium" style={{ color: 'oklch(1 0 0 / 0.3)' }}>
          © {new Date().getFullYear()} NAF Base · Access Control
        </div>
      </div>

      {/* ── Right form panel (exactly 50 % on lg+) ── */}
      <div className="flex flex-col items-center justify-center p-6 lg:p-14" style={{ background: 'var(--background)' }}>
        <div className="w-full max-w-[400px]">

          {/* Mobile brand */}
          <div className="flex items-center gap-2.5 mb-10 lg:hidden">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 afit-gradient-hero">
              <Shield size={18} className="text-white" />
            </div>
            <span className="font-extrabold text-base tracking-tight" style={{ color: 'var(--afit-navy)' }}>NAF Base Access Control</span>
          </div>

          <div className="mb-9">
            <h1 className="text-[1.75rem] font-extrabold tracking-tight m-0 mb-1.5" style={{ color: 'var(--foreground)' }}>Welcome back</h1>
            <p className="text-sm m-0" style={{ color: 'var(--muted-foreground)' }}>
              Sign in with your service number, email or phone number.
            </p>
          </div>

          <form onSubmit={submit} className="flex flex-col gap-5">
            <div>
              <Label htmlFor="identifier">Service Number, Email or Phone</Label>
              <div className="relative">
                <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--muted-foreground)' }} />
                <Input
                  id="identifier"
                  type="text"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  placeholder="NAF/12345, email@example.com or 08030000001"
                  autoComplete="username"
                  required
                  className="pl-10"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--muted-foreground)' }} />
                <Input
                  id="password"
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  className="pl-10 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg transition-colors hover:bg-muted"
                  style={{ color: 'var(--muted-foreground)' }}
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl px-4 py-3 text-sm flex items-center gap-2.5" style={{ background: 'oklch(0.577 0.245 27.325 / 0.08)', color: 'var(--danger)', border: '1px solid oklch(0.577 0.245 27.325 / 0.2)' }}>
                {error}
              </div>
            )}

            <Button type="submit" variant="navy" disabled={busy} className="w-full h-12 text-base mt-1">
              {busy ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </div>
      </div>
    </main>
    </>
  );
}
