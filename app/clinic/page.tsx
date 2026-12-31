import { clinicReply } from '@/app/actions';
import { HideButton } from '@/components/hide';
import { Refresh } from '@/components/refresh';
import { nameOf } from '@/lib/people';
import { call } from '@/lib/session';
type Person = { card: string; face: string | null; room: string | null; alerted: boolean; raw: string | null; messages: { clinician: boolean; body: string }[] };
export default async function Clinic() {
  const people = await call<Person[]>('clinic');
  return (
    <main className="work" style={{ background: '#E4EDF3', minHeight: '100dvh', maxWidth: 900, margin: '0 auto' }}>
      <Refresh />
      <div className="between" style={{ alignItems: 'start' }}><h1>People who asked for you</h1><HideButton /></div>
      {people.length === 0 && <p>Nobody is waiting. This page checks by itself.</p>}
      {people.map((p) => (
        <section key={p.card} style={{ borderTop: '2px solid #1F3F93', paddingTop: 18, display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>{p.face && <img src={`/people/${p.face}.svg`} alt="" width={52} height={52} />}<div><h2 style={{ fontSize: 20 }}>{nameOf(p.face) || 'No face chosen yet'}</h2>{p.room}</div></div>
          {p.alerted && <div className="raw"><strong>A helper is worried about them.</strong>{p.raw && <p>{p.raw}</p>}</div>}
          {p.messages.length > 0 && <ul className="thread">{p.messages.map((m, i) => <li key={i} className={m.clinician ? 'you' : 'them'}><small>{m.clinician ? 'You' : nameOf(p.face) || 'Them'}</small>{m.body}</li>)}</ul>}
          <form action={clinicReply.bind(null, p.card)} style={{ display: 'grid', gap: 10 }}><textarea name="text" aria-label={`Reply to ${nameOf(p.face)}`} className="field" rows={2} maxLength={2000} required /><button className="btn auto" style={{ justifySelf: 'start' }}>Send privately</button></form>
        </section>
      ))}
    </main>
  );
}
