'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Shield, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function GateSetup() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [gateName, setGateName] = useState('');
  const [errorMsg, setErrorMsg] = useState('This setup link is invalid or has expired. Ask your administrator to generate a new one.');

  useEffect(() => {
    fetch(`/api/gate-setup/${token}`)
      .then(res => res.json())
      .then(data => {
        if (data.ok) {
          setGateName(data.gateName);
          setState('ok');
        } else {
          setErrorMsg(data.error || errorMsg);
          setState('error');
        }
      })
      .catch(() => setState('error'));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--background, #f8fafc)' }}>
      <header className="flex items-center gap-3 px-6 h-14" style={{ background: 'oklch(0.28 0.08 265)' }}>
        <Shield size={20} className="text-white opacity-80" />
        <span className="text-white font-bold text-sm">NAF Base Access Control</span>
      </header>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md rounded-2xl p-8 text-center" style={{ background: 'white', boxShadow: '0 2px 20px rgba(0,0,0,0.08)', border: '1px solid #e2e8f0' }}>

          {state === 'loading' && (
            <>
              <Loader2 size={40} className="animate-spin mx-auto mb-5" style={{ color: 'oklch(0.28 0.08 265)' }} />
              <p className="text-base font-medium" style={{ color: '#374151' }}>Registering device…</p>
            </>
          )}

          {state === 'ok' && (
            <>
              <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5" style={{ background: 'oklch(0.52 0.15 145 / 0.1)' }}>
                <CheckCircle size={32} style={{ color: 'oklch(0.42 0.14 145)' }} />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight mb-3" style={{ color: 'oklch(0.28 0.08 265)' }}>
                Device Registered
              </h1>
              <p className="text-base mb-2" style={{ color: '#374151' }}>
                This device is now paired with <strong>{gateName}</strong>.
              </p>
              <p className="text-sm mb-6" style={{ color: '#6b7280' }}>
                Guards can sign in here using the gate credentials.
              </p>
              <Button variant="navy" className="w-full" onClick={() => router.push('/login')}>
                Go to sign in
              </Button>
            </>
          )}

          {state === 'error' && (
            <>
              <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5" style={{ background: 'oklch(0.577 0.245 27.325 / 0.08)' }}>
                <XCircle size={32} style={{ color: 'oklch(0.42 0.18 27)' }} />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight mb-3" style={{ color: 'oklch(0.28 0.08 265)' }}>
                Setup Failed
              </h1>
              <p className="text-base" style={{ color: '#374151' }}>{errorMsg}</p>
            </>
          )}

        </div>
      </div>
    </div>
  );
}
