#!/usr/bin/env python3
"""La comarca de Next a escala real: Pelayos de la Presa, la M-501, el embalse de San Juan, el Cofio y la ermita de la romería.
  python3 -I scripts/next-comarca.py carpeta_osm mdt.tif orto.png
carpeta_osm: t*.json de api.openstreetmap.org/api/0.6/map.json por trozos (ODbL). mdt.tif: MDT25 del IGN (WCS, Elevacion4258_25) de
x -2700..9000 y z -6700..3500. orto.png: PNOA del IGN de x -2600..8600 y z -6400..3200 (los dos CC BY 4.0).
Deja en next/comarca/: datos.json (calles, casas, agua, pistas), alturas.bin (Int16, decímetros, y detrás la copa de los árboles en Uint8) y orto.webp / orto-m.webp."""
import glob, json, math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
AQUI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SAL = os.path.join(AQUI, 'next', 'comarca'); os.makedirs(SAL, exist_ok=True)
Image.MAX_IMAGE_PIXELS = None; random.seed(7)
osm, mdt, orto = sys.argv[1:4]; d0 = json.load(open(os.path.join(AQUI, 'data.json')))
N, W = {}, {}
for f in glob.glob(osm + '/t*.json'):
    for e in json.load(open(f))['elements']:
        if e['type'] == 'node': N[e['id']] = (round((e['lon'] + 4.39865) * 84849, 1), round(-(e['lat'] - 40.3625) * 111030, 1))
        elif e['type'] == 'way': W[e['id']] = e
AGUA = -98.5  # 573,8 m: el nivel del embalse el día del vuelo
largo = lambda p: sum(math.dist(a, b) for a, b in zip(p, p[1:]))
def simple(p, e):
    if len(p) < 3: return p
    (ax, az), (bx, bz) = p[0], p[-1]; L = math.hypot(bx - ax, bz - az); m = k = 0
    for i in range(1, len(p) - 1):
        d = abs((p[i][0] - ax) * (bz - az) - (p[i][1] - az) * (bx - ax)) / L if L > 1e-6 else math.dist(p[i], p[0])
        if d > m: m, k = d, i
    return simple(p[:k + 1], e)[:-1] + simple(p[k:], e) if m > e else [p[0], p[-1]]

