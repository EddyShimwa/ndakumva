import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DropStory, Review } from '@/components/review';
import { Edge, Screen, Top } from '@/components/room';
import { paintOf } from '@/lib/people';
import { member } from '@/lib/session';
export default async function Check() {
  const me = await member('face');
  if (!me.story || me.story.status === 'unclear') redirect('/story');
  const s = me.story;
  return (
    <Screen room={paintOf(me.room)}>
      <Top back="/circle" label="My circle" />
      {s.status === 'review' ? <Review words={s.clean ?? ''} /> : (
        <>
          <section className="wall grow">
            {s.status === 'waiting' && <><h1>Your story is with a helper.</h1><p>They’ll write it without names or places. Then it comes back here, and nothing is shared until you say yes.</p><p>If you never answer, we delete it after seven days.</p></>}
            {s.status === 'ready' && <><h1>Your story is ready.</h1><p>Your recording is deleted. The circle will hear only these words, and we won’t say when yours comes up.</p><p className="sheet" style={{ fontSize: 18 }}>{s.clean}</p></>}
            {s.status === 'telling' && <><h1>The circle is listening.</h1><p>When it ends, your words are deleted.</p></>}
          </section>
          <Edge /><section className="dado"><Link className="btn" href="/circle">Go to my circle</Link>{s.status !== 'telling' && <DropStory light />}</section>
        </>
      )}
    </Screen>
  );
}
