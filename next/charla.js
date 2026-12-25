// Hablar de verdad: quien habla te mira, gesticula y la cámara se acerca; y se puede hablar con cualquiera por la calle.
const T = window.THREE, azar = (a) => a[Math.random() * a.length | 0];
const SALUDO = ['Buenas. ¿Qué tal todo?', '¡Hombre! ¿Tú no eres el del coche rojo? Ah, no, perdona.', 'Buenas tardes. Aquí, dando una vuelta.', 'Hola, guapo. ¿Has visto qué día hace?', '¿Qué pasa, máquina?', 'Dime, pero rápido, que se me quema el cocido.'];
// cosas ciertas del pueblo: nada de esto es inventado
const PUEBLO = ['El castillo de la Coracera es del siglo quince. Lo mandó levantar don Álvaro de Luna, que era de los que mandaban.', 'Si te gusta el agua, el pantano de San Juan está a un paso. En verano no cabe un alfiler.', 'Aquí se hace buen vino. Garnacha y albillo, con denominación de Vinos de Madrid.', 'El monasterio está en Pelayos, siguiendo la carretera. Lo llevaron los monjes del Císter.', 'Dicen que en los Toros de Guisando juraron heredera a Isabel la Católica. Está ahí al lado, en El Tiemblo.', 'En la sierra tienes pinar para aburrirte. Llévate agua.'];
const RUMOR = ['En el gimnasio hay un tal Chema que entrena boxeo. Dicen que está montando una velada.', 'Dámaso, el del taller, te deja el coche que no lo reconoce ni tu madre.', 'Por la noche se juntan a correr con los coches cerca de lo de Dámaso. Yo no te he dicho nada.', 'La Guardia Civil está hoy muy fina con los controles. Ándate con ojo.'];
const ENFADO = ['¿Qué has dicho? ¡Ven aquí si tienes lo que hay que tener!', '¡A mí no me hablas así, chaval!', 'Mira, te vas a enterar.'], MIEDO = ['¡Oye, déjame en paz!', '¡Que llamo a la Guardia Civil!', 'Madre mía, cómo está la gente…'], ELLA = ['Buenas. ¿Buscas a alguien?', 'Hola. Vengo de la plaza, está todo lleno.', 'Dime, dime, que no muerdo.'];

