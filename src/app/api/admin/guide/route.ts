import { getSession } from '@/lib/auth';
import { guideHtml } from './content';

export const dynamic = 'force-dynamic';

export async function GET() {
  const u = await getSession();
  if (!u || u.role !== 'ADMIN') {
    return new Response('Forbidden', { status: 403 });
  }

  return new Response(guideHtml, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
