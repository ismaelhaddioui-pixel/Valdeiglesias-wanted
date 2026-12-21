// Reglas del online (nube/database.rules.json). Necesita el emulador: npm run test:rules
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { get, ref, remove, serverTimestamp, set, update } from 'firebase/database';

const mail = (u: string) => u + '@jugadores.valdeiglesias-wanted.firebaseapp.com';
const ficha = (n: string) => ({ n, l: '#fff|#000|#111', p: '1,2,0', v: '', t: serverTimestamp() });
const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

describe.skipIf(!process.env.FIREBASE_DATABASE_EMULATOR_HOST)('reglas del online', () => {
  let env: RulesTestEnvironment;
  beforeAll(async () => {
    env = await initializeTestEnvironment({ projectId: 'demo-valdeiglesias-wanted', database: { rules: readFileSync('nube/database.rules.json', 'utf8') } });
    await env.withSecurityRulesDisabled(async (c) => { await set(ref(c.database(), 'online/pueblo/j/viejo'), { n: 'viejo', l: '', p: '0,0,0', v: '', t: 1 }); });
  });
  afterAll(async () => { await env?.cleanup(); });
  const db = (uid: string, u = uid) => env.authenticatedContext(uid, { email: mail(u) }).database();

  it('cada uno escribe su ficha con el nombre de su cuenta', async () => {
    await assertSucceeds(set(ref(db('ana'), 'online/pueblo/j/ana'), ficha('ana')));
    await assertFails(set(ref(db('ana'), 'online/pueblo/j/ana'), ficha('pepe'))); // no puede hacerse pasar por otro
    await assertFails(set(ref(db('ana'), 'online/pueblo/j/luis'), ficha('ana'))); // ni escribir la de otro
  });
  it('solo con el formato y tamaño de siempre', async () => {
    await espera(200);
    await assertFails(set(ref(db('ana'), 'online/pueblo/j/ana'), { ...ficha('ana'), x: 1 }));
    await assertFails(set(ref(db('ana'), 'online/pueblo/j/ana'), { ...ficha('ana'), p: 'x'.repeat(61) }));
    await assertFails(set(ref(db('ana'), 'online/pueblo/j/ana'), { ...ficha('ana'), t: 5 }));
    await assertFails(set(ref(db('ana'), 'otra/cosa'), 1));
  });
  it('no deja escribir más de unas 6 veces por segundo', async () => {
    await espera(200);
    await assertSucceeds(update(ref(db('ana'), 'online/pueblo/j/ana'), { p: '2,2,0', t: serverTimestamp() }));
    await assertFails(update(ref(db('ana'), 'online/pueblo/j/ana'), { p: '3,2,0', t: serverTimestamp() }));
  });
  it('leer solo con cuenta, y borrar fichas viejas de otros', async () => {
    await assertFails(get(ref(env.unauthenticatedContext().database(), 'online/pueblo/j')));
    await assertSucceeds(get(ref(db('luis'), 'online/pueblo/j')));
    await assertFails(remove(ref(db('luis'), 'online/pueblo/j/ana')));
    await assertSucceeds(remove(ref(db('luis'), 'online/pueblo/j/viejo')));
  });
});
