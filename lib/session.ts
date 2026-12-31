import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { rpc } from './db';

export type Me = {
  role: 'member' | 'helper' | 'clinician'; room: string | null; roomName: string | null; face: string | null; unread: boolean;
  story: { status: 'waiting' | 'unclear' | 'review' | 'ready' | 'telling'; clean: string | null } | null;
};
export const COOKIE = 's';
export const token = async () => (await cookies()).get(COOKIE)?.value ?? null;

export async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const t = await token();
  if (!t) redirect('/');
  try {
    return await rpc<T>(name, { p_token: t, ...args });
  } catch (e) {
    if (e instanceof Error && /no_session|not_allowed/.test(e.message)) redirect('/');
    throw e;
  }
}

/** Sends people to the step they have not done yet. */
export async function member(need: 'card' | 'room' | 'face'): Promise<Me> {
  const me = await call<Me>('me');
  if (me.role === 'helper') redirect('/desk');
  if (me.role === 'clinician') redirect('/clinic');
  if (need !== 'card' && !me.room) redirect('/rooms');
  if (need === 'face' && !me.face) redirect('/face');
  return me;
}
