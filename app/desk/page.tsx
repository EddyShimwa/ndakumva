import { Desk, type DeskData } from '@/components/desk';
import { call } from '@/lib/session';
export default async function DeskPage() { return <Desk data={await call<DeskData>('desk')} />; }
