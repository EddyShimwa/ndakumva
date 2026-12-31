'use client';
import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { sendAnswer, signal } from '@/app/actions';
import { nameOf } from '@/lib/people';
import { Edge } from './room';

export type CircleData = {
  room: string; meets: string; face: string; mine: string | null;
  members: { face: string; signal: string | null }[];
  story: { id: string; text: string; number: number; seconds: number } | null; answers: string[];
};
const SIGNALS = [['hear', 'I hear you'], ['me', 'Me too'], ['strength', 'Sending strength']] as const;

/** Cuts a story into pieces short enough to read in the middle of the circle. */
function pieces(text: string) {
  return text.split(/(?<=[.!?…])\s+|\n+/).filter(Boolean).flatMap((s) => {
    const out: string[] = []; let cur = '';
    for (const w of s.split(/\s+/)) { if (cur && (cur + ' ' + w).length > 95) { out.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w; }
    return cur ? [...out, cur] : out;
  });
}
const hold = (s: string) => 2.4 + s.length * 0.075; // seconds to read one piece slowly

export function Circle({ first, story: mine, unread }: { first: CircleData; story: string | null; unread: boolean }) {
  const [data, setData] = useState(first);
  const [picked, setPicked] = useState(first.mine);
  const [lost, setLost] = useState(false);
  const [now, setNow] = useState(first.story?.seconds ?? 0);
  const start = useRef(0);
  const sid = useRef(first.story?.id);

  useEffect(() => {
    start.current = performance.now() - (first.story?.seconds ?? 0) * 1000;
    const tick = setInterval(() => setNow((performance.now() - start.current) / 1000), 500);
    let stop = false; let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const r = await fetch('/api/circle', { cache: 'no-store' });
        if (r.status === 401) { location.replace('/'); return; }
        if (!r.ok) throw new Error();
        const d = (await r.json()) as CircleData;
        if (stop) return;
        if (d.story?.id !== sid.current) { sid.current = d.story?.id; setPicked(d.mine); start.current = performance.now() - (d.story?.seconds ?? 0) * 1000; }
        setData(d); setLost(false);
      } catch { if (!stop) setLost(true); }
      if (!stop) timer = setTimeout(poll, document.hidden ? 15000 : 3000);
    };
    timer = setTimeout(poll, 3000);
    return () => { stop = true; clearInterval(tick); clearTimeout(timer); };
  }, []);

  const lines = data.story ? pieces(data.story.text) : [];
  let i = 0; for (let t = now; i < lines.length - 1 && t > hold(lines[i]); i++) t -= hold(lines[i]);
  const ended = lines.length > 0 && now > lines.reduce((a, l) => a + hold(l), 0) + 1;
  const seats = [{ face: data.face, signal: picked, you: true }, ...data.members.map((m) => ({ ...m, you: false }))];

  return (
    <>
      <Edge />
      <section className="dado grow" style={{ paddingInline: 0, gap: 0 }}>
        <h1 style={{ font: '700 16px/1.35 Andika, sans-serif', letterSpacing: 0, textAlign: 'center', padding: '0 24px' }}>{data.room}{data.story ? `. Story ${data.story.number}.` : ''}</h1>
        {lost && <p role="status" style={{ textAlign: 'center', fontSize: 15 }}>Connection lost. Trying again…</p>}
        <div className="circlebox">
          <ul>{seats.map((s, k) => { const a = Math.PI / 2 + (2 * Math.PI * k) / seats.length; return (
            <li key={s.face} className={`sitter${s.you ? ' you' : ''}${s.signal ? ' on' : ''}`} style={{ left: `${50 + 37.5 * Math.cos(a)}%`, top: 200 + 150 * Math.sin(a) }}><img src={`/people/${s.face}.svg`} alt="" />{s.you ? 'You' : nameOf(s.face)}{s.signal && <span style={{ position: 'absolute', clip: 'rect(0 0 0 0)' }}>{SIGNALS.find(([x]) => x === s.signal)?.[1]}</span>}</li>); })}</ul>
          <div className="told" aria-live="polite">{data.story ? <p key={`${data.story.id}${i}`} className={lines[i].length > 80 ? 'long' : ''}>{lines[i]}</p> : <p>{seats.length < 2 ? 'You’re the first one here.' : 'Quiet for now.'}</p>}</div>
        </div>
      </section>
      <section className="dado floor">
        {unread && <Link className="notice" href="/help">The clinician left you a private message.</Link>}
        {data.story ? (
          <>
            <p style={{ fontSize: 16 }}>Only the writer knows whose story this is.</p>
            <div className="signals">{SIGNALS.map(([k, t]) => <button key={k} type="button" className="signal" aria-pressed={picked === k} onClick={() => { const n = picked === k ? null : k; setPicked(n); void signal(n).catch(() => setLost(true)); }}>{t}</button>)}</div>
            {ended && data.answers.length > 0 && <ul className="answers" aria-label="Answers from the circle">{data.answers.map((a, k) => <li key={k}>{a}</li>)}</ul>}
            <Answer key={data.story.id} />
          </>
        ) : (
          <>
            <p>Your circle meets {data.meets}. Stories start when a helper opens the room.</p>
            {mine === 'review' && <Link className="notice" href="/check">Your story is back. Read it and say yes or no.</Link>}
            {mine === 'unclear' && <Link className="notice" href="/story">The helper couldn’t make out your story. Try again.</Link>}
            {!mine && <Link className="btn" href="/story">Tell your story</Link>}
            {mine && mine !== 'unclear' && mine !== 'review' && <Link className="btn line" href="/check">See my story</Link>}
          </>
        )}
      </section>
    </>
  );
}
function Answer() {
  const [open, setOpen] = useState(false);
  const [state, action, busy] = useActionState(sendAnswer, null);
  if (!open) return <button type="button" className="btn line" onClick={() => setOpen(true)}>Answer with a few words</button>;
  return (
    <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <label htmlFor="answer" style={{ fontSize: 16 }}>Speak from your own life. Don’t tell them what to do.</label>
      <textarea id="answer" name="text" className="field" rows={3} maxLength={400} required />
      {state?.error && <p role="alert" className="error">{state.error}</p>}
      {state?.ok && <p role="status">Sent. A helper reads it first, then the circle sees it.</p>}
      <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send'}</button>
    </form>
  );
}
