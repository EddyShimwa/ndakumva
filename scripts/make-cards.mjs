// node scripts/make-cards.mjs 20 [member|helper|clinician]
// Prints card codes to give out, and the SQL that registers them. Only the scrambled form is stored.
import { createHmac, randomInt } from 'node:crypto';
const [count = '10', role = 'member'] = process.argv.slice(2);
const pepper = process.env.CARD_PEPPER;
if (!pepper) { console.error('Set CARD_PEPPER to the same value the app uses.'); process.exit(1); }
if (!['member', 'helper', 'clinician'].includes(role)) { console.error('Unknown role'); process.exit(1); }
const letters = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const codes = Array.from({ length: Number(count) }, () => Array.from({ length: 8 }, () => letters[randomInt(letters.length)]).join(''));
console.log(codes.map((c) => c.slice(0, 4) + ' ' + c.slice(4)).join('\n'));
console.log('\ninsert into app.cards (code_hash, role) values\n' + codes.map((c) => `  ('${createHmac('sha256', pepper).update(c).digest('hex')}', '${role}')`).join(',\n') + ';');
