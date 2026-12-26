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
    await env.clearDatabase(); // si el emulador sigue encendido de otra vez, quedan datos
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

  const mia = (n: string, x = {}) => ({ n, c: 'pleya|#13409f', e: '', m: '', t: serverTimestamp(), ...x }), S = 'online/salas/ABC234';
  it('una sala solo la ve quien está dentro', async () => {
    await assertFails(get(ref(db('ana'), S)));
    await assertSucceeds(set(ref(db('ana'), S + '/j/ana'), mia('ana')));
    await assertSucceeds(get(ref(db('ana'), S)));
    await assertFails(get(ref(db('luis'), S))); await assertFails(get(ref(db('luis'), 'online/salas')));
    await assertFails(set(ref(db('luis'), 'online/salas/abc/j/luis'), mia('luis'))); // código mal formado
  });
  it('cada uno escribe su ficha, con su nombre y sin pasarse de tamaño', async () => {
    await assertFails(set(ref(db('luis'), S + '/j/luis'), mia('ana')));
    await assertFails(set(ref(db('luis'), S + '/j/ana'), mia('luis')));
    await assertFails(set(ref(db('luis'), S + '/j/luis'), mia('luis', { m: 'x'.repeat(101) })));
    await assertFails(set(ref(db('luis'), S + '/j/luis'), mia('luis', { otro: 1 })));
    await assertSucceeds(set(ref(db('luis'), S + '/j/luis'), mia('luis')));
    await assertFails(remove(ref(db('luis'), S + '/j/ana'))); // no se puede echar a nadie
  });
  it('el plan lo propone quien está en la sala, a su nombre y con una hora razonable', async () => {
    const plan = (de: string, x = {}) => ({ de, k: 'carrera', q: 'casco', h: Date.now() + 20000, t: serverTimestamp(), ...x });
    await assertFails(set(ref(db('eva'), S + '/plan'), plan('eva')));
    await assertFails(set(ref(db('ana'), S + '/plan'), plan('luis')));
    await assertFails(set(ref(db('ana'), S + '/plan'), plan('ana', { h: Date.now() + 9e6 })));
    await assertFails(set(ref(db('ana'), S + '/plan'), plan('ana', { k: 'otra' })));
    await assertSucceeds(set(ref(db('ana'), S + '/plan'), plan('ana')));
    await assertFails(set(ref(db('luis'), S + '/plan'), plan('luis'))); // ni dos planes a la vez
  });

  it('en la sala: juegos de grupo permitidos, inventados no', async () => {
    const sala = 'online/salas/ABCDEF', yo = (n: string) => ({ n, c: '', e: '', m: '', t: serverTimestamp() });
    await assertSucceeds(set(ref(db('ana'), `${sala}/j/ana`), yo('ana')));
    await assertSucceeds(set(ref(db('luis'), `${sala}/j/luis`), yo('luis')));
    await assertSucceeds(set(ref(db('ana'), `${sala}/plan`), { de: 'ana', k: 'airsoft', q: 'airsoft', h: Date.now() + 12000, t: serverTimestamp() }));
    await espera(1700);
    await assertFails(set(ref(db('ana'), `${sala}/plan`), { de: 'ana', k: 'atraco', q: 'x', h: Date.now(), t: serverTimestamp() }));
    await espera(200);
    await assertSucceeds(update(ref(db('luis'), `${sala}/j/luis`), { e: `p|${Date.now()}|1200|101`, t: serverTimestamp() }));
    await espera(200); // batalla: bots, gesto y sucesos, con tope de tamaño
    await assertSucceeds(update(ref(db('luis'), `${sala}/j/luis`), { e: 'p|' + 'x'.repeat(150), b: 'x'.repeat(300), g: 'b.12.-300.44', t: serverTimestamp() }));
    await espera(200); await assertFails(update(ref(db('luis'), `${sala}/j/luis`), { b: 'x'.repeat(301), t: serverTimestamp() }));
    await assertFails(update(ref(db('luis'), `${sala}/j/luis`), { e: 'x'.repeat(161), t: serverTimestamp() }));
    await assertFails(update(ref(db('luis'), `${sala}/j/luis`), { g: 'x'.repeat(25), t: serverTimestamp() }));
    await assertSucceeds(update(ref(db('luis'), `${sala}/j/luis`), { b: null, t: serverTimestamp() }));
    await assertSucceeds(set(ref(db('ana'), `${sala}/plan`), { de: 'ana', k: 'batalla', q: 'noche.5.4.zik0zj', h: Date.now() + 12000, t: serverTimestamp() }));
  });
  it('voz: cada uno deja sus señales, nadie las de otro, y solo la sala las lee', async () => {
    const v = 'online/salas/ABCDEF/voz', s = (x: string) => ({ s: x, t: serverTimestamp() });
    await assertSucceeds(set(ref(db('ana'), `${v}/ana/ana`), s('aa11')));
    await assertSucceeds(set(ref(db('ana'), `${v}/luis/ana`), s('oferta')));
    await assertFails(set(ref(db('luis'), `${v}/luis/ana`), s('falsa')));
    await assertFails(set(ref(db('eva'), `${v}/luis/eva`), s('colada'))); // no está en la sala
    await assertFails(get(ref(db('eva'), `${v}/luis`)));
    await assertFails(set(ref(db('ana'), `${v}/luis/ana`), s('x'.repeat(9001))));
    await assertSucceeds(remove(ref(db('luis'), `${v}/luis/ana`))); // quien la recibe la puede borrar
    await assertSucceeds(remove(ref(db('ana'), `${v}/ana/ana`)));
  });
});
