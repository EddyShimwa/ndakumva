import Link from 'next/link';
import { Edge, Screen, Top } from '@/components/room';
import { member } from '@/lib/session';
export default async function Promise_() {
  await member('card');
  return (
    <Screen room="door">
      <Top back="/" label="Back" />
      <section className="wall grow">
        <div className="sheet">
          <h1 style={{ fontSize: 34 }}>Read this before you sit down.</h1>
          <p><strong>Your circle</strong> never learns your name and never hears your voice.</p>
          <p><strong>One trained person</strong> hears your story with your voice disguised, then writes it down. A disguise can fail. Typing is safer.</p>
          <p><strong>Someone could still recognise</strong> the story itself, so leave out names and places.</p>
        </div>
      </section>
      <Edge />
      <section className="dado">
        <p style={{ fontSize: 19 }}><strong>We cannot find you.</strong> If you are in danger, press Help. It is at the top of every page.</p>
        <Link className="btn" href="/rooms">I understand</Link>
      </section>
    </Screen>
  );
}
