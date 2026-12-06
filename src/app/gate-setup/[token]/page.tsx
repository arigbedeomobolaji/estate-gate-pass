import { cookies } from 'next/headers';
import { Shield, CheckCircle, XCircle } from 'lucide-react';

export default async function GateSetup({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const { prisma } = await import('@/lib/prisma');

  const gate = await prisma.gate.findFirst({
    where: {
      setupToken: token,
      setupTokenExpiry: { gt: new Date() },
    },
  });

  let ok = false;
  let gateName = '';
  let errorMsg = 'This setup link is invalid or has expired. Ask your administrator to generate a new one.';

  if (gate && gate.deviceToken) {
    // Set permanent device cookie
    const cookieStore = await cookies();
    cookieStore.set('gate_device', gate.deviceToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 10 * 365 * 24 * 60 * 60,
      sameSite: 'lax',
    });

    // Clear setup token
    await prisma.gate.update({
      where: { id: gate.id },
      data: { setupToken: null, setupTokenExpiry: null },
    });

    ok = true;
    gateName = gate.name;
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: 'var(--background, #f8fafc)' }}
    >
      {/* Navy header */}
      <header
        className="flex items-center gap-3 px-6 h-14"
        style={{ background: 'oklch(0.28 0.08 265)' }}
      >
        <Shield size={20} className="text-white opacity-80" />
        <span className="text-white font-bold text-sm">NAF Base Access Control</span>
      </header>

      {/* Centered content */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div
          className="w-full max-w-md rounded-2xl p-8 text-center"
          style={{
            background: 'white',
            boxShadow: '0 2px 20px rgba(0,0,0,0.08)',
            border: '1px solid #e2e8f0',
          }}
        >
          {ok ? (
            <>
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
                style={{ background: 'oklch(0.52 0.15 145 / 0.1)' }}
              >
                <CheckCircle size={32} style={{ color: 'oklch(0.42 0.14 145)' }} />
              </div>
              <h1
                className="text-2xl font-extrabold tracking-tight mb-3"
                style={{ color: 'oklch(0.28 0.08 265)' }}
              >
                Device Registered
              </h1>
              <p className="text-base mb-2" style={{ color: '#374151' }}>
                This device is now paired with <strong>{gateName}</strong>.
              </p>
              <p className="text-sm" style={{ color: '#6b7280' }}>
                Guards can log in here using the gate credentials.
              </p>
            </>
          ) : (
            <>
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
                style={{ background: 'oklch(0.577 0.245 27.325 / 0.08)' }}
              >
                <XCircle size={32} style={{ color: 'oklch(0.42 0.18 27)' }} />
              </div>
              <h1
                className="text-2xl font-extrabold tracking-tight mb-3"
                style={{ color: 'oklch(0.28 0.08 265)' }}
              >
                Setup Failed
              </h1>
              <p className="text-base" style={{ color: '#374151' }}>
                {errorMsg}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
