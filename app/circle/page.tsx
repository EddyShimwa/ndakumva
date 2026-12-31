import { Circle, type CircleData } from '@/components/circle';
import { Screen, Top } from '@/components/room';
import { paintOf } from '@/lib/people';
import { call, member } from '@/lib/session';
export default async function CirclePage() {
  const me = await member('face');
  const data = await call<CircleData>('circle');
  return <Screen room={paintOf(me.room)}><Top /><Circle first={data} story={me.story?.status ?? null} unread={me.unread} /></Screen>;
}
