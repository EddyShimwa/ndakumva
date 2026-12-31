import { redirect } from 'next/navigation';
import { Screen, Top } from '@/components/room';
import { RoomPicker } from '@/components/pickers';
import { call, member } from '@/lib/session';
export default async function Rooms() {
  const me = await member('card');
  if (me.room) redirect(me.face ? '/circle' : '/face');
  const rooms = await call<{ slug: string; name: string; meets: string; free: number }[]>('list_rooms');
  return (
    <Screen room="door">
      <Top back="/promise" label="Back" />
      <section className="wall" style={{ paddingTop: 14, gap: 6 }}><h1 style={{ fontSize: 34 }}>Which door is yours?</h1><p>Same room, same people, once a week. You can’t change rooms later.</p></section>
      <RoomPicker rooms={rooms} />
    </Screen>
  );
}
