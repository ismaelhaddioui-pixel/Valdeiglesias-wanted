// Vecinos de Next: avatares de Microsoft Rocketbox (MIT) con las animaciones que ya tenía el juego.
// El juego crea y mueve a cada persona como siempre; aquí solo se le cambia el cuerpo por el que más se le parece.
const T = window.THREE, DIR = 'next/gente/';
const PIEZAS = [['legs', 0, 'thigh_r'], ['legs', 1, 'thigh_l'], ['knees', 0, 'calf_r'], ['knees', 1, 'calf_l'], ['arms', 0, 'upperarm_r'], ['arms', 1, 'upperarm_l']];
const HEROE = 'Male_Adult_06'; // el protagonista siempre es el mismo: su cara no puede cambiar al comprarse una camiseta
const BOLA = new T.Sphere(new T.Vector3(0, .9, 0), 2.2);

/** Distancia entre lo que pide el juego [camiseta, piel, pantalón, pelo] y un avatar. */
export function parecido(L, C) {
  const d = (a, b) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); let s = 0; for (const k of [16, 8, 0]) s += (((x >> k) & 255) - ((y >> k) & 255)) ** 2; return s / 195075; };
  return d(L[0], C[0]) * 1 + d(L[1], C[1]) * 2.2 + d(L[2], C[2]) * .6 + d(L[3], C[3]) * .8;
}
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

