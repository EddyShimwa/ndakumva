import 'server-only';
import { createHmac } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;
export const isDemo = !url;

export const hashCode = (code: string) => {
  const pepper = process.env.CARD_PEPPER ?? (isDemo ? 'demo' : '');
  if (!pepper) throw new Error('CARD_PEPPER is not set');
  return createHmac('sha256', pepper).update(code).digest('hex');
};

type Pg = { query: (q: string, v: unknown[]) => Promise<{ rows: { r: unknown }[] }> };
const g = globalThis as unknown as { demoDb?: Promise<Pg> };

// Without Supabase settings the app runs on a throwaway database in memory, with demo cards.
async function startDemo(): Promise<Pg> {
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite();
  await db.exec(await readFile(path.join(process.cwd(), 'supabase/migrations/0001_init.sql'), 'utf8'));
  const cards: [string, string][] = [['DEMA2345', 'member'], ['DEMB2345', 'member'], ['DEMC2345', 'member'], ['DEMD2345', 'member'], ['HELP2345', 'helper'], ['CARE2345', 'clinician']];
  for (const [code, role] of cards) await db.query('insert into app.cards (code_hash, role) values ($1, $2)', [hashCode(code), role]);
  return db as unknown as Pg;
}

export async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  if (isDemo) {
    const db = await (g.demoDb ??= startDemo());
    const keys = Object.keys(args);
    const res = await db.query(`select public.${name}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as r`, Object.values(args));
    return res.rows[0]?.r as T;
  }
  const res = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST', cache: 'no-store',
    headers: { apikey: key!, 'content-type': 'application/json' },
    body: JSON.stringify(args),
  });
  // Never log the arguments: they can hold someone's story.
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { message?: string }).message ?? `db_${res.status}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}
