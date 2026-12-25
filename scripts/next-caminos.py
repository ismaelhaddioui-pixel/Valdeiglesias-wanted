"""Pasa los caminos de tierra de OpenStreetMap (ODbL) a next/caminos.json.
Uso: python3 -I scripts/next-caminos.py pistas.json   (respuesta de Overpass: way[highway~"track|path|bridleway"](40.345,-4.421,40.380,-4.383);out tags geom;)"""
import json, math, sys, os
X0, X1, Z = -1790, 1250, 1790
def simple(p, e=1.6):  # Douglas-Peucker: fuera los puntos que no cambian el dibujo
    if len(p) < 3: return p
    (ax, az), (bx, bz) = p[0], p[-1]; L = math.hypot(bx - ax, bz - az) or 1e-9; m, k = 0, 0
    for i in range(1, len(p) - 1):
        d = abs((p[i][0] - ax) * (bz - az) - (p[i][1] - az) * (bx - ax)) / L if L > 1e-6 else math.dist(p[i], p[0])
        if d > m: m, k = d, i
    return simple(p[:k + 1], e)[:-1] + simple(p[k:], e) if m > e else [p[0], p[-1]]
sale, km = [], 0
for w in json.load(open(sys.argv[1]))['elements']:
    t = w['tags']; p = [((g['lon'] + 4.39865) * 84849, -(g['lat'] - 40.3625) * 111030) for g in w['geometry']]
    if t.get('surface') in ('asphalt', 'concrete', 'paved') or t.get('footway'): continue
    trozo, trozos = [], []
    for q in p:
        if X0 < q[0] < X1 and abs(q[1]) < Z: trozo.append(q)
        elif trozo: trozos.append(trozo); trozo = []
    if trozo: trozos.append(trozo)
    for c in trozos:
        c = simple(c)
        if len(c) < 2: continue
        km += sum(math.dist(a, b) for a, b in zip(c, c[1:])) / 1000; r = [[round(x), round(z)] for x, z in c]
        sale.append([0 if t['highway'] == 'track' else 1, t.get('name', ''), [v for i, q in enumerate(r) for v in (q if not i else [q[0] - r[i - 1][0], q[1] - r[i - 1][1]])]])
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'next', 'caminos.json')
json.dump({'fuente': '© colaboradores de OpenStreetMap, ODbL', 'v': sale}, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(sale), 'caminos', round(km, 1), 'km', os.path.getsize(f), 'bytes')