export function creaGente(g, op, img) {
  const M = {}, pend = new Set(), tex = {}, hechos = new WeakMap(); let lista = null, colores = null, clips = null, hueso0 = null, t = 0, tactil = op.recorta;
  const cargador = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder), carga = new T.TextureLoader();
  const pide = async (f) => { const r = await fetch(DIR + f); if (!r.ok) throw new Error(f + ': ' + r.status); return r.json(); };
  Promise.all([pide('lista.json'), pide('colores.json'), cargador.loadAsync('gente/hombre-sudadera.glb'), cargador.loadAsync(DIR + 'clips.glb')]).then(([l, c, glb, mas]) => {
    lista = l; colores = c; hueso0 = glb.scene.getObjectByName('pelvis').getWorldPosition(new T.Vector3()).y;
    // de las animaciones solo hacen falta los giros y el vaivén de la cadera: el largo de los huesos es el de cada avatar
    clips = [...glb.animations, ...mas.animations].map((a) => new T.AnimationClip(a.name, a.duration, a.tracks.filter((k) => k.name.endsWith('.quaternion') || k.name === 'pelvis.position' || k.name === 'Root.position')));
  }).catch((e) => console.error('Next, vecinos: ' + e.message));

  // en el móvil las texturas se reducen al llegar: a ese tamaño de pantalla no se nota y ocupan cuatro veces menos memoria
  const cargaM = (url, lado) => { const t = new T.Texture(); t.flipY = false; fetch(url).then((r) => r.blob()).then((b) => createImageBitmap(b)).then((im) => { const k = Math.min(1, lado / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').setTransform(1, 0, 0, -1, 0, c.height); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); im.close(); t.image = c; t.needsUpdate = true; }).catch((e) => console.warn('Next: textura', url, e.message)); return t; };
  const textura = (n, capa, srgb) => { const k = n + '-' + capa; return tex[k] ??= Object.assign(tactil ? cargaM(`${DIR}${k}.webp`, /body|head/.test(n) ? 512 : 256) : carga.load(`${DIR}${k}.webp`), { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: 4, colorSpace: srgb ? T.SRGBColorSpace : T.NoColorSpace }); };
  function material(n, tipo) {
    const fino = tipo === 'opacity' || tipo === 'glasses', con = tipo === 'body' || tipo === 'head', map = textura(`${n}-${tipo}`, 'c', true);
    if (tactil) return new T.MeshLambertMaterial({ map, alphaTest: fino ? .4 : 0, side: fino ? T.DoubleSide : T.FrontSide });
    return new T.MeshStandardMaterial({ map, normalMap: con ? textura(`${n}-${tipo}`, 'n', false) : null, roughness: tipo === 'head' ? .58 : tipo === 'body' ? .82 : .6, metalness: 0, envMapIntensity: .8, alphaTest: fino ? .4 : 0, side: fino ? T.DoubleSide : T.FrontSide });
  }
  // los de la cripta: la misma ropa, pero con años de tierra encima y la piel sin sangre
  const verdes = new Map(), difunto = (m) => { if (!verdes.has(m)) { const c = m.clone(); c.color.set('#7f9168'); c.emissive?.set('#0c1408'); verdes.set(m, c); } return verdes.get(m); };
  function modelo(n) {
    if (M[n] || pend.has(n)) return M[n]; pend.add(n);
    cargador.load(`${DIR}${n}.glb`, (glb) => {
      const root = glb.scene; root.updateMatrixWorld(true); let pel = null;
      root.traverse((o) => { if (o.isSkinnedMesh) o.material = material(n, o.name.replace(/_\d+$/, '')); if (o.name === 'pelvis') pel = o; });
      const alto = pel.getWorldPosition(new T.Vector3()).y / hueso0;
      const suyos = clips.map((c) => { const k = c.clone(); for (const tr of k.tracks) if (tr.name === 'pelvis.position') tr.values = tr.values.map((v) => v * alto); return k; });
      const ya = () => { M[n] = { root, porNombre: Object.fromEntries(suyos.map((c) => [c.name, c])) }; }; img.calienta(root, g.camera || new T.PerspectiveCamera()).then(ya, ya);
    }, undefined, (e) => console.warn('Next, vecino no disponible', n, e));
    return null;
  }
  function elige(ud) {
    const L = ud.look.map((c) => typeof c === 'string' ? (c.length === 4 ? '#' + [...c.slice(1)].map((x) => x + x).join('') : c) : c), o = L[4] || {}, sexo = o.belt ? 'p' : /^mujer/.test(ud.sk.name || '') ? 'm' : 'h'; // sk.name es el tipo que ya le había tocado en el juego
    if (o.avatar in lista) return o.avatar;
    const de = Object.keys(lista).filter((n) => lista[n] === sexo && n !== HEROE).map((n) => [parecido(L, colores[n]), n]).sort((a, b) => a[0] - b[0]);
    // entre los que más se le parecen, siempre el mismo para la misma persona
    return de[hash(L.slice(0, 4).join('')) % Math.min(3, de.length)][1];
  }
  // devuelve el cuerpo de siempre: el juego lo vuelve a montar solo
  function desviste(gr) { const sk = gr.userData.sk; gr.remove(sk.root); sk.root.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); sk.root = null; sk.on = false; sk.clips = null; sk.nxN = null; hechos.delete(gr); }
  // de lejos no se distinguen pestañas ni gafas, y más allá ni la persona: cada pieza que se quita es una orden de dibujo menos
  function lejania(gr, cam) {
    const sk = gr.userData.sk; if (!sk.root || gr === g.player.g || g.cine) { if (sk.nxL) { sk.nxL = 0; sk.root?.traverse((o) => { if (o.isSkinnedMesh) { o.layers.mask = 1; o.castShadow = true; } }); } return; }
    const e = gr.matrixWorld.elements, d = Math.hypot(e[12] - cam.position.x, e[14] - cam.position.z) / (op.vista ?? 1), lim = { minimo: 42, bajo: 85, medio: 130, alto: 210, ultra: 260 }[op.nivel], n = d > lim ? 3 : d > 32 ? 2 : d > (op.directo ? 5 : 13) ? 1 : 0; if (n === sk.nxL && sk.nxR === sk.root) return; sk.nxL = n; sk.nxR = sk.root;
    sk.root.traverse((o) => { if (o.isSkinnedMesh) { o.layers.mask = n === 3 || (n && /opacity|glasses|lash/i.test(o.name)) ? 0 : 1; o.castShadow = n < 2; } });
  }
  const quiere = (gr) => op.vecinos && (op.heroe || gr !== g.player.g);
  function viste(gr) {
    const ud = gr.userData, sk = ud.sk, n = gr === g.player.g ? prota : ud.heroe ? HEROE : elige(ud), m = modelo(n); if (!m) return; if (gr === g.player.g) puesto = n;
    const root = T.SkeletonUtils.clone(m.root), bones = {}; root.traverse((o) => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = true; o.boundingSphere = BOLA; if (ud.muerto) o.material = difunto(o.material); } });
    const mixer = new T.AnimationMixer(root), act = {}; for (const n of ['Idle', 'Walk', 'Jog', 'Punch_Right', 'Sit', 'Drive']) { act[n] = mixer.clipAction(m.porNombre[n]); act[n].play(); act[n].weight = 0; } // el resto se prepara la primera vez que hace falta
    act.Idle.weight = 1; mixer.update(0);
    if (sk.root) { gr.remove(sk.root); sk.root.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); }
    Object.assign(sk, { root, mixer, act, nxN: n, clips: m.porNombre, bones, idle: sk.idle ?? Math.random() * 2, map: PIEZAS.map(([k, i, h]) => [ud[k][i], bones[h]]) });
    hechos.set(gr, root); if (sk.on) gr.add(root);
  }
  let prota = HEROE, puesto = null;
  return {
    M, viste, modelo: (n) => clips ? modelo(n) : null, cual: (ud) => lista ? elige(ud) : null, hay: (n) => !!lista?.[n], get prota() { return prota; }, set prota(n) { prota = n; }, get puesto() { return puesto; },
    antes(dt, cam) {
      if (!clips || (t -= dt) > 0) return; t = .15;
      let n = 0;
      // cada persona cuelga de la escena (o de un coche); se viste solo a las que están cerca y de pocas en pocas
      const mira = (o) => { const sk = o.userData.sk; if (sk) { lejania(o, cam); if (n > 3) return; const suyo = !!sk.root && hechos.get(o) === sk.root; if (suyo && !quiere(o)) desviste(o); else if (sk.on && (!suyo || (o === g.player.g && puesto !== prota)) && o.userData.look && quiere(o)) { viste(o); n++; } return; } if (o.isGroup || o.userData.conGente) for (const c of o.children) mira(c); };
      for (const o of g.scene.children) if (o.visible && (o.isGroup || o.children.length)) mira(o);
    },
  };
}
