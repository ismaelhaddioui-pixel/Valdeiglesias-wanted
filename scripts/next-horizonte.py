#!/usr/bin/env python3
"""El horizonte real de San Martín: la silueta de Gredos, Guisando y Guadarrama vista desde el pueblo.
Baja el modelo de elevaciones del IGN (MDT25 cerca y MDT200 lejos, CC BY 4.0) y mira desde el centro en las 360 direcciones.
Guarda next/pueblo/horizonte.webp: a lo ancho, la dirección (norte en el borde, este a un cuarto); a lo alto, de -3° a 8°.
Rojo: distancia (logaritmo, 255 = cielo). Verde y azul: inclinación de la ladera hacia el este y hacia el norte.
  python3 scripts/next-horizonte.py carpeta_temporal          (necesita Pillow y numpy)"""
import os, subprocess, sys
import numpy as np
from PIL import Image

AQUI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'next', 'pueblo')
LAT, LON, KX, KZ = 40.3625, -4.39865, 84849, 111030  # los mismos del juego
W, H, BAJO, ALTO, D0, D1 = 4096, 288, -3., 8., 1500., 95000.
if len(sys.argv) != 2: sys.exit(__doc__)
tmp = sys.argv[1]; os.makedirs(tmp, exist_ok=True); Image.MAX_IMAGE_PIXELS = None

def mdt(nom, cob, la, lo):
    f = f'{tmp}/{nom}.tif'
    if not os.path.exists(f):
        u = ('https://servicios.idee.es/wcs-inspire/mdt?service=WCS&version=2.0.1&request=GetCoverage&format=image/tiff'
             f'&coverageId={cob}&subset=lat({LAT - la},{LAT + la})&subset=long({LON - lo},{LON + lo})')
        subprocess.run(['curl', '-sf', '-m', '100', '-o', f, u], check=True)
    a = np.asarray(Image.open(f), dtype=np.float32).copy(); a[(a < -50) | (a > 4000)] = 0; print(nom, a.shape, a.min(), a.max())
    return a, la, lo

def saca(m, x, n):  # bilineal: x al este y n al norte, en metros desde el centro
    a, la, lo = m; h, w = a.shape; c = np.clip((x / KX / lo + 1) / 2 * w - .5, 0, w - 1.001); f = np.clip((1 - n / KZ / la) / 2 * h - .5, 0, h - 1.001)
    i, j = f.astype(int), c.astype(int); f, c = f - i, c - j
    return (a[i, j] * (1 - c) + a[i, j + 1] * c) * (1 - f) + (a[i + 1, j] * (1 - c) + a[i + 1, j + 1] * c) * f

cerca, lejos = mdt('mdt25', 'Elevacion4258_25', .14, .18), mdt('mdt200', 'Elevacion4258_200', .86, 1.12)
def alt(x, n):
    k = np.clip((14500 - np.maximum(abs(x), abs(n))) / 1500, 0, 1); return saca(cerca, x, n) * k + saca(lejos, x, n) * (1 - k)
ojo = alt(np.zeros(1), np.zeros(1))[0] + 12
az = (np.arange(W) + .5) / W * 2 * np.pi; d = np.geomspace(D0, D1, 1100)
X, N = np.sin(az)[:, None] * d, np.cos(az)[:, None] * d; h = alt(X, N)
ang = np.degrees(np.arctan2(h - ojo - d * d / (2 * 6371000) * .87, d)); tope = np.maximum.accumulate(ang, 1)  # curvatura y refracción
filas = ALTO - (np.arange(H) + .5) / H * (ALTO - BAJO); sal = np.full((H, W, 3), 128, np.uint8); sal[..., 0] = 255
for c in range(W):
    k = np.searchsorted(tope[c], filas); v = k < len(d); k = np.minimum(k, len(d) - 1)
    x, n, e = X[c, k], N[c, k], np.maximum(25, d[k] * .004); sx, sn = (alt(x - e, n) - alt(x + e, n)) / (2 * e), (alt(x, n - e) - alt(x, n + e)) / (2 * e)
    sal[v, c, 0] = np.log(d[k][v] / D0) / np.log(D1 / D0) * 235; sal[v, c, 1] = np.clip(128 + sx[v] * 160, 0, 255); sal[v, c, 2] = np.clip(128 + sn[v] * 160, 0, 255)
Image.fromarray(sal).save(f'{AQUI}/horizonte.webp', quality=90, method=6)
m = tope.max(1)
for g in range(0, 360, 30): i = int(g / 360 * W); j = ang[i].argmax(); print(f'{g:3}°  {m[i]:.2f}°  a {d[j] / 1000:.1f} km, {h[i, j]:.0f} m')
i = m.argmax(); print('lo más alto', i / W * 360, m[i], d[ang[i].argmax()])
