// Chat de voz de la sala: cada pareja se conecta directa entre sí (WebRTC); la base de datos solo sirve para presentarse. Sin servidor
// propio de voz: gratis, pero si las dos redes son muy cerradas puede no conectar, y se dice.
const D = globalThis.document, HIELO = [{ urls: 'stun:stun.l.google.com:19302' }], CADA = 700;
/** De dos, llama siempre el mismo: el de identificador menor. */
export const llama = (yo, el) => yo < el;
/** Lo que llega de fuera se comprueba: solo ofertas y respuestas con forma de oferta y respuesta. */
export function leeSenal(t) { try { const q = JSON.parse(t); return q && (q.k === 'offer' || q.k === 'answer') && typeof q.d === 'string' && q.d.startsWith('v=0') && q.d.length < 8000 && typeof q.a === 'string' && typeof q.b === 'string' ? q : null; } catch { return null; } }

/** iPhone: como juego suena aunque el interruptor esté en silencio; con la voz abierta hay que dejarle el micrófono. */
export const sesion = (voz) => { try { if (navigator.audioSession) navigator.audioSession.type = voz ? 'play-and-record' : 'playback'; } catch { /* sin eso, suena como siempre */ } };
export function creaVoz(g, op, salas, { RTC = globalThis.RTCPeerConnection, micro = (c) => navigator.mediaDevices.getUserMedia(c) } = {}) {
  const P = new Map(), H = D.createElement('div'), st = D.createElement('style'); let on = false, mudo = false, mic = null, ses = '', t = 0, error = '', cambio = null, medidor = null, sala = null;
  st.textContent = '#nxVo{position:fixed;left:max(14px,env(safe-area-inset-left));top:calc(max(12px,env(safe-area-inset-top)) + 8px);z-index:9;display:none;color:#fff;font:700 17px/1.3 "Barlow Condensed","Arial Narrow",sans-serif;text-shadow:0 1px 3px #000,0 0 4px #000}#nxVo.on{display:block}#nxVo button{min-height:44px;padding:0 14px;border:0;background:#000a;color:#fff;font:inherit}#nxVo button.no{color:#ff8a78}#nxVo span{display:block;opacity:.7}#nxVo span.si{opacity:1;color:#7dff8a}'; D.head.append(st); H.id = 'nxVo'; H.innerHTML = '<button></button><div></div>'; D.body.append(H); H.firstChild.onclick = () => calla();
  const nuevaSes = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('');
  const envia = (el, s) => salas.senal(`/voz/${el}/${salas.yo}`, 'PUT', { s, t: { '.sv': 'timestamp' } });
  const oye = (flujo) => { try { const A = g.AC; if (!A) return null; const a = A.createAnalyser(); a.fftSize = 256; A.createMediaStreamSource(flujo).connect(a); return { a, d: new Uint8Array(128) }; } catch { return null; } }, nivel = (m) => { if (!m) return 0; m.a.getByteFrequencyData(m.d); let s = 0; for (let i = 2; i < 40; i++) s += m.d[i]; return s / 38; };
  function quita(id) { const q = P.get(id); if (!q) return; P.delete(id); q.pc.close(); q.au.srcObject = null; q.au.remove(); }
  function par(id, el) {
    quita(id); const pc = new RTC({ iceServers: HIELO }), au = D.createElement('audio'), q = { pc, au, el, estado: 'conectando', t: 0, m: null }; au.autoplay = true; au.setAttribute('playsinline', ''); D.body.append(au); P.set(id, q); for (const p of mic.getTracks()) pc.addTrack(p, mic); pc.ontrack = (e) => { au.srcObject = e.streams[0]; au.play?.().catch(() => { }); q.m = oye(e.streams[0]); };
    pc.onconnectionstatechange = () => { q.estado = { connected: 'dentro', failed: 'fallo', disconnected: 'corte' }[pc.connectionState] ?? 'conectando'; pinta(); }; return q;
  }
  const listo = (pc) => new Promise((ok) => { if (pc.iceGatheringState === 'complete') return ok(); const f = setTimeout(ok, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(f); ok(); } }); });
  async function propon(id, el) { const q = par(id, el); try { await q.pc.setLocalDescription(await q.pc.createOffer()); await listo(q.pc); if (P.get(id) === q) await envia(id, JSON.stringify({ k: 'offer', a: ses, b: el, d: q.pc.localDescription.sdp })); } catch (e) { if (P.get(id) === q) { quita(id); falla(e); } } }
  async function contesta(id, s) { const q = par(id, s.a); q.de = s.d; try { await q.pc.setRemoteDescription({ type: 'offer', sdp: s.d }); await q.pc.setLocalDescription(await q.pc.createAnswer()); await listo(q.pc); if (P.get(id) === q) await envia(id, JSON.stringify({ k: 'answer', a: ses, b: s.a, d: q.pc.localDescription.sdp })); } catch (e) { if (P.get(id) === q) { quita(id); falla(e); } } }
  const falla = (e) => { if (e?.status === 401 || e?.status === 403) { error = 'El servidor todavía no deja usar la voz: hay que activar las reglas nuevas del online.'; cuelga(); } };
  async function entra() {
    error = ''; if (salas.estado !== 'dentro') { error = 'Entra antes en una sala.'; return aviso(); } if (!RTC || !globalThis.navigator?.mediaDevices) { error = 'Aquí no se puede usar el micrófono. Abre el juego en el navegador o en la app.'; return aviso(); }
    try { sesion(true); mic = await micro({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); } catch (e) { error = e?.name === 'NotFoundError' ? 'No se encuentra ningún micrófono.' : 'Sin permiso de micrófono no hay voz. Dale permiso y vuelve a probar.'; return aviso(); }
    ses = nuevaSes(); sala = salas.codigo; on = true; mudo = false; medidor = oye(mic); try { await envia(salas.yo, ses); } catch (e) { falla(e); if (on) { error = 'Sin conexión con la sala.'; cuelga(); } } pinta(); aviso();
  }
  const aviso = () => { if (error) g.hint(error, 3.4); cambio?.(); };
  function cuelga() { if (!on) return aviso(); on = false; for (const id of [...P.keys()]) quita(id); for (const p of mic?.getTracks() ?? []) p.stop(); mic = null; sesion(false); if (salas.codigo === sala && sala) { const y = salas.yo, V = salas.voz ?? {}; for (const id of new Set([y, ...Object.keys(V[y] ?? {})])) salas.senal(`/voz/${y}/${id}`, 'DELETE').catch(() => { }); } pinta(); aviso(); }
  function calla(v = !mudo) { mudo = v; for (const p of mic?.getAudioTracks() ?? []) p.enabled = !mudo; g.uiSnd?.('click'); pinta(); cambio?.(); }
  function pinta() { H.classList.toggle('on', on); if (!on) return; const b = H.firstChild; b.textContent = mudo ? 'Micro apagado' : 'Micro abierto'; b.className = mudo ? 'no' : ''; const L = [...P].map(([id, q]) => [salas.gente.find((o) => o.id === id)?.n ?? 'Amigo', q]); H.lastChild.replaceChildren(...(L.length ? L : [['Esperando a que alguien entre', null]]).map(([n, q]) => { const s = D.createElement('span'); s.textContent = !q ? n : { dentro: n, conectando: `${n}: conectando…`, corte: `${n}: se corta`, fallo: `${n}: su red no deja conectar` }[q.estado]; if (q?.habla) s.className = 'si'; return s; })); }
  return {
    entra, cuelga, calla, get on() { return on; }, get mudo() { return mudo; }, get error() { return error; }, get pares() { return P; }, alCambiar(f) { cambio = f; },
    antes(dt) {
      if (!on || !(dt > 0) || (t -= Math.max(dt, .016)) > 0) return; t = CADA / 1000; if (salas.codigo !== sala) return cuelga(); if (salas.estado !== 'dentro') return; const V = salas.voz ?? {}, yo = salas.yo, vivos = new Set(salas.gente.map((q) => q.id));
      for (const id of P.keys()) if (!vivos.has(id) || !V[id]?.[id]) quita(id);
      for (const id of vivos) { if (id === yo) continue; const el = V[id]?.[id]?.s; if (typeof el !== 'string') continue; const q = P.get(id), s = leeSenal(V[yo]?.[id]?.s); if (q) q.t += CADA / 1000;
        if (llama(yo, id)) { if (!q || q.el !== el || (q.estado !== 'dentro' && q.t > 14)) propon(id, el); else if (s?.k === 'answer' && s.a === el && s.b === ses && q.pc.signalingState === 'have-local-offer' && !q.r) { q.r = 1; q.pc.setRemoteDescription({ type: 'answer', sdp: s.d }).catch(() => quita(id)); } }
        else if (s?.k === 'offer' && s.a === el && s.b === ses && q?.de !== s.d) contesta(id, s); }
      for (const q of P.values()) q.habla = nivel(q.m) > 22; void medidor; pinta();
    },
  };
}
