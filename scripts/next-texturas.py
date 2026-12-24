#!/usr/bin/env python3
"""Texturas de Next. Uso:
  python3 scripts/next-texturas.py gente /ruta/a/Microsoft-Rocketbox   (color y relieve de cada vecino, y sus colores medios)
  python3 scripts/next-texturas.py pueblo carpeta_temporal              (ortofoto PNOA del IGN, CC BY 4.0)
  python3 scripts/next-texturas.py materiales carpeta_temporal          (materiales escaneados de Poly Haven, CC0)
Necesita Pillow. Los colores medios sirven para dar a cada personaje el vecino que más se le parece."""
import glob, json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
AQUI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'next')
Image.MAX_IMAGE_PIXELS = None

def colores(raiz, n):
    # la foto de muestra de cada avatar: de ahí salen pelo, piel, ropa de arriba y de abajo
    im = Image.open(glob.glob(f'{raiz}/Assets/Avatars/*/{n}/{n}.png')[0]).convert('RGBA'); x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 200 else 0).getbbox() or (0, 0, *im.size)
    def med(ya, yb, ancho=.035):
        cx, h = (x0 + x1) / 2, y1 - y0; px = [p[:3] for p in im.crop((int(cx - h * ancho), int(y0 + h * ya), int(cx + h * ancho), int(y0 + h * yb))).getdata() if p[3] > 200]
        return '#%02x%02x%02x' % tuple(sorted(c)[len(c) // 2] for c in zip(*px)) if px else '#888888'
    return [med(.22, .42, .06), med(.075, .11, .02), med(.52, .7, .06), med(0, .03)]

def vecino(a):
    raiz, n = a
    d = glob.glob(f'{raiz}/Assets/Avatars/*/{n}/Textures')[0]
    for f in sorted(glob.glob(d + '/*.tga')):
        b = os.path.basename(f).lower()
        partes = b[:-4].split('_')  # m002_body_color
        tipo, capa = partes[1].replace('equpiment', 'equipment'), {'color': 'c', 'normal': 'n'}.get(partes[-1])
        grande = tipo in ('body', 'head')
        if not capa or (capa == 'n' and not grande): continue
        im = Image.open(f)
        im = im.convert('RGBA' if im.mode == 'RGBA' and tipo in ('opacity', 'glasses') else 'RGB').resize((1024, 1024) if grande else (512, 512), Image.LANCZOS)
        im.save(f'{AQUI}/gente/{n}-{tipo}-{capa}.webp', quality=80 if capa == 'c' else 70, method=6)
    return n

def gente(raiz):
    nombres = list(json.load(open(f'{AQUI}/gente/lista.json')))
    with ProcessPoolExecutor(4) as ex:
        for n in ex.map(vecino, [(raiz, n) for n in nombres]): print(n)
    # [arriba, piel, abajo, pelo], en el mismo orden que usa el juego
    json.dump({n: colores(raiz, n) for n in nombres}, open(f'{AQUI}/gente/colores.json', 'w'), separators=(',', ':'))

def pueblo(tmp):
    LAT0, LON0, KX, KZ = 40.3625, -4.39865, 84849, 111030  # el mismo origen que game.js
    os.makedirs(tmp, exist_ok=True)
    def baja(nom, x0, z0, lado):
        f = f'{tmp}/{nom}.jpg'
        if not os.path.exists(f):
            caja = f'{LON0 + x0 / KX},{LAT0 - (z0 + lado) / KZ},{LON0 + (x0 + lado) / KX},{LAT0 - z0 / KZ}'
            subprocess.run(['curl', '-sf', '-m', '90', '-o', f, 'https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=CRS:84&WIDTH=4096&HEIGHT=4096&FORMAT=image/jpeg&BBOX=' + caja], check=True)
        return Image.open(f).convert('RGB')
    cerca = Image.new('RGB', (8192, 8192))
    for i in range(2):
        for j in range(2): cerca.paste(baja(f'c{i}{j}', -820 + i * 820, -760 + j * 820, 820), (i * 4096, j * 4096))
    lejos = baja('lejos', -1800, -1800, 3600)
    for nom, im, t in (('cerca', cerca, 4096), ('cerca-m', cerca, 2048), ('lejos', lejos, 2048), ('lejos-m', lejos, 1024)):
        im.resize((t, t), Image.LANCZOS).save(f'{AQUI}/pueblo/{nom}.webp', quality=80, method=6)

MATERIALES = dict(revoco='white_plaster_rough_01', piedra='old_stone_wall', ladrillo='brick_wall_006', teja='clay_roof_tiles_02', adoquin='cobblestone_floor_08',
                  asfalto='asphalt_04', hierba='leafy_grass', arena='stadium_limestone_gravel_floor')
def materiales(tmp):
    os.makedirs(tmp, exist_ok=True)
    baja = lambda u, f: os.path.exists(f) or subprocess.run(['curl', '-sf', '-m', '90', '-o', f, u], check=True)
    for nom, n in MATERIALES.items():
        for k, s in (('Diffuse', 'c'), ('nor_gl', 'n')):
            f = f'{tmp}/{n}-{s}.jpg'
            if not os.path.exists(f):
                baja(f'https://api.polyhaven.com/files/{n}', f'{tmp}/{n}.json')
                baja(json.load(open(f'{tmp}/{n}.json'))[k]['1k']['jpg']['url'], f)
            Image.open(f).convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{AQUI}/materiales/{nom}-{s}-m.webp', quality=74 if s == 'c' else 70, method=6)  # móvil
            Image.open(f).convert('RGB').save(f'{AQUI}/materiales/{nom}-{s}.webp', quality=78 if s == 'c' else 72, method=6)

if len(sys.argv) != 3 or sys.argv[1] not in ('gente', 'pueblo', 'materiales'): sys.exit(__doc__)
{'gente': gente, 'pueblo': pueblo, 'materiales': materiales}[sys.argv[1]](sys.argv[2])
