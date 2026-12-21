// Repite scripts/perf.mjs varias veces y da la mediana de cada escenario (el PC mete ruido entre pasadas).
// Uso: node scripts/perf-mediana.mjs [veces=5] [ralentizacionCPU=4] [calidad=alta] [puertos=4174]
// Con varios puertos (p. ej. 4175,4174) alterna versiones en cada pasada: comparación A/B justa aunque el PC cambie de ritmo.
import { execFileSync } from 'node:child_process';
const [n = '5', slow = '4', q = 'alta', ports = '4174'] = process.argv.slice(2);
const all = {};
for (let i = 0; i < Number(n); i++) for (const port of ports.split(',')) {
  const runs = (all[port] ??= {});
  const out = execFileSync(process.execPath, ['scripts/perf.mjs', slow, q], { encoding: 'utf8', env: { ...process.env, PERF_PORT: port } });
  for (const m of out.matchAll(/^\s+(\S+)\s+(\d+) fps \| trabajo por fotograma p50 ([\d.]+)\s+p95 ([\d.]+).*tirones>50ms: (\d+)/gm)) {
    (runs[m[1]] ??= []).push({ fps: +m[2], p50: +m[3], p95: +m[4], t: +m[5] });
  }
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
for (const [port, runs] of Object.entries(all)) {
console.log(`puerto ${port} · mediana de ${n} pasadas · CPU x${slow} · calidad ${q}`);
for (const [k, r] of Object.entries(runs)) console.log(`  ${k.padEnd(12)} ${med(r.map((x) => x.fps))} fps | trabajo p50 ${med(r.map((x) => x.p50))} p95 ${med(r.map((x) => x.p95))} ms | tirones ${med(r.map((x) => x.t))}  (fps: ${r.map((x) => x.fps).join(' ')})`);
}
