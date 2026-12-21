// Reglas de Firestore (nube/firestore.rules). Necesita el emulador: npm run test:rules
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { addDoc, collection, deleteDoc, doc, getDocs, limit, orderBy, query, setDoc } from 'firebase/firestore';

const aviso = () => ({ tipo: 'js', msg: 'x is not defined', pila: 'game.js:1', estado: '{}', ua: 'prueba', disp: 'a1', sesion: 'b2', version: 'vw-v15', ts: Date.now() });

describe.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)('reglas de la nube', () => {
  let env: RulesTestEnvironment;
  beforeAll(async () => {
    env = await initializeTestEnvironment({ projectId: 'demo-valdeiglesias-wanted', firestore: { rules: readFileSync('nube/firestore.rules', 'utf8') } });
    await env.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), 'admins/said'), { si: true });
      await setDoc(doc(c.firestore(), 'errores/uno'), aviso());
    });
  });
  afterAll(async () => { await env?.cleanup(); });

  it('cualquiera puede mandar un error bien formado', async () => {
    await assertSucceeds(addDoc(collection(env.unauthenticatedContext().firestore(), 'errores'), aviso()));
  });
  it('no se aceptan errores con otro formato, enormes o con fecha rara', async () => {
    const c = collection(env.unauthenticatedContext().firestore(), 'errores');
    await assertFails(addDoc(c, { ...aviso(), extra: 1 }));
    await assertFails(addDoc(c, { ...aviso(), tipo: 'otro' }));
    await assertFails(addDoc(c, { ...aviso(), msg: 'x'.repeat(501) }));
    await assertFails(addDoc(c, { ...aviso(), ts: 5 }));
  });
  it('solo un administrador los lee y los borra', async () => {
    const q = (uid: string) => { const db = env.authenticatedContext(uid).firestore(); return { db, q: query(collection(db, 'errores'), orderBy('ts', 'desc'), limit(300)) }; };
    await assertFails(getDocs(q('otro').q));
    await assertFails(deleteDoc(doc(q('otro').db, 'errores/uno')));
    await assertFails(setDoc(doc(q('otro').db, 'admins/otro'), { si: true }));
    await assertSucceeds(getDocs(q('said').q));
    await assertSucceeds(deleteDoc(doc(q('said').db, 'errores/uno')));
  });
  it('cada uno sigue guardando solo su partida', async () => {
    const db = env.authenticatedContext('ana').firestore(), p = { json: '{}', ts: 1, name: 'ana' };
    await assertSucceeds(setDoc(doc(db, 'partidas/ana'), p));
    await assertFails(setDoc(doc(db, 'partidas/otro'), p));
  });
});
