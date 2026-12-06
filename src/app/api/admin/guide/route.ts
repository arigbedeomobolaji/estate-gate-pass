import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readFileSync } from 'fs';
import { join } from 'path';

export const dynamic = 'force-dynamic';

export async function GET() {
  const u = await getSession();
  if (!u || u.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin only' }, { status: 403 });
  }

  const html = readFileSync(join(process.cwd(), 'testing/GUIDE.html'), 'utf-8');
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
