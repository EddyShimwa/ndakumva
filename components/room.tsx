import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Paint } from '@/lib/people';
import { paint } from './room-paint';
import { HideButton } from './hide';

export function Screen({ room, children }: { room: Paint; children: ReactNode }) {
  return <main className="screen" style={paint(room)}>{children}</main>;
}
/** The hand-painted line where the two wall colours meet. */
export function Edge({ className = 'edge' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 390 20" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 15C60 12 118 17 180 14S310 12 390 15V20H0Z" fill="var(--dado)" />
      <path d="M0 3C70 0 140 5 212 2S330 0 390 3V8C320 6 250 9 180 7S60 6 0 8Z" fill="var(--line)" />
    </svg>
  );
}
export function Top({ back, label, help = true }: { back?: string; label?: string; help?: boolean }) {
  return (
    <div className="top">
      {back && <Link className="back" href={back}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M11.5 3L5.5 9L11.5 15" /></svg>{label}</Link>}
      {!back && <span className="display brand">Ndakumva</span>}
      <div>{help && <Link className="chip help" href="/help">Help</Link>}<HideButton /></div>
    </div>
  );
}
