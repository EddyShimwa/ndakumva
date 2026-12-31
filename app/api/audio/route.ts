import { rpc } from '@/lib/db';
import { token } from '@/lib/session';
export async function GET(req: Request) {
  const t = await token();
  const id = new URL(req.url).searchParams.get('id') ?? '';
  if (!t || !/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const r = await rpc<{ audio: string | null; mime: string } | null>('story_audio', { p_token: t, p_id: id }).catch(() => null);
  if (!r?.audio) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(r.audio, 'base64')), { headers: { 'content-type': r.mime, 'cache-control': 'no-store' } });
}
