import { rpc } from '@/lib/db';
import { token } from '@/lib/session';
export async function GET() {
  const t = await token();
  if (!t) return Response.json({ error: 'no_session' }, { status: 401 });
  try { return Response.json(await rpc('circle', { p_token: t })); }
  catch (e) { return Response.json({ error: 'failed' }, { status: e instanceof Error && /no_session|not_allowed/.test(e.message) ? 401 : 503 }); }
}
