'use server';
import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { hashCode, rpc } from '@/lib/db';
import { call, COOKIE } from '@/lib/session';

export type Result = { error?: string; ok?: boolean } | null;
const text = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

export async function openDoor(_: Result, f: FormData): Promise<Result> {
  const code = text(f, 'code').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 8) return { error: 'The code has 8 letters and numbers. Check your card.' };
  const t = randomBytes(32).toString('hex');
  let r: { error?: string; role?: string; room?: string; face?: string };
  try { r = await rpc('open_door', { p_code_hash: hashCode(code), p_token: t }); }
  catch { return { error: 'The door is stuck. Wait a minute, then try again.' }; }
  if (r.error === 'busy') return { error: 'Too many wrong codes right now. Wait a minute, then try again.' };
  if (r.error) return { error: 'We don’t know that code. Check each letter on your card.' };
  // A session cookie: it goes away when the browser closes.
  (await cookies()).set(COOKIE, t, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIE !== '1', path: '/' });
  if (r.role === 'helper') redirect('/desk');
  if (r.role === 'clinician') redirect('/clinic');
  redirect(r.face ? '/circle' : '/promise');
}

export async function chooseRoom(room: string): Promise<Result> {
  const r = await call<Result>('choose_room', { p_room: room });
  if (r?.error === 'full') { revalidatePath('/rooms'); return { error: 'That room just filled up. Choose another one.' }; }
  redirect('/face');
}
export async function chooseFace(face: string): Promise<Result> {
  const r = await call<Result>('choose_face', { p_face: face });
  if (r?.error === 'taken') { revalidatePath('/face'); return { error: 'Someone just took that face. Choose another one.' }; }
  redirect('/circle');
}

const STORY: Record<string, string> = {
  empty: 'There is nothing to send yet.', long: 'That is too long. Keep it under three minutes, or 4,000 letters.',
  telling: 'Your story is being told right now. Wait until it ends.', type: 'This phone’s recording format isn’t supported. Type your story instead.',
};
export async function sendStory(f: FormData): Promise<Result> {
  const file = f.get('audio');
  const audio = file instanceof File && file.size ? Buffer.from(await file.arrayBuffer()).toString('base64') : null;
  const r = await call<Result>('send_story', { p_text: text(f, 'text') || null, p_audio: audio, p_mime: audio ? (file as File).type.split(';')[0] : null });
  if (r?.error) return { error: STORY[r.error] ?? 'We couldn’t send it. Try again.' };
  redirect('/check');
}
/** Changed words go back to the helper, because a change can bring a name or place back in. */
export async function answerDraft(changed: string | null): Promise<Result> {
  if (changed !== null) {
    const r = await call<Result>('send_story', { p_text: changed, p_audio: null, p_mime: null });
    if (r?.error) return { error: STORY[r.error] ?? 'We couldn’t send it. Try again.' };
  } else await call('say_yes');
  revalidatePath('/check');
  return { ok: true };
}
export async function dropStory() { await call('drop_story'); redirect('/story'); }

export async function signal(kind: string | null) { await call('send_signal', { p_kind: kind }); }
export async function sendAnswer(_: Result, f: FormData): Promise<Result> {
  const r = await call<Result>('send_answer', { p_text: text(f, 'text') });
  if (r?.error) return { error: ({ no_story: 'That story has ended.', length: 'Write between 1 and 400 letters.', many: 'You have already sent three answers for this story.' } as Record<string, string>)[r.error] };
  return { ok: true };
}
export async function helpSend(_: Result, f: FormData): Promise<Result> {
  const r = await call<Result>('help_send', { p_text: text(f, 'text') });
  if (r?.error) return { error: 'Write a few words first.' };
  revalidatePath('/help');
  return { ok: true };
}

export async function sendBack(id: string, words: string): Promise<Result> {
  const r = await call<Result>('send_back', { p_id: id, p_text: words });
  revalidatePath('/desk');
  return r?.error ? { error: 'Write the story first. Keep it under 2,000 letters.' } : { ok: true };
}
export async function unclear(id: string) { await call('unclear', { p_id: id }); revalidatePath('/desk'); }
export async function alertClinician(id: string) { await call('alert_clinician', { p_id: id }); revalidatePath('/desk'); }
export async function checkAnswer(id: string, ok: boolean) { await call('check_answer', { p_id: id, p_ok: ok }); revalidatePath('/desk'); }
export async function nextStory(room: string) { await call('next_story', { p_room: room }); revalidatePath('/desk'); }
export async function clinicReply(card: string, f: FormData) {
  const words = text(f, 'text');
  if (words) await call('clinic_reply', { p_card: card, p_text: words });
  revalidatePath('/clinic');
}
