import Link from 'next/link';
import { DoorForm } from '@/components/door-form';
import { Edge, Screen, Top } from '@/components/room';
import { isDemo } from '@/lib/db';

export default function Door() {
  return (
    <Screen room="door">
      <Top help={false} />
      <div className="entry">
        <Edge className="line" />
        <h1>Come in. We won’t ask who you are.</h1>
        <div className="doorbox">
          <p className="say">No name. No phone number. The code on your card opens your room.</p>
          <div className="doorway"><img src="/doors/host.svg" alt="A woman in the open doorway, waving you in" width={136} height={320} /></div>
          <svg className="leaf" viewBox="0 0 26 350" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0L26 16V350L0 336Z" fill="#2C58A8" />
            <path d="M13 26L21 96L13 166L5 96ZM13 190L21 258L13 326L5 258Z" fill="none" stroke="#DCE7F2" strokeWidth="3" strokeLinejoin="round" />
            <path d="M18 168h7v18h-7Z" fill="#F2C230" />
          </svg>
        </div>
      </div>
      <section className="dado floor grow" style={{ gap: 12 }}>
        <DoorForm />
        <div className="between"><Link className="link" href="/help">I need help now</Link><Link className="link" href="/no-card">I have no card</Link></div>
        {isDemo && <p style={{ fontSize: 15 }}>Test version. Use DEMA 2345, DEMB, DEMC or DEMD 2345. Don’t write anything true here.</p>}
      </section>
    </Screen>
  );
}
