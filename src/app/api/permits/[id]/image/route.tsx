import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';
import QRCode from 'qrcode';

export const runtime = 'nodejs';

function field(label: string, value: string, mono = false) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
      <div style={{ fontSize: 9, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1.5, display: 'flex' }}>
        {label}
      </div>
      <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', fontFamily: mono ? 'monospace' : 'sans-serif', display: 'flex' }}>
        {value}
      </div>
    </div>
  );
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const u = await getSession();
  if (!u || u.role !== 'RESIDENT') {
    return new Response('Unauthorized', { status: 401 });
  }

  const { id } = await params;
  const { prisma } = await import('@/lib/prisma');

  const permit = await prisma.permit.findFirst({
    where: { id, resident: { userId: u.id } },
    include: { visitor: true, resident: { include: { user: true } } },
  });

  if (!permit) return new Response('Not found', { status: 404 });

  const token = permit.permitNumber;
  const qrDataUrl = await QRCode.toDataURL(token, { margin: 1, width: 220, color: { dark: '#1e3659', light: '#ffffff' } });

  const dateRange = permit.visitEndDate
    ? `${permit.visitDate.toISOString().slice(0, 10)} to ${permit.visitEndDate.toISOString().slice(0, 10)}`
    : permit.visitDate.toISOString().slice(0, 10);

  let photoDataUrl: string | null = null;
  if (permit.visitorPhotoUrl) {
    try {
      const r = await fetch(permit.visitorPhotoUrl);
      const buf = await r.arrayBuffer();
      const mime = r.headers.get('content-type') ?? 'image/jpeg';
      photoDataUrl = `data:${mime};base64,${Buffer.from(buf).toString('base64')}`;
    } catch { /* skip */ }
  }

  return new ImageResponse(
    (
      <div style={{ width: 500, height: 700, background: '#ffffff', fontFamily: 'sans-serif', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Navy header */}
        <div style={{ background: '#1e3659', padding: '18px 24px', display: 'flex', alignItems: 'center', gap: 16 }}>
          {photoDataUrl ? (
            <img src={photoDataUrl} width={100} height={100} style={{ borderRadius: 12, objectFit: 'cover', border: '2px solid rgba(255,255,255,0.25)', flexShrink: 0 }} />
          ) : (
            <div style={{ width: 100, height: 100, borderRadius: 12, background: 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1.5px dashed rgba(255,255,255,0.2)' }}>
              <div style={{ fontSize: 36, color: 'rgba(255,255,255,0.25)', display: 'flex' }}>?</div>
            </div>
          )}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: 9, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', display: 'flex' }}>
              NAF Base Access Control
            </div>
            <div style={{ color: '#ffffff', fontSize: 20, fontWeight: 800, letterSpacing: -0.3, lineHeight: 1.2, marginTop: 4, display: 'flex' }}>
              {permit.visitor.fullName}
            </div>
            <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: 12, marginTop: 3, display: 'flex' }}>
              {permit.visitor.phone}
            </div>
          </div>
          <div style={{
            background: permit.status === 'APPROVED' ? '#16a34a' : '#dc2626',
            color: '#ffffff', fontSize: 10, fontWeight: 700,
            padding: '4px 10px', borderRadius: 999,
            letterSpacing: 0.5, textTransform: 'uppercase',
            alignSelf: 'flex-start', display: 'flex',
          }}>
            {permit.status}
          </div>
        </div>

        {/* Fields */}
        <div style={{ flex: 1, padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', gap: 20 }}>
            {field('Permit No.', permit.permitNumber, true)}
            {field('Purpose', permit.purpose)}
          </div>
          <div style={{ display: 'flex', gap: 20 }}>
            {field('Date(s)', dateRange)}
            {field('Time window', `${permit.startTime} – ${permit.endTime}`)}
          </div>
          <div style={{ display: 'flex', gap: 20 }}>
            {field('Visiting', permit.resident.user.fullName)}
            {field('House / Quarters', permit.resident.houseNumber)}
          </div>
          {permit.vehicleRegistration && (
            <div style={{ display: 'flex', gap: 20 }}>
              {field('Vehicle', `${permit.vehicleRegistration}${permit.vehicleType ? ' · ' + permit.vehicleType : ''}`)}
            </div>
          )}
        </div>

        {/* QR section */}
        <div style={{ background: '#f8fafc', borderTop: '1px solid #e2e8f0', padding: '22px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <img src={qrDataUrl} width={180} height={180} style={{ borderRadius: 10, padding: 6, background: '#ffffff' }} />
          <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'flex' }}>Scan at gate entry</div>
          <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', fontFamily: 'monospace', display: 'flex' }}>{permit.permitNumber}</div>
        </div>

      </div>
    ),
    { width: 500, height: 700 }
  );
}