export function creaCharla(g, op, pelea) {
  let con = null, habla = 0, plano = 0, visto = 0; const caja = document.getElementById('dlg'), V = new T.Vector3();
  const cerca = () => {
    const p = g.player; if (!op.charla || g.S.inside || p.car || g.S.wanted > 0 || p.ocupado) return null; let m = null, md = 2.3;
    for (const c of g.cars) if (Math.hypot(c.x - p.x, c.z - p.z) < 4.2) return null; // junto a un coche, el botón es para subir
    for (const q of g.peds) { if (q.st === 'down' || q.st === 'flee' || q.lazy > .5 || !q.g?.visible) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < md) { md = d; m = q; } }
    return m && { label: 'Hablar con un vecino', short: 'HABLAR', act: () => conPeaton(m) };
  };
  function conPeaton(q) {
    const ella = /^mujer/.test(q.g.userData.sk?.name || '') || !!q.g.userData.look?.[4]?.mujer, nombre = ella ? 'Vecina' : 'Vecino', dice = (t, o) => { g.dlgText(nombre, t); g.setOpts(o ?? menu()); if (con) con.sin = false; };
    const menu = () => [['¿Qué se cuece por el pueblo?', () => dice(azar(RUMOR))], ['Cuéntame algo de San Martín', () => dice(azar(PUEBLO))], ['Insultar', () => { const pelea1 = !ella && Math.random() < .6; dice(azar(pelea1 ? ENFADO : MIEDO), [[pelea1 ? 'Venga, valiente' : 'Bah', () => { g.closeDlg(); if (pelea1) pelea.calleja(q, nombre, (ok) => { if (ok) { g.knock(q, { vx: Math.sin(g.player.yaw) * 3, vz: Math.cos(g.player.yaw) * 3 }, 3); g.crime(1); g.hint('El vecino se queda en el suelo. Mejor no te quedes aquí.', 3); } else { q.st = 'walk'; g.hint('Te ha dado para el pelo. En el gimnasio enseñan a pelear.', 3.5); } }); else { q.st = 'flee'; q.vx = q.x - g.player.x; q.vz = q.z - g.player.z; q.tm = 4; } }], ['Perdona, era broma', () => g.closeDlg()]]); }], ['Adiós', () => g.closeDlg()]];
    con = { q, g: q.g, x: q.x, z: q.z, ped: true }; g.openDialog({ name: nombre, text: azar(ella ? ELLA : SALUDO), opts: menu() }); habla = 2.4;
  }
  return {
    cerca,
    abre(o) { // o puede ser un personaje del juego o un cuadro de texto: en ese caso, quien esté delante
      if (con?.ped || !op.charla) return; const p = g.player; let m = o.g ? o : null, d = 3.4; if (!m) for (const q of [...g.CHARS, ...g.inNPC]) { if (!q.g || (q.room || null) !== (g.S.inside || null) || q.hidden) continue; const e = Math.hypot(q.x - p.x, q.z - p.z); if (e < d) { d = e; m = q; } }
      con = m && m.g?.userData?.look ? { q: m, g: m.g, x: m.x, z: m.z } : null; visto = 0;
    },
    dice(t) { habla = Math.min(6, .9 + t.length * .045); if (con) con.gesto = /\?$/.test(t) ? 'Brazos' : /^(No|Ni|Nada)\b/.test(t) ? 'No' : /^(Sí|Claro|Vale|Eso)\b/.test(t) ? 'Si' : 'Hablar'; },
    get con() { return con; },
    antes(dt) {
      if (!con) { return; } const p = g.player, c = con, q = c.q;
      if (!caja.classList.contains('on') || p.car || g.cine) { if (c.g.userData.accion?.mio) c.g.userData.accion = null; if (p.g.userData.accion?.mio) p.g.userData.accion = null; con = null; return; }
      habla -= dt; if (c.ped) { q.x = c.x; q.z = c.z; q.vx = q.vz = 0; } else { c.x = q.x; c.z = q.z; } const a = Math.atan2(c.x - p.x, c.z - p.z), gira = (de, k) => de + Math.atan2(Math.sin(k - de), Math.cos(k - de)) * (1 - Math.exp(-dt * 7)); p.yaw = gira(p.yaw, a); p.g.rotation.y = p.yaw;
      const quieto = q.sit === undefined && !q.dance && !q.moto; if (quieto) { q.yaw = gira(q.yaw ?? c.g.rotation.y, a + Math.PI); c.g.rotation.y = q.yaw; if (c.ped) c.g.position.set(c.x, g.hgt(c.x, c.z) + .08, c.z); const n = habla > 0 ? c.gesto ?? 'Hablar' : 'Idle'; if (c.g.userData.accion?.n !== n) c.g.userData.accion = { n, bucle: true, v: 1, t: 0, mio: true }; }
      if (p.g.userData.accion?.n !== 'Idle') p.g.userData.accion = { n: 'Idle', bucle: true, mio: true };
    },
    camara(cam, dt) { // plano por encima del hombro, sin atravesar paredes: si hay poco sitio, se queda la del juego
      if (!con || !op.charla) return; const p = g.player, dx = con.x - p.x, dz = con.z - p.z, d = Math.hypot(dx, dz); if (d < .5 || d > 4 || con.q.moto) return; const ux = dx / d, uz = dz / d, y = p.g.position.y, alto = innerWidth < innerHeight, at = alto ? 1.3 : .75, la = alto ? .5 : .62;
      V.set(p.x - ux * at - uz * la, y + 1.72, p.z - uz * at + ux * la); plano = Math.min(1, visto += dt * 2.2); const k = plano * plano * (3 - 2 * plano); cam.position.lerp(V, k); const q0 = cam.quaternion.clone(); cam.lookAt(con.x - uz * (alto ? 0 : .25), con.g.position.y + (con.q.sit !== undefined ? 1.2 : alto ? 1.2 : 1.42), con.z + ux * (alto ? 0 : .25)); cam.rotateX(-(alto ? .3 : .24)); cam.quaternion.slerpQuaternions(q0, cam.quaternion.clone(), k); // las caras, por encima del cuadro de texto
      cam.updateMatrixWorld();
    },
  };
}
