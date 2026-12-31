'use client';
import { useState, useTransition } from 'react';
import { chooseFace, chooseRoom } from '@/app/actions';
import { nameOf, paintOf, PEOPLE } from '@/lib/people';
import { paint } from './room-paint';

const ALT: Record<string, string> = { job: 'A man holding a letter', mother: 'A mother with her baby on her back', bills: 'A man holding a stack of bills', grief: 'An older woman holding a framed photo' };

export function RoomPicker({ rooms }: { rooms: { slug: string; name: string; meets: string; free: number }[] }) {
  const [busy, start] = useTransition();
  const [error, setError] = useState('');
  return (
    <>
      {error && <p role="alert" className="error" style={{ margin: '0 24px 16px' }}>{error}</p>}
      <div className="doors">
        {rooms.map((r) => (
          <button key={r.slug} type="button" className="door" style={paint(paintOf(r.slug))} disabled={busy || r.free < 1} onClick={() => start(async () => { const x = await chooseRoom(r.slug); setError(x?.error ?? ''); })}>
            <span className="pic">
              <svg viewBox="0 0 28 210" aria-hidden="true"><path d="M28 6L0 20V210H28Z" fill="var(--door-dark)" /><path d="M23 24L5 33V108L23 101ZM23 114L5 121V204H23Z" fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" /></svg>
              <span className="frame"><img src={`/doors/${r.slug}.svg`} alt={ALT[r.slug] ?? ''} width={98} height={199} /></span>
            </span>
            <span className="words"><strong>{r.name}</strong>{r.meets}<br />{r.free < 1 ? 'Full' : r.free === 1 ? '1 place free' : `${r.free} places free`}</span>
          </button>
        ))}
      </div>
    </>
  );
}

export function FacePicker({ taken }: { taken: string[] }) {
  const [face, setFace] = useState('');
  const [busy, start] = useTransition();
  const [error, setError] = useState('');
  return (
    <section className="dado floor grow">
      <fieldset className="faces">
        <legend style={{ position: 'absolute', clip: 'rect(0 0 0 0)' }}>Faces</legend>
        {PEOPLE.map(([id, name]) => {
          const gone = taken.includes(id);
          return <label key={id} className={gone ? 'face gone' : 'face'}><input type="radio" name="face" value={id} disabled={gone} checked={face === id} onChange={() => setFace(id)} /><img src={`/people/${id}.svg`} alt="" />{name}{gone ? ' (taken)' : ''}</label>;
        })}
      </fieldset>
      {error && <p role="alert" className="error">{error}</p>}
      <button type="button" className="btn" style={{ marginTop: 'auto' }} disabled={!face || busy} onClick={() => start(async () => { const x = await chooseFace(face); setError(x?.error ?? ''); setFace(''); })}>{face ? `Be the ${nameOf(face)}` : 'Choose a face'}</button>
    </section>
  );
}
