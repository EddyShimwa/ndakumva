'use client';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect } from 'react';
import { helpSend } from '@/app/actions';
export function HelpChat({ thread }: { thread: { clinician: boolean; body: string }[] }) {
  const [state, action, busy] = useActionState(helpSend, null);
  const router = useRouter();
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) router.refresh(); }, 6000); return () => clearInterval(t); }, [router]);
  return (
    <>
      <h2 className="display" style={{ fontSize: 27 }}>Write to a clinician</h2>
      <p>Private. They answer while your circle is meeting. At other times nobody is reading, so please call.</p>
      {thread.length > 0 && <ul className="thread" aria-live="polite">{thread.map((m, i) => <li key={i} className={m.clinician ? 'them' : 'you'}><small>{m.clinician ? 'Clinician' : 'You'}</small>{m.body}</li>)}</ul>}
      <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <textarea name="text" aria-label="Message to the clinician" className="field" rows={3} maxLength={2000} required />
        {state?.error && <p role="alert" className="error">{state.error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send'}</button>
      </form>
    </>
  );
}
