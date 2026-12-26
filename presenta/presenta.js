// Presentación: enciende solo los vídeos que se ven, mueve el reloj y marca la descarga de este aparato.
{
  const $ = (s) => document.querySelector(s), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, red = navigator.connection;
  const ahorra = quieto || red?.saveData || /2g/.test(red?.effectiveType ?? ''), movil = Math.min(innerWidth, innerHeight) < 600 || navigator.deviceMemory < 4;
  // vídeos: se piden al acercarse y se paran al salir (sin ahorro de datos ni movimiento reducido)
  if (!ahorra && 'IntersectionObserver' in window) {
    const ve = new IntersectionObserver((L) => { for (const { target: v, isIntersecting: si } of L) { if (!si) { v.pause(); continue; } if (!v.src) v.src = v.dataset.v + (movil ? '-m' : '') + '.mp4'; v.play().catch(() => {}); } }, { rootMargin: '25% 0px' });
    document.querySelectorAll('video').forEach((v) => ve.observe(v));
  }
  // el reloj y el sitio, como en el juego
  const hora = $('#hora'), sitio = $('#sitio'), min = (t) => +t.slice(0, 2) * 60 + +t.slice(3); let ya = min('22:20'), va = 0;
  const pon = (m) => { hora.textContent = `Sáb ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`; };
  const pasa = (a) => { cancelAnimationFrame(va); if (quieto) { ya = a; return pon(a); } const de = ya, t0 = performance.now(); const f = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 700)); ya = de + (a - de) * (1 - (1 - k) ** 3); pon(ya); if (k < 1) va = requestAnimationFrame(f); }; va = requestAnimationFrame(f); };
  if ('IntersectionObserver' in window) { const cual = new IntersectionObserver((L) => { for (const e of L) if (e.isIntersecting) { $('header').classList.toggle('no', !e.target.classList.contains('esc')); sitio.textContent = e.target.dataset.s; pasa(min(e.target.dataset.h)); } }, { rootMargin: '-45% 0px -50% 0px' }); document.querySelectorAll('[data-h]').forEach((s) => cual.observe(s)); }
  // música: solo si la piden
  let au = null; const son = $('#son'); const para = () => { au?.pause(); son.textContent = 'Poner música'; son.setAttribute('aria-pressed', 'false'); };
  son.addEventListener('click', () => { if (au && !au.paused) return para(); au ??= Object.assign(new Audio('../music/syntheticity.mp3'), { loop: true, volume: 0.45 }); au.play().then(() => { son.textContent = 'Quitar música'; son.setAttribute('aria-pressed', 'true'); }).catch(para); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && au) para(); });
  // este aparato primero
  const ua = navigator.userAgent, p = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1) ? 'iphone' : 'pc', el = $(`[data-p="${p}"]`);
  el.classList.add('tu'); el.parentElement.prepend(el);
  $('#tuyo').textContent = { android: 'Estás en Android: la primera es la tuya.', iphone: 'Estás en un iPhone o iPad: la primera es la tuya.', pc: 'Estás en un ordenador: la primera es la tuya.' }[p] + ' Es gratis y no hay anuncios.';
}
