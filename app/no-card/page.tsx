import { Edge, Screen, Top } from '@/components/room';
export default function NoCard() {
  return (
    <Screen room="door">
      <Top back="/" label="Back" />
      <section className="wall grow"><h1>Cards are handed out in person.</h1><p>Universities, clinics and employers keep a pile of them. Take one. Nobody writes down that you did.</p><p>Lost yours? Take another. You’ll start in a new circle.</p></section>
      <Edge /><section className="dado"><p>The cards aren’t being given out yet. This is a test version.</p></section>
    </Screen>
  );
}
