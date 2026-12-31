import Link from 'next/link';
import { Edge, Screen, Top } from '@/components/room';
import { HelpChat } from '@/components/help-chat';
import { rpc } from '@/lib/db';
import { token } from '@/lib/session';
// Works for everyone, with or without a card.
export default async function Help() {
  const t = await token();
  const thread = t ? await rpc<{ clinician: boolean; body: string }[]>('help_read', { p_token: t }).catch(() => null) : null;
  return (
    <Screen room="grief">
      <Top back={thread ? '/circle' : '/'} label="Back" help={false} />
      <section className="wall"><h1 style={{ fontSize: 40 }}>Talk to someone now.</h1><p>{thread ? 'Your circle won’t see that you opened this.' : 'You don’t need a card for this.'}</p></section>
      <Edge />
      <section className="dado grow">
        <a className="call" href="tel:8015"><span className="display">Call 8015</span>Suicide prevention. Free, day and night.</a>
        <a className="call" href="tel:112"><span className="display">Call 112</span>Emergency, for you or someone else.</a>
        <p style={{ fontSize: 18 }}><strong>We cannot find you or send anyone.</strong> If you want a person to reach you, you can choose to write a number to the clinician.</p>
        {thread ? <HelpChat thread={thread} /> : <Link className="link" href="/">I have a card and want to write to a clinician</Link>}
      </section>
    </Screen>
  );
}
