'use client';
import { useActionState, useState } from 'react';
import { openDoor } from '@/app/actions';

export function DoorForm() {
  const [state, action, busy] = useActionState(openDoor, null);
  const [code, setCode] = useState('');
  return (
    <form action={action} style={{ display: 'contents' }}>
      <label htmlFor="code" style={{ fontWeight: 700 }}>Code on your card</label>
      <input id="code" name="code" className="field code" value={code} placeholder="7K4M 29XD" autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-describedby={state?.error ? 'code-error' : undefined}
        onChange={(e) => { const raw = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); setCode(raw.length > 4 ? `${raw.slice(0, 4)} ${raw.slice(4)}` : raw); }} />
      {state?.error && <p id="code-error" role="alert" className="error">{state.error}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Opening…' : 'Open the door'}</button>
    </form>
  );
}
