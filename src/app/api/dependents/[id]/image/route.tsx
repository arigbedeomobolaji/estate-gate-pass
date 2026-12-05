import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';
import QRCode from 'qrcode';

export const runtime = 'nodejs';

const REL_LABEL: Record<string, string> = {
  SPOUSE: 'Spouse', CHILD: 'Child', SIBLING: 'Sibling',
  PARENT: 'Parent', DOMESTIC_STAFF: 'Domestic Staff', OTHER: 'Other',
};

function fmt(d: Date | null) {
  if (!d) return '—';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await getSession();
  if (!u || !['RESIDENT', 'ADMIN', 'GUARD'].includes(u.role)) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { id } = await params;
  const { prisma } = await import('@/lib/prisma');

  const dep = await prisma.dependent.findUnique({
    where: { id },
    include: { resident: { include: { user: true } } },
  });

  if (!dep) return new Response('Not found', { status: 404 });
  if (u.role === 'RESIDENT' && dep.resident.userId !== u.id) {
    return new Response('Forbidden', { status: 403 });
  }

  const qrDataUrl = await QRCode.toDataURL(dep.passNumber, {
    margin: 1, width: 160, color: { dark: '#1e3659', light: '#ffffff' },
  });

  let photoDataUrl: string | null = null;
  if (dep.photoUrl) {
    try {
      const r = await fetch(dep.photoUrl);
      const buf = await r.arrayBuffer();
      const mime = r.headers.get('content-type') ?? 'image/jpeg';
      photoDataUrl = `data:${mime};base64,${Buffer.from(buf).toString('base64')}`;
    } catch { /* skip if fetch fails */ }
  }

  return new ImageResponse(
    (
      <div style={{ width: 800, height: 480, background: 'white', display: 'flex', fontFamily: 'sans-serif', overflow: 'hidden' }}>
        {/* Left navy panel — photo + QR */}
        <div style={{ width: 220, background: '#1e3659', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '28px 20px 20px' }}>
          {photoDataUrl ? (
            <img src={photoDataUrl} width={160} height={160} style={{ borderRadius: 12, objectFit: 'cover', border: '3px solid rgba(255,255,255,0.25)' }} />
          ) : (
            <div style={{ width: 160, height: 160, borderRadius: 12, background: 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px dashed rgba(255,255,255,0.2)' }}>
              <div style={{ fontSize: 56, color: 'rgba(255,255,255,0.25)', display: 'flex' }}>?</div>
            </div>
          )}
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 9, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', marginTop: 14, display: 'flex' }}>Dependent Pass</div>
          <img src={qrDataUrl} width={120} height={120} style={{ marginTop: 10, borderRadius: 8, padding: 6, background: 'white' }} />
          <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: 9, fontWeight: 600, marginTop: 4, letterSpacing: 0.5, display: 'flex' }}>Scan at gate</div>
        </div>

        {/* Right content */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '28px 32px' }}>
          {/* Org header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}>
            <div style={{ width: 5, height: 5, borderRadius: 999, background: '#1e3659', display: 'flex' }} />
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: '#94a3b8', display: 'flex' }}>NAF Base Access Control</div>
          </div>

          {/* Name + relationship */}
          <div style={{ display: 'flex', flexDirection: 'column', marginBottom: 20 }}>
            <div style={{ fontSize: 28, fontWeight: 900, color: '#1e3659', lineHeight: 1.1, display: 'flex' }}>{dep.fullName}</div>
            <div style={{ fontSize: 14, color: '#64748b', marginTop: 4, display: 'flex' }}>{REL_LABEL[dep.relationship] ?? dep.relationship}</div>
          </div>

          {/* Fields */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
            <div style={{ display: 'flex', gap: 32 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1.5, display: 'flex' }}>Resident</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', display: 'flex' }}>{dep.resident.user.fullName}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1.5, display: 'flex' }}>House / Quarters</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', display: 'flex' }}>{dep.resident.houseNumber}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 32 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1.5, display: 'flex' }}>Pass Number</div>
                <div style={{ fontSize: 12, fontWeight: 700, fontFamily: 'monospace', color: '#1e3659', display: 'flex' }}>{dep.passNumber}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1.5, display: 'flex' }}>Valid Period</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', display: 'flex' }}>{`${fmt(dep.startDate)} – ${fmt(dep.endDate)}`}</div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 14, borderTop: '1px solid #e2e8f0', marginTop: 'auto' }}>
            <div style={{ fontSize: 10, color: '#94a3b8', display: 'flex' }}>This pass must be carried at all times on base</div>
            <div style={{
              fontSize: 10, fontWeight: 700,
              color: dep.status === 'ACTIVE' ? '#166534' : '#991b1b',
              background: dep.status === 'ACTIVE' ? '#dcfce7' : '#fee2e2',
              padding: '3px 10px', borderRadius: 999, display: 'flex',
            }}>{dep.status}</div>
          </div>
        </div>
      </div>
    ),
    { width: 800, height: 480 },
  );
}
