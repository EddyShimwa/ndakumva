import { cookies } from 'next/headers';
import { rpc } from '@/lib/db';
import { COOKIE, token } from '@/lib/session';
export async function POST() {
  const t = await token();
  (await cookies()).delete(COOKIE);
  if (t) await rpc('leave', { p_token: t }).catch(() => null);
  return new Response(null, { status: 204 });
}
