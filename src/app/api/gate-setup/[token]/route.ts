import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const { prisma } = await import('@/lib/prisma');
  const gate = await prisma.gate.findFirst({
    where: {
      setupToken: token,
      setupTokenExpiry: { gt: new Date() },
    },
  });

  if (!gate || !gate.deviceToken) {
    return NextResponse.json({ error: 'Invalid or expired setup link' }, { status: 400 });
  }

  // Set permanent device cookie
  const response = NextResponse.json({ ok: true, gateName: gate.name });
  response.cookies.set('gate_device', gate.deviceToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 10 * 365 * 24 * 60 * 60,
    sameSite: 'lax',
  });

  // Clear setup token and record pairing timestamp
  await prisma.gate.update({
    where: { id: gate.id },
    data: { setupToken: null, setupTokenExpiry: null, devicePairedAt: new Date() },
  });

  return response;
}
