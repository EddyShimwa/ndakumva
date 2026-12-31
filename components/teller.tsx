'use client';
import { useEffect, useRef, useState, useTransition } from 'react';
import { sendStory } from '@/app/actions';
import { MAT, MAT_RED } from '@/lib/mat';
import { Edge } from './room';

const MAX = 180;
type Kit = { ctx: AudioContext; mic: MediaStream; rec: MediaRecorder; parts: Blob[] };

export function Teller({ face, unclear }: { face: string; unclear: boolean }) {
  const [mode, setMode] = useState<'talk' | 'type'>('talk');
  const [phase, setPhase] = useState<'idle' | 'on' | 'paused' | 'done'>('idle');
  const [sec, setSec] = useState(0);
  const [clip, setClip] = useState<{ blob: Blob; url: string } | null>(null);
  const [words, setWords] = useState('');
  const [error, setError] = useState('');
  const [busy, start] = useTransition();
  const kit = useRef<Kit | null>(null);

  const shut = () => { kit.current?.mic.getTracks().forEach((t) => t.stop()); void kit.current?.ctx.close().catch(() => null); kit.current = null; };
  useEffect(() => shut, []);
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url); }, [clip]);
  useEffect(() => {
    if (phase !== 'on') return;
    const t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);
  useEffect(() => { if (phase === 'on' && sec >= MAX) finish(); }, [sec, phase]);

  async function begin() {
    setError('');
    let mic: MediaStream | null = null;
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const ctx = new AudioContext();
      await ctx.audioWorklet.addModule('/disguise.js');
      const mask = new AudioWorkletNode(ctx, 'disguise', { outputChannelCount: [1], processorOptions: { seed: Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) => n / 2 ** 32) } });
      const out = ctx.createMediaStreamDestination();
      // The microphone goes only into the disguise. The plain voice is never recorded.
      ctx.createMediaStreamSource(mic).connect(mask).connect(out);
      const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(out.stream, { mimeType: type, audioBitsPerSecond: 24000 });
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      rec.start(1000);
      kit.current = { ctx, mic, rec, parts };
      setSec(0); setPhase('on');
    } catch (e) {
      mic?.getTracks().forEach((t) => t.stop());
      setError(e instanceof DOMException && e.name === 'NotAllowedError'
        ? 'Your phone didn’t allow the microphone. Allow it in the browser settings, or type instead.'
        : 'Recording doesn’t work on this phone. You can type instead.');
    }
  }
  const pause = () => { kit.current?.rec.pause(); setPhase('paused'); };
  const resume = () => { kit.current?.rec.resume(); setPhase('on'); };
  function finish() {
    const k = kit.current; if (!k) return;
    k.rec.onstop = () => { const blob = new Blob(k.parts, { type: k.rec.mimeType }); setClip({ blob, url: URL.createObjectURL(blob) }); shut(); };
    k.rec.stop(); setPhase('done');
  }
  const again = () => { setClip(null); setSec(0); setPhase('idle'); };
  const send = () => start(async () => {
    const f = new FormData();
    if (mode === 'type') f.set('text', words); else if (clip) f.set('audio', clip.blob, 'story');
    try { const r = await sendStory(f); if (r?.error) setError(r.error); }
    catch (e) { if (String((e as { digest?: string }).digest ?? '').startsWith('NEXT_REDIRECT')) throw e; setError('It didn’t send. Check your connection and try again. Nothing is lost.'); }
  });

  const time = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  const left = 1000 - Math.min(1000, sec * (1000 / MAX) * 1.4);
  return (
    <>
      <section className="wall grow">
        <h1 style={{ fontSize: 34 }}>{mode === 'talk' ? 'Say it the way you would to a friend.' : 'Write it the way you would say it.'}</h1>
        <p>{unclear ? 'The helper couldn’t make out your last one, so it was deleted. Please try again.' : mode === 'talk' ? 'Mix languages. Stop when you need to.' : 'Leave out names, places and where you work.'}</p>
        {mode === 'talk' ? (
          <>
            <svg className="mat" viewBox="0 0 300 300" role="img" aria-label="A woven ring that grows while you speak">
              <defs><mask id="grown"><path d={MAT} pathLength={1000} fill="none" stroke="#fff" strokeWidth="12.4" strokeDasharray="1000 1000" strokeDashoffset={left} style={{ transition: 'stroke-dashoffset 1s linear' }} /></mask></defs>
              <circle cx="150" cy="150" r="136" fill="#1B1A1F" fillOpacity=".13" />
              <g mask="url(#grown)" fill="none" strokeWidth="11.4"><path d={MAT} stroke="#EFE0B8" /><path d={MAT_RED} stroke="#D8472F" /><path d={MAT} stroke="#1B1A1F" strokeOpacity=".3" strokeDasharray="1.2 4" /></g>
              <image href={`/people/${face}.svg`} x="72" y="72" width="156" height="156" />
            </svg>
            <p className="clock" aria-live="off">{phase === 'idle' ? 'Up to 3 minutes' : phase === 'on' ? `Recording ${time}` : phase === 'paused' ? `Paused at ${time}` : `${time} recorded`}</p>
          </>
        ) : <textarea className="field" aria-label="Your story" rows={11} maxLength={4000} value={words} onChange={(e) => setWords(e.target.value)} />}
      </section>
      <Edge />
      <section className="dado">
        {error && <p role="alert" className="error">{error}</p>}
        {mode === 'talk' && phase === 'done' && clip && <div><p style={{ marginBottom: 8 }}>This is what the helper will hear.</p><audio controls src={clip.url} /></div>}
        {phase !== 'done' && <p style={{ fontSize: 16 }}>{mode === 'talk' ? 'Nobody is listening right now. Your voice is changed on this phone before it is recorded.' : 'Nobody is reading right now. A helper will read this later and take out anything that points to you.'}</p>}
        {mode === 'talk' && phase === 'idle' && <button type="button" className="btn" onClick={begin}>Start talking</button>}
        {mode === 'talk' && (phase === 'on' || phase === 'paused') && <div className="row"><button type="button" className="btn" onClick={phase === 'on' ? pause : resume}>{phase === 'on' ? 'Pause' : 'Keep talking'}</button><button type="button" className="btn white" onClick={finish}>I’m finished</button></div>}
        {mode === 'talk' && phase === 'done' && <div className="row"><button type="button" className="btn white" onClick={again} disabled={busy}>Start over</button><button type="button" className="btn" onClick={send} disabled={busy || !clip}>{busy ? 'Sending…' : 'Send it'}</button></div>}
        {mode === 'type' && <button type="button" className="btn" onClick={send} disabled={busy || !words.trim()}>{busy ? 'Sending…' : 'Send it'}</button>}
        {(phase === 'idle' || mode === 'type') && <button type="button" className="link" style={{ alignSelf: 'center' }} onClick={() => { setError(''); setMode(mode === 'talk' ? 'type' : 'talk'); }}>{mode === 'talk' ? 'I would rather type' : 'I would rather talk'}</button>}
      </section>
    </>
  );
}
