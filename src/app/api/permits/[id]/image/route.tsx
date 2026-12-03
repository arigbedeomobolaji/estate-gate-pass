import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';
import QRCode from 'qrcode';

export const runtime = 'nodejs';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await getSession();
  if (!u || u.role !== 'RESIDENT') {
    return new Response('Unauthorized', { status: 401 });
  }

  const { id } = await params;
  const { prisma } = await import('@/lib/prisma');

  const permit = await prisma.permit.findFirst({
    where: { id, resident: { userId: u.id } },
    include: {
      visitor: true,
      resident: { include: { user: true } },
    },
  });

  if (!permit) return new Response('Not found', { status: 404 });

  const token = permit.permitNumber;
  const qrDataUrl = await QRCode.toDataURL(token, { margin: 1, width: 200 });

  const dateRange = permit.visitEndDate
    ? `${permit.visitDate.toISOString().slice(0, 10)} – ${permit.visitEndDate.toISOString().slice(0, 10)}`
    : permit.visitDate.toISOString().slice(0, 10);

  // Fetch visitor photo if present (convert to data URL for ImageResponse)
  let photoDataUrl: string | null = null;
  if (permit.visitorPhotoUrl) {
    try {
      const r = await fetch(permit.visitorPhotoUrl);
      const buf = await r.arrayBuffer();
      const mime = r.headers.get('content-type') ?? 'image/jpeg';
      photoDataUrl = `data:${mime};base64,${Buffer.from(buf).toString('base64')}`;
    } catch { /* skip photo if fetch fails */ }
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: 800, height: 440,
          background: '#ffffff',
          fontFamily: 'sans-serif',
          display: 'flex',
          flexDirection: 'column',
          border: '1px solid #e2e8f0',
          borderRadius: 16,
          overflow: 'hidden',
        }}
      >
        {/* Navy header */}
        <div style={{
          background: '#1e3659',
          padding: '20px 28px',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
        }}>
          {photoDataUrl && (
            <img
              src={photoDataUrl}
              width={56} height={56}
              style={{ borderRadius: 10, objectFit: 'cover', border: '2px solid rgba(255,255,255,0.25)' }}
            />
          )}
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ color: 'white', fontSize: 22, fontWeight: 700, letterSpacing: -0.5 }}>
              {permit.visitor.fullName}
            </div>
            <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13, marginTop: 2 }}>
              {permit.visitor.phone}
            </div>
          </div>
          <div style={{
            background: '#16a34a',
            color: 'white',
            fontSize: 11,
            fontWeight: 700,
            padding: '4px 12px',
            borderRadius: 999,
            letterSpacing: 0.5,
            textTransform: 'uppercase',
          }}>
            {permit.status}
          </div>
        </div>

        {/* Body */}
        <div style={{ display: 'flex', flex: 1 }}>
          {/* Details */}
          <div style={{ flex: 1, padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', gap: 24 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.6 }}>Permit No.</div>
                <div style={{ fontSize: 13, fontWeight: 700, fontFamily: 'monospace', color: '#1e3659' }}>{permit.permitNumber}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.6 }}>Status</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{permit.status}</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 24 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.6 }}>Valid Date(s)</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{dateRange}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.6 }}>Time Window</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{permit.startTime} – {permit.endTime}</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.6 }}>Visiting</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>
                {permit.resident.user.fullName} · {permit.resident.houseNumber}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.6 }}>Purpose</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{permit.purpose}</div>
            </div>

            {/* Footer branding */}
            <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 6, height: 6, background: '#1e3659', borderRadius: 999 }} />
              <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 600, letterSpacing: 0.4 }}>
                NAF Base Access Control
              </div>
            </div>
          </div>

          {/* QR Code */}
          <div style={{
            width: 180,
            borderLeft: '1px solid #e2e8f0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: 20,
          }}>
            <img src={qrDataUrl} width={130} height={130} style={{ borderRadius: 8 }} />
            <div style={{ fontSize: 10, color: '#94a3b8', textAlign: 'center', fontWeight: 600 }}>
              Scan at gate
            </div>
          </div>
        </div>
      </div>
    ),
    { width: 800, height: 440 }
  );
}
