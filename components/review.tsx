'use client';
import { useState, useTransition } from 'react';
import { answerDraft, dropStory } from '@/app/actions';
import { Edge } from './room';

export function DropStory({ light = false }: { light?: boolean }) {
  const [sure, setSure] = useState(false);
  const [busy, start] = useTransition();
  const cls = light ? 'link' : 'link red';
  return sure
    ? <button type="button" className={cls} disabled={busy} onClick={() => start(() => dropStory())}>Yes, delete it for good</button>
    : <button type="button" className={cls} onClick={() => setSure(true)}>Delete everything</button>;
}
export function Review({ words }: { words: string }) {
  const [text, setText] = useState(words);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [busy, start] = useTransition();
  const changed = text.trim() !== words.trim();
  return (
    <>
      <section className="wall grow">
        <h1>Is this still your story?</h1>
        <p style={{ fontSize: 16 }}>A helper wrote it from what you sent, without names or places.</p>
        {editing ? <textarea className="field" aria-label="Your story" rows={9} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} /> : <p style={{ background: '#fff', padding: 20, fontSize: 19, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{text}</p>}
        <div className="between">{editing ? <button type="button" className="link" onClick={() => { setEditing(false); setText(words); }}>Undo my changes</button> : <button type="button" className="link" onClick={() => setEditing(true)}>Change the words</button>}<DropStory /></div>
      </section>
      <Edge />
      <section className="dado">
        {error && <p role="alert" className="error">{error}</p>}
        <p style={{ fontSize: 16 }}>{changed ? 'A helper reads your changes once more, in case a name or place slipped in.' : 'When you say yes, your recording is deleted. Only these words go to the circle.'}</p>
        <button type="button" className="btn" disabled={busy || !text.trim()} onClick={() => start(async () => { const r = await answerDraft(changed ? text.trim() : null); setError(r?.error ?? ''); })}>{changed ? 'Send my changes' : 'Yes, this is my story'}</button>
      </section>
    </>
  );
}
