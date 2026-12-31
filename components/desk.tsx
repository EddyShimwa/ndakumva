'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { alertClinician, checkAnswer, nextStory, sendBack, unclear } from '@/app/actions';
import { nameOf } from '@/lib/people';
import { HideButton } from './hide';

type Story = { id: string; face: string; room: string; raw: string | null; audio: boolean; alerted: boolean; minutes: number };
export type DeskData = { stories: Story[]; answers: { id: string; body: string; room: string }[]; rooms: { slug: string; name: string; telling: boolean; people: number; ready: number }[] };
const ago = (m: number) => (m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} days ago`);

export function Desk({ data }: { data: DeskData }) {
  const router = useRouter();
  const [id, setId] = useState<string | null>(null);
  const [busy, start] = useTransition();
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) router.refresh(); }, 5000); return () => clearInterval(t); }, [router]);
  const cur = data.stories.find((s) => s.id === id) ?? data.stories[0];
  return (
    <div className="desk">
      <nav className="queue" aria-label="Stories to write">
        <p className="display" style={{ fontSize: 24, marginBottom: 20 }}>Ndakumva</p>
        <h2>Stories to write</h2>
        {data.stories.length === 0 && <p style={{ fontSize: 16 }}>None waiting.</p>}
        <ul>{data.stories.map((s) => <li key={s.id}><button type="button" aria-current={s.id === cur?.id} onClick={() => setId(s.id)}><img src={`/people/${s.face}.svg`} alt="" /><span><strong>{nameOf(s.face)}</strong><br />{s.room}<br />{s.audio ? 'Recording' : 'Typed'}, {ago(s.minutes)}</span></button></li>)}</ul>
      </nav>
      <main className="work">
        <div className="between" style={{ alignItems: 'start' }}><h1>{cur ? 'Write what they said, not where or who.' : 'Nothing to write right now.'}</h1><HideButton /></div>
        {cur ? <Writer key={cur.id} s={cur} /> : <p>New stories show up here by themselves.</p>}
        <h2 style={{ marginTop: 20 }}>Answers to check</h2>
        {data.answers.length === 0 ? <p style={{ fontSize: 16 }}>None waiting.</p> : <ul style={{ display: 'grid', gap: 12 }}>{data.answers.map((a) => <li key={a.id} className="raw"><p>{a.body}</p><div style={{ display: 'flex', gap: 20 }}><button type="button" className="link" disabled={busy} onClick={() => start(() => checkAnswer(a.id, true))}>Show it to the circle</button><button type="button" className="link red" disabled={busy} onClick={() => start(() => checkAnswer(a.id, false))}>Delete it</button></div></li>)}</ul>}
      </main>
      <aside className="side">
        {cur && <><h2 className="display">Worried about them?</h2><p>Don’t wait until you finish writing. The clinician can leave a private message for their next visit.</p>
          <button type="button" className="btn" disabled={busy || cur.alerted} onClick={() => start(() => alertClinician(cur.id))}>{cur.alerted ? 'The clinician knows' : 'Alert the clinician'}</button><p style={{ marginBottom: 16 }}>We cannot reach them before then.</p></>}
        <h2 className="display">Rooms</h2>
        <ul>{data.rooms.map((r) => <li key={r.slug}><strong>{r.name}</strong><span>{r.telling ? 'A story is being told. ' : ''}{r.people} {r.people === 1 ? 'person' : 'people'}, {r.ready} {r.ready === 1 ? 'story' : 'stories'} ready</span>
          {r.ready > 0 && r.people < 4 && <span>Needs 4 people first, or they’ll guess whose story it is.</span>}
          {(r.telling || (r.ready > 0 && r.people >= 4)) && <button type="button" className="btn line auto" disabled={busy} onClick={() => start(() => nextStory(r.slug))}>{!r.telling ? 'Open and tell a story' : r.ready > 0 ? 'End it, tell the next' : 'End it and close'}</button>}</li>)}</ul>
      </aside>
    </div>
  );
}
function Writer({ s }: { s: Story }) {
  const [text, setText] = useState(s.raw ?? '');
  const [ok, setOk] = useState([false, false, false]);
  const [error, setError] = useState('');
  const [busy, start] = useTransition();
  return (
    <>
      {s.audio && <audio controls preload="metadata" src={`/api/audio?id=${s.id}`} />}
      {s.raw && <div><h2>What they typed</h2><p className="raw">{s.raw}</p></div>}
      <label htmlFor="words" style={{ fontWeight: 700, fontSize: 16 }}>The story, in their own way of speaking</label>
      <textarea id="words" className="field" rows={8} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
      <fieldset className="checks"><legend>Before you send it back</legend>{['No names', 'No places or workplaces', 'Nothing I added myself'].map((t, i) => <label key={t}><input type="checkbox" checked={ok[i]} onChange={(e) => setOk(ok.map((v, k) => (k === i ? e.target.checked : v)))} />{t}</label>)}</fieldset>
      {error && <p role="alert" className="error">{error}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        <button type="button" className="btn auto" disabled={busy || !text.trim() || ok.includes(false)} onClick={() => start(async () => { const r = await sendBack(s.id, text); setError(r?.error ?? ''); })}>Send back for a yes</button>
        <button type="button" className="btn line auto" disabled={busy} onClick={() => start(() => unclear(s.id))}>I can’t make this out</button>
      </div>
    </>
  );
}
