import { redirect } from 'next/navigation';
import { Edge, Screen, Top } from '@/components/room';
import { FacePicker } from '@/components/pickers';
import { paintOf } from '@/lib/people';
import { call, member } from '@/lib/session';
export default async function Face() {
  const me = await member('room');
  if (me.face) redirect('/circle');
  const taken = await call<string[]>('taken_faces');
  return (
    <Screen room={paintOf(me.room)}>
      <Top />
      <section className="wall"><h1>Borrow a face.</h1><p>Pick one that doesn’t look like you. It’s all the others will see.</p></section>
      <Edge /><FacePicker taken={taken} />
    </Screen>
  );
}
