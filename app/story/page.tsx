import { redirect } from 'next/navigation';
import { Screen, Top } from '@/components/room';
import { Teller } from '@/components/teller';
import { paintOf } from '@/lib/people';
import { member } from '@/lib/session';
export default async function Story() {
  const me = await member('face');
  if (me.story && me.story.status !== 'unclear') redirect('/check');
  return <Screen room={paintOf(me.room)}><Top back="/circle" label="My circle" /><Teller face={me.face!} unclear={me.story?.status === 'unclear'} /></Screen>;
}
