"""El pueblo real, listo para llevarlo a otro motor. Solo biblioteca estándar: funciona en cualquier Python 3.9 o superior.

    python unreal/mundo.py            escribe unreal/salida/mundo.json y unreal/salida/alturas.png

Ejes del juego: x hacia el este, z hacia el SUR, y hacia arriba, en metros. Origen: 40.3625 N, 4.39865 O; altura 0 = 672,3 m sobre el mar.
Unreal (cm):  X = x·100, Y = z·100, Z = y·100.     Blender (m):  X = x, Y = -z, Z = y.
"""
import json, math, os, re, struct, zlib

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANCHO = {'trunk': 10, 'primary': 9, 'secondary': 8, 'tertiary': 7.5, 'unclassified': 6.5, 'residential': 6, 'living_street': 5, 'pedestrian': 5.5, 'service': 4.5}  # el mismo ROAD_W de game.js
LADO, PASO, ESCALA_Z = 2017, 6.0, 200  # 2017 es un tamaño recomendado para el Landscape de Unreal: 16 x 16 componentes de 126

with open(os.path.join(RAIZ, 'data.json'), encoding='utf8') as f: D = json.load(f)
E = D['elev']

def xz(lat, lon): return (lon + 4.39865) * 84849, -(lat - 40.3625) * 111030

def altura(x, z):
    """Metros sobre el origen, con la malla de 25 m del IGN."""
    i = min(max((x - E['x0']) / E['dx'], 0), E['nx'] - 1.001); j = min(max((z - E['z0']) / E['dz'], 0), E['nz'] - 1.001)
    a, b = int(i), int(j); u, v = i - a, j - b; h = E['h']; k = b * E['nx'] + a; n = E['nx']
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + n] * (1 - u) + h[k + n + 1] * u) * v - E['base']

def area(p): return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2

def edificios():
    """Las plantas del Catastro: contorno en metros, siempre con el mismo sentido de giro, y número de plantas."""
    for n, r in enumerate(D['cat']):
        p = [(r[i] / 10, r[i + 1] / 10) for i in range(1, len(r) - 1, 2)]
        if len(p) > 1 and p[0] == p[-1]: p.pop()
        if len(p) < 3 or abs(area(p)) < 9: continue
        if area(p) < 0: p.reverse()
        c = D['catCol'][n]; yield {'id': n, 'plantas': max(1, r[0]), 'contorno': p, 'color': '#%06x' % c if c else None}

def calles():
    for t, nombre, p in D['roads']: yield {'tipo': t, 'nombre': nombre, 'ancho': ANCHO.get(t, 6), 'puntos': [(p[i], p[i + 1]) for i in range(0, len(p) - 1, 2)]}

def arboles():
    t = D['trees']; return [(t[i] / 10, t[i + 1] / 10, t[i + 2] / 10) for i in range(0, len(t) - 2, 3)]  # x, z, radio de copa

def sitios():
    """Los monumentos y locales con nombre, leídos del propio juego para que no haya dos listas."""
    with open(os.path.join(RAIZ, 'game.js'), encoding='utf8') as f: s = f.read()
    s = s[s.index('const POI = {'):]; s = s[:s.index('\n};')]; L = []
    for k, n, la, lo, t in re.findall(r"^\s*(\w+): \['([^']+)', ([\d.]+), (-[\d.]+), '(\w+)'\]", s, re.M):
        x, z = xz(float(la), float(lo)); L.append({'id': k, 'nombre': n, 'tipo': t, 'x': round(x, 1), 'z': round(z, 1), 'y': round(altura(x, z), 1)})
    return L

def png16(ruta, filas):
    def trozo(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    datos = b''.join(b'\0' + struct.pack('>%dH' % len(f), *f) for f in filas)
    with open(ruta, 'wb') as f: f.write(b'\x89PNG\r\n\x1a\n' + trozo(b'IHDR', struct.pack('>IIBBBBB', len(filas[0]), len(filas), 16, 0, 0, 0, 0)) + trozo(b'IDAT', zlib.compress(datos, 6)) + trozo(b'IEND', b''))

def exporta(d):
    os.makedirs(d, exist_ok=True); medio = round((min(E['h']) + max(E['h'])) / 2 - E['base']); por_m = 128 * 100 / ESCALA_Z
    filas = [[round(32768 + (altura(E['x0'] + i * PASO, E['z0'] + j * PASO) - medio) * por_m) for i in range(LADO)] for j in range(LADO)]
    assert 0 <= min(map(min, filas)) and max(map(max, filas)) <= 65535
    png16(os.path.join(d, 'alturas.png'), filas)
    m = {'unidades': 'metros; x este, z sur, y arriba', 'fuentes': [D['catSrc'], D['treesSrc'], E['source'], 'Calles y sitios: © OpenStreetMap, ODbL'],
         'landscape': {'archivo': 'alturas.png', 'vertices': LADO, 'escala_cm': [PASO * 100, PASO * 100, ESCALA_Z], 'esquina_cm': [round(E['x0'] * 100), round(E['z0'] * 100), medio * 100], 'nota': 'la esquina es el vértice 0,0; más allá de los datos (121 m al este y 1.121 m al sur) se repite el borde'},
         'edificios': list(edificios()), 'calles': list(calles()), 'arboles': arboles(), 'sitios': sitios()}
    with open(os.path.join(d, 'mundo.json'), 'w', encoding='utf8') as f: json.dump(m, f, ensure_ascii=False, separators=(',', ':'))
    return m

if __name__ == '__main__':
    m = exporta(os.path.join(RAIZ, 'unreal', 'salida')); print({k: len(m[k]) for k in ('edificios', 'calles', 'arboles', 'sitios')}, m['landscape'])