# ---- calles y carreteras que el juego todavía no tiene ----
ya = {}
def reja(a, b, c=20):
    n = max(1, int(math.dist(a, b) / 8))
    for i in range(n + 1): yield (int((a[0] + (b[0] - a[0]) * i / n) // c), int((a[1] + (b[1] - a[1]) * i / n) // c))
viejas = []
for t, n, p in d0['roads']:
    q = list(zip(p[::2], p[1::2]))
    for a, b in zip(q, q[1:]):
        viejas.append((a, b))
        for k in reja(a, b): ya.setdefault(k, []).append((a, b))
def dseg(p, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; L = dx * dx + dz * dz or 1; s = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L)); return math.hypot(p[0] - a[0] - dx * s, p[1] - a[1] - dz * s)
def esta(p): # ¿ya hay calle del juego en ese punto?
    k = (int(p[0] // 20), int(p[1] // 20)); return any(dseg(p, a, b) < 4 for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b in ya.get((k[0] + i, k[1] + j), ()))
TIPOS = {'motorway': 'primary', 'trunk': 'primary', 'primary': 'primary', 'secondary': 'secondary', 'tertiary': 'tertiary', 'unclassified': 'unclassified', 'residential': 'residential', 'living_street': 'living_street'}
dentro = lambda p: -1760 < p[0] < 8850 and -6300 < p[1] < 2850 and (p[0] > 1760 or p[1] < 1760)
C = []
for w in W.values():
    t = w.get('tags', {}); h = t.get('highway', '').replace('_link', '') if t.get('highway') != 'living_street' else 'living_street'
    if h not in TIPOS or t.get('access') in ('no',): continue
    p = [N[i] for i in w['nodes'] if i in N]; nom = t.get('name') or (t.get('ref') and 'Carretera ' + t['ref']) or ''
    tr = []
    for a, b in zip(p, p[1:]):
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if dentro(a) and dentro(b) and not esta(m): tr = tr or [a]; tr.append(b)
        elif tr: C.append((TIPOS[h], nom, tr)); tr = []
    if tr: C.append((TIPOS[h], nom, tr))
# solo lo que esté unido a San Martín
padre = {}
def r(k):
    while padre.setdefault(k, k) != k: padre[k] = padre[padre[k]]; k = padre[k]
    return k
K = lambda q: (round(q[0] * 2), round(q[1] * 2))
for a, b in viejas: padre[r(K(a))] = r('pueblo'); padre[r(K(b))] = r('pueblo')
for _, _, p in C:
    for a, b in zip(p, p[1:]): padre[r(K(a))] = r(K(b))
uni = [c for c in C if r(K(c[2][0])) == r('pueblo')]; print('tramos', len(C), 'unidos', len(uni))
cruces = {}
for _, _, p in uni:
    for q in p: cruces[K(q)] = cruces.get(K(q), 0) + 1
def recorta(p): # se simplifica entre cruces, sin mover ninguno
    out, ini = [p[0]], 0
    for i in range(1, len(p)):
        if i == len(p) - 1 or cruces[K(p[i])] > 1: out += simple(p[ini:i + 1], .5)[1:]; ini = i
    return out
C = [(t, n, recorta(p)) for t, n, p in uni]; km = {}
for t, n, p in C: km[t] = km.get(t, 0) + largo(p) / 1000
print({k: round(v, 1) for k, v in km.items()}, 'puntos', sum(len(p) for *_, p in C))
principal = [(a, b) for t, n, p in C if t in ('primary', 'secondary', 'tertiary', 'unclassified') for a, b in zip(p, p[1:])]

# ---- pistas ----
pistas = []
for w in W.values():
    t = w.get('tags', {})
    if t.get('highway') not in ('track', 'path') or t.get('surface') in ('asphalt', 'concrete', 'paved'): continue
    p = [N[i] for i in w['nodes'] if i in N]; tr = []
    for q in p + [None]:
        if q and dentro(q) and (max(abs(q[0]), abs(q[1])) > 1780): tr.append(q)
        else:
            if len(tr) > 1 and (t['highway'] == 'track' or largo(tr) > 150): pistas.append([0 if t['highway'] == 'track' else 1, t.get('name', ''), simple(tr, 2.5)])
            tr = []
print('pistas', len(pistas), round(sum(largo(p[2]) for p in pistas) / 1000), 'km')

# ---- agua ----
agua = {}
for w in W.values():
    t = w.get('tags', {})
    if t.get('natural') == 'water' and t.get('name') in ('Embalse de San Juan', 'Embalse de Picadas'): agua[t['name']] = [N[i] for i in w['nodes'] if i in N]
SJ = agua['Embalse de San Juan']
presa = [N[i] for i in W[next(k for k, w in W.items() if w.get('tags', {}).get('name') == 'Presa de San Juan')]['nodes'] if i in N]

# ---- relieve: la misma cuadrícula del juego, más larga ----
E = d0['elev']; DX = E['dx']; I0 = -104; J0 = -60  # celdas de más respecto al origen del juego
X0 = E['x0'] + DX * 104; Z0 = E['z0'] - DX * 60; NX, NZ = 450, 372
a = np.asarray(Image.open(mdt)).astype(np.float64); H, WW = a.shape
gx, gz = np.meshgrid(X0 + DX * np.arange(NX), Z0 + DX * np.arange(NZ))
c = np.clip((gx + 2700) / 11700 * WW - .5, 0, WW - 1.01); f = np.clip((gz + 6700) / 10200 * H - .5, 0, H - 1.01); i, j = f.astype(int), c.astype(int); u, v = f - i, c - j
z = (a[i, j] * (1 - v) + a[i, j + 1] * v) * (1 - u) + (a[i + 1, j] * (1 - v) + a[i + 1, j + 1] * v) * u - E['base']
viejo = np.asarray(E['h'], dtype=np.float64).reshape(E['nz'], E['nx']) - E['base']
def suave(m, n=1):
    for _ in range(n): q = np.pad(m, 1, 'edge'); m = (q[1:-1, 1:-1] * 4 + (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) * 2 + q[:-2, :-2] + q[:-2, 2:] + q[2:, :-2] + q[2:, 2:]) / 16
    return m
zs = suave(z)
for J in range(NZ):
    for I in range(NX):
        x, y = X0 + DX * I, Z0 + DX * J; i0, j0 = I + 104, J - 60; q = max(abs(x), abs(y))
        if 0 <= j0 < E['nz'] and 0 <= i0 < E['nx'] and q < 2100: k = min(1, max(0, (2100 - q) / 250)); zs[J, I] = zs[J, I] * (1 - k) + viejo[j0, i0] * k
# bajo las carreteras, el terreno se allana un poco para que no haga escalones de un metro
cam = Image.new('L', (NX, NZ), 0); dr = ImageDraw.Draw(cam)
for (ax, az), (bx, bz) in principal:
    if max(abs(ax), abs(az)) > 1900: dr.line([(ax - X0) / DX, (az - Z0) / DX, (bx - X0) / DX, (bz - Z0) / DX], fill=255, width=3)
m = np.asarray(cam.filter(ImageFilter.GaussianBlur(1.2))) / 255.; z2 = zs * (1 - m) + suave(zs, 6) * m
# el fondo del embalse: el modelo del IGN trae la lámina de agua, aquí se excava hasta 16 m
S = 4; im = Image.new('L', (NX * S, NZ * S), 0); dr = ImageDraw.Draw(im); dr.polygon([((x - X0) / DX * S, (y - Z0) / DX * S) for x, y in SJ], fill=255)
lam = np.asarray(im.resize((NX, NZ), Image.BOX)) / 255.; mojado = (z2 < AGUA + 9) & (lam > .3)
prof = np.zeros_like(z2); q = mojado.copy(); n = 0
while q.any() and n < 9:
    n += 1; prof += q * 2.6; p = np.pad(q, 1); q = q & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
z2 = np.where(mojado, np.minimum(z2, AGUA + .6) - prof, z2); z2 = np.where(mojado, suave(z2), z2)
z2 = np.where(mojado & (lam > .5), np.minimum(z2, AGUA - 1.7), z2)  # los brazos estrechos también se navegan
np.round(z2 * 10).astype('<i2').tofile(SAL + '/alturas.bin'); print('agua', mojado.sum() * DX * DX / 1e6, 'km²')
def alt(x, y): f, c = (y - Z0) / DX, (x - X0) / DX; i, j = min(NZ - 2, max(0, int(f))), min(NX - 2, max(0, int(c))); u, v = f - i, c - j; return (z2[i, j] * (1 - v) + z2[i, j + 1] * v) * (1 - u) + (z2[i + 1, j] * (1 - v) + z2[i + 1, j + 1] * v) * u

# ---- foto y árboles ----
o = Image.open(orto).convert('RGB')
for nom, t in (('orto', (4096, 3511)), ('orto-m', (2048, 1756))): o.resize(t, Image.LANCZOS).save(f'{SAL}/{nom}.webp', quality=72, method=6)
A = np.asarray(o.filter(ImageFilter.GaussianBlur(1))).astype(int); lum = A.sum(2) / 3; verde = (A[..., 1] >= A[..., 0] - 4) & (lum < 92)
# cuánta copa hay en cada cuadro de 25 m (0..255): next/comarca.js planta los árboles con esto al acercarse
bos = np.zeros((NZ, NX), np.uint8)
for J in range(NZ):
    for I in range(NX):
        px, py = int((X0 + DX * (I - .5) + 2600) / 2), int((Z0 + DX * (J - .5) + 6400) / 2); q = verde[max(0, py):max(0, py + 12), max(0, px):max(0, px + 12)]
        if q.size and z2[J, I] > AGUA + 1: bos[J, I] = int(q.mean() * 255)
with open(SAL + '/alturas.bin', 'ab') as f: f.write(bos.tobytes())
print('monte', round((bos > 90).mean() * 100), '%')

# ---- casas de verdad (las que hay en OpenStreetMap fuera de San Martín) ----
casas = []
for w in W.values():
    t = w.get('tags', {}); p = [N[i] for i in w['nodes'] if i in N]
    if 'building' not in t or len(p) < 4 or t.get('building') == 'ruins' or max(abs(p[0][0]), abs(p[0][1])) < 1560 or not dentro(p[0]): continue
    casas.append([int(float(t.get('building:levels', 0) or 0)) or (2 if 4900 < p[0][0] < 5900 and random.random() < .5 else 1)] + [round(v * 10) for q in p[:-1] for v in q])
dif = lambda p, e=10: [v for i, q in enumerate(p) for v in ([round(q[0] * e), round(q[1] * e)] if not i else [round(q[0] * e) - round(p[i - 1][0] * e), round(q[1] * e) - round(p[i - 1][1] * e)])]
json.dump(dict(fuente='© colaboradores de OpenStreetMap (ODbL) · relieve y foto: IGN, CC BY 4.0', agua=AGUA, elev=dict(x0=X0, z0=Z0, dx=DX, dz=DX, nx=NX, nz=NZ), foto=[-2600, -6400, 11200, 9600],
    calles=[[t, n, dif(p)] for t, n, p in C], pistas=[[t, n, dif(p, 1)] for t, n, p in pistas], lago=dif(simple(SJ, 3), 1), picadas=dif(simple(agua['Embalse de Picadas'], 4), 1), casas=casas, presa=[v for q in presa for v in q]), open(SAL + '/datos.json', 'w'), ensure_ascii=False, separators=(',', ':'))
os.system(f'ls -la {SAL}')
