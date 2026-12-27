"""Levanta un trozo del pueblo en Blender 5.1 o superior con las medidas reales y lo exporta en .glb para Unreal.

    blender --background --python unreal/blender/pueblo.py -- --x -90 --z 60 --lado 160 --foto
    (o, sin instalar Blender:  pip install bpy  y  python unreal/blender/pueblo.py --x ... )

Es la BASE sobre la que modelar, no el resultado final: volumen, huecos con fondo, zócalo, aleros, tejas, balcones, calle y acera en su sitio,
con las coordenadas de textura en metros y un material por tipo de superficie para cambiarlo en Unreal sin tocar la malla.
"""
import argparse, math, os, random, sys
import bpy
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import mundo

MAT = {'cal': (.80, .77, .69, .9), 'ocre': (.66, .50, .32, .9), 'ladrillo': (.42, .20, .13, .85), 'granito': (.36, .35, .33, .8), 'teja': (.45, .20, .11, .85), 'madera': (.13, .07, .04, .6), 'vidrio': (.03, .05, .07, .08),
       'hierro': (.02, .02, .022, .5), 'asfalto': (.055, .055, .058, .85), 'acera': (.38, .37, .35, .85), 'tierra': (.27, .23, .13, 1), 'hoja': (.06, .12, .035, 1), 'tronco': (.12, .08, .05, 1)}
PLANTA, ALERO = 3.05, .45

class Malla:
    """Va juntando caras. Los puntos llegan como (x este, z sur, altura) y se guardan en los ejes de Blender."""
    def __init__(s, nombre): s.n, s.v, s.f, s.m, s.uv, s.mats = nombre, [], [], [], [], []
    def cara(s, mat, *p, uv=None):
        if mat not in s.mats: s.mats.append(mat)
        k = len(s.v); s.v += [(x, -z, y) for x, z, y in p]; s.f.append(list(range(k, k + len(p)))[::-1]); s.m.append(s.mats.index(mat))
        s.uv += (uv or [(x, z) for x, z, y in p])[::-1]
    def caja(s, mat, c, u, a, b, h0, h1):
        """Prisma: centro c, eje u, medio largo a, medio ancho b, entre dos alturas."""
        n = (-u[1], u[0]); q = [(c[0] + u[0] * a * i + n[0] * b * j, c[1] + u[1] * a * i + n[1] * b * j) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for i in range(4):
            p, r = q[i], q[(i + 1) % 4]; L = math.dist(p, r); s.cara(mat, (*p, h0), (*r, h0), (*r, h1), (*p, h1), uv=[(0, h0), (L, h0), (L, h1), (0, h1)])
        s.cara(mat, *[(*p, h1) for p in q]); s.cara(mat, *[(*p, h0) for p in q[::-1]])
    def objeto(s, col, suave=False):
        if not s.f: return None
        m = bpy.data.meshes.new(s.n); m.from_pydata(s.v, [], s.f); m.polygons.foreach_set('material_index', s.m)
        m.uv_layers.new(name='metros').data.foreach_set('uv', [c for p in s.uv for c in p])
        for k in s.mats: m.materials.append(material(k))
        if suave: m.shade_smooth()
        m.validate(); o = bpy.data.objects.new(s.n, m); col.objects.link(o); return o

def material(k):
    m = bpy.data.materials.get('M_' + k)
    if not m:
        m = bpy.data.materials.new('M_' + k); r, g, b, a = MAT[k]; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (r, g, b, 1); p.inputs['Roughness'].default_value = a; m.diffuse_color = (r, g, b, 1)
    return m

def dentro(x, z, P):
    d = False
    for i in range(len(P)):
        (a, b), (c, e) = P[i], P[i - 1]
        if (b > z) != (e > z) and x < (c - a) * (z - b) / (e - b) + a: d = not d
    return d

def rectangulo(P):
    """El rectángulo más ajustado al contorno: centro, eje largo, medio largo y medio ancho."""
    mejor = None
    for i in range(len(P)):
        L = math.dist(P[i - 1], P[i])
        if L < .5: continue
        u = ((P[i][0] - P[i - 1][0]) / L, (P[i][1] - P[i - 1][1]) / L); a = [p[0] * u[0] + p[1] * u[1] for p in P]; b = [-p[0] * u[1] + p[1] * u[0] for p in P]
        w, h = max(a) - min(a), max(b) - min(b); ca, cb = (max(a) + min(a)) / 2, (max(b) + min(b)) / 2
        if mejor is None or w * h < mejor[0]: mejor = (w * h, (u[0] * ca - u[1] * cb, u[1] * ca + u[0] * cb), u if w >= h else (-u[1], u[0]), max(w, h) / 2, min(w, h) / 2)
    return mejor

def fachada(M, p, q, y0, suelo, plantas, muro, puerta):
    """Un paño: huecos abiertos de verdad, con su fondo, su marco y su reja o balcón. p→q deja la calle a la derecha del paso."""
    L = math.dist(p, q); u = ((q[0] - p[0]) / L, (q[1] - p[1]) / L); n = (u[1], -u[0]); vanos = max(1, int(L / 3.1)) if L > 2.2 else 0
    P = lambda s, h, f=0: (p[0] + u[0] * s + n[0] * f, p[1] + u[1] * s + n[1] * f, h)
    def panel(mat, s0, s1, h0, h1, f=0):
        if s1 - s0 > .005 and h1 - h0 > .005: M.cara(mat, P(s0, h0, f), P(s1, h0, f), P(s1, h1, f), P(s0, h1, f), uv=[(s0, h0), (s1, h0), (s1, h1), (s0, h1)])
    base = min(y0(p), y0(q)) - .6; alto = suelo + plantas * PLANTA + .25
    panel('granito', 0, L, base, suelo + .7, .05); M.cara('granito', P(0, suelo + .7, .05), P(L, suelo + .7, .05), P(L, suelo + .7), P(0, suelo + .7))
    if not vanos: panel(muro, 0, L, suelo + .7, alto); return
    paso = L / vanos; cual = vanos // 2 if puerta else -1
    for k in range(plantas):
        a, b = suelo + k * PLANTA + (.7 if k == 0 else 0), suelo + (k + 1) * PLANTA + (.25 if k == plantas - 1 else 0)
        for i in range(vanos):
            s0, s1, c = i * paso, (i + 1) * paso, (i + .5) * paso; es = k == 0 and i == cual; balcon = k > 0 and i % 2 == 0
            w, h0, h1 = (.62, a, suelo + 2.35) if es else (.55, suelo + k * PLANTA + .08, suelo + k * PLANTA + 2.3) if balcon else (.52, suelo + k * PLANTA + 1, suelo + k * PLANTA + 2.3)
            panel(muro, s0, c - w, a, b); panel(muro, c + w, s1, a, b); panel(muro, c - w, c + w, a, h0); panel(muro, c - w, c + w, h1, b)
            for x, y, z, t in ((c - w, h0, c - w, h1), (c + w, h1, c + w, h0), (c - w, h1, c + w, h1), (c + w, h0, c - w, h0)): M.cara(muro, P(x, y), P(x, y, -.22), P(z, t, -.22), P(z, t))
            if es: panel('madera', c - w, c + w, h0, h1, -.2); M.caja('madera', P(c, 0, .06)[:2], u, .6, .03, suelo + .02, suelo + 2.33); continue
            panel('vidrio', c - w, c + w, h0, h1, -.2)
            for x in (c - w + .04, c, c + w - .04): M.caja('madera', P(x, 0, -.17)[:2], u, .04, .03, h0, h1)
            for y in (h0 + .04, h1 - .04): M.caja('madera', P(c, 0, -.17)[:2], u, w, .03, y - .04, y + .04)
            if balcon:
                M.caja('granito', P(c, 0, .3)[:2], u, w + .3, .32, h0 - .2, h0 - .06)
                for y in (h0 + .02, h0 + .92): M.caja('hierro', P(c, 0, .58)[:2], u, w + .28, .02, y, y + .03)
                for j in range(12): M.caja('hierro', P(c - w - .26 + j * (2 * w + .52) / 11, 0, .58)[:2], u, .008, .008, h0, h0 + .92)
            else:
                M.caja('granito', P(c, 0, .04)[:2], u, w + .08, .1, h0 - .09, h0 - .01)
                if k == 0:
                    for j in range(7): M.caja('hierro', P(c - w + .06 + j * (2 * w - .12) / 6, 0, .07)[:2], u, .009, .009, h0, h1)
                    for y in (h0 + .15, h1 - .17): M.caja('hierro', P(c, 0, .07)[:2], u, w, .012, y, y + .025)

def tejado(M, P, alto):
    A, c, u, a, b = rectangulo(P); n = (-u[1], u[0]); Q = lambda i, j, h: (c[0] + u[0] * i + n[0] * j, c[1] + u[1] * i + n[1] * j, h)
    if mundo.area(P) / A < .86 or b > 9: # planta irregular: azotea con peto
        M.cara('acera', *[(*p, alto - .3) for p in P])
        return
    a, b, h = a + .12, b + ALERO, alto - ALERO * .36; cumbre = h + b * .36
    for s in (1, -1):
        filas = max(2, int(b / .38)); L = math.hypot(b, cumbre - h)
        for i in range(filas): # cada hilada monta sobre la de abajo, como la teja de verdad
            t0, t1 = i / filas, (i + 1) / filas; e = .035
            q = [Q(-a * s, s * b * (1 - t0), h + (cumbre - h) * t0 + e), Q(a * s, s * b * (1 - t0), h + (cumbre - h) * t0 + e), Q(a * s, s * b * (1 - t1), h + (cumbre - h) * t1), Q(-a * s, s * b * (1 - t1), h + (cumbre - h) * t1)]
            M.cara('teja', *q[::-1], uv=[(0, L * t1), (2 * a, L * t1), (2 * a, L * t0), (0, L * t0)]); M.cara('teja', (*q[0][:2], q[0][2] - e), q[0], q[1], (*q[1][:2], q[1][2] - e))
        M.cara('madera', Q(-a * s, s * b, h), Q(a * s, s * b, h), Q(a * s, 0, cumbre - .02), Q(-a * s, 0, cumbre - .02))
        M.cara('cal', Q(s * (a - .12), s * -(b - ALERO), alto - .05), Q(s * (a - .12), s * (b - ALERO), alto - .05), Q(s * (a - .12), 0, cumbre - .03))
    M.caja('teja', c, u, a, .1, cumbre - .04, cumbre + .07)

def parte(L, paso):
    r = [L[0]]
    for p, q in zip(L, L[1:]):
        k = max(1, math.ceil(math.dist(p, q) / paso)); r += [(p[0] + (q[0] - p[0]) * i / k, p[1] + (q[1] - p[1]) * i / k) for i in range(1, k + 1)]
    return r

def monta(cx, cz, lado, col):
    R = lado / 2; cabe = lambda x, z, m=0: abs(x - cx) < R + m and abs(z - cz) < R + m; hechos = []
    casas = [(e, sum(p[0] for p in e['contorno']) / len(e['contorno']), sum(p[1] for p in e['contorno']) / len(e['contorno'])) for e in mundo.edificios()]; cerca = [e['contorno'] for e, x, z in casas if cabe(x, z, 30)]
    vias = [(c, parte(c['puntos'], 3)) for c in mundo.calles() if any(cabe(*p, 25) for p in parte(c['puntos'], 10))]; ejes = [p for c, L in vias for p in L]
    T = Malla('Terreno'); N = max(8, int(lado / 4)); g = lambda i, j: (cx - R + lado * i / N, cz - R + lado * j / N)
    for i in range(N):
        for j in range(N): T.cara('tierra', *[(x, z, mundo.altura(x, z) - .12) for x, z in (g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1))])
    hechos.append(T.objeto(col, True)); C = Malla('Calles')
    for orden, (c, L) in enumerate(vias):
        N2 = []
        for i, p in enumerate(L): a, b = L[max(0, i - 1)], L[min(len(L) - 1, i + 1)]; d = math.dist(a, b) or 1; N2.append((-(b[1] - a[1]) / d, (b[0] - a[0]) / d))
        w = c['ancho'] / 2; e = .002 * (orden % 9); peaton = c['tipo'] == 'pedestrian'
        for i in range(len(L) - 1):
            if not cabe(*L[i]): continue
            F = lambda k, o, h: (L[k][0] + N2[k][0] * o, L[k][1] + N2[k][1] * o, mundo.altura(*L[k]) + h)
            C.cara('acera' if peaton else 'asfalto', F(i, -w, .03 + e), F(i + 1, -w, .03 + e), F(i + 1, w, .03 + e), F(i, w, .03 + e))
            if peaton: continue
            for s in (-1, 1): # acera con bordillo; se corta donde cruza otra calle
                x, z = L[i][0] + N2[i][0] * s * (w + .8), L[i][1] + N2[i][1] * s * (w + .8)
                if any(o is not L and any(math.dist((x, z), p) < v['ancho'] / 2 + 1 for p in o) for v, o in vias): continue
                q = [F(i, s * w, .17), F(i + 1, s * w, .17), F(i + 1, s * (w + 1.5), .17), F(i, s * (w + 1.5), .17)]; b = [F(i, s * w, 0), F(i + 1, s * w, 0), F(i + 1, s * w, .17), F(i, s * w, .17)]
                C.cara('acera', *(q if s > 0 else q[::-1])); C.cara('granito', *(b[::-1] if s > 0 else b))
    hechos.append(C.objeto(col)); y0 = lambda p: mundo.altura(*p); n = 0
    for e, x, z in casas:
        if not cabe(x, z): continue
        P = e['contorno']; az = random.Random(e['id']); M = Malla('Casa_%04d' % e['id']); muro = az.choices(['cal', 'ocre', 'ladrillo', 'granito'], [7, 2, 1, 1])[0]; K = len(P); suelo = max(y0(p) for p in P); lados = []
        for i in range(K):
            p, q = P[i], P[(i + 1) % K]; L = math.dist(p, q)
            if L < .15: continue
            m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); o = ((q[1] - p[1]) / L, -(q[0] - p[0]) / L); f = (m[0] + o[0] * .7, m[1] + o[1] * .7)
            lados.append((p, q, L, any(dentro(*f, Q) for Q in cerca if Q is not P), min((math.dist(m, r) for r in ejes), default=99)))
        libres = [l for l in lados if not l[3] and l[2] > 2.2]; calle = min(libres, key=lambda l: l[4]) if libres else None
        for l in lados:
            if l[3]: L = l[2]; b, t = min(y0(p) for p in P) - .6, suelo + e['plantas'] * PLANTA + .25; M.cara(muro, (*l[0], b), (*l[1], b), (*l[1], t), (*l[0], t), uv=[(0, b), (L, b), (L, t), (0, t)])  # medianera: sin huecos
            else: fachada(M, l[0], l[1], y0, suelo, e['plantas'], muro, l is calle)
        tejado(M, P, suelo + e['plantas'] * PLANTA + .25); hechos.append(M.objeto(col)); n += 1
    A = Malla('Arboles')
    for x, z, r in mundo.arboles():
        if not cabe(x, z) or any(dentro(x, z, Q) for Q in cerca): continue
        y = mundo.altura(x, z); h = r * 1.5 + 1.2; A.caja('tronco', (x, z), (1, 0), .1 + r * .02, .1 + r * .02, y - .2, y + h); az = random.Random(int(x * 10)); anillo = lambda k, t, s: [(x + math.cos(i * math.tau / 9 + k) * r * s * az.uniform(.8, 1.1), z + math.sin(i * math.tau / 9 + k) * r * s * az.uniform(.8, 1.1), y + h + r * t) for i in range(9)]
        F = [anillo(k * .3, t, s) for k, (t, s) in enumerate(((-.75, .35), (-.3, .9), (.25, 1), (.75, .6), (.98, .12)))]
        for a, b in zip(F, F[1:]):
            for i in range(9): A.cara('hoja', a[i], b[i], b[(i + 1) % 9], a[(i + 1) % 9])
    hechos.append(A.objeto(col, True)); return n, [o for o in hechos if o]

def foto(cx, cz, lado, ruta, muestras):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = muestras; s.cycles.use_denoising = False; s.render.resolution_x, s.render.resolution_y = 1280, 720; s.render.filepath = ruta; s.view_settings.view_transform = 'AgX'
    w = bpy.data.worlds.new('Cielo'); s.world = w; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .60, .92, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
    l = bpy.data.lights.new('Sol', 'SUN'); l.energy = 4.2; l.angle = .009; l.color = (1, .9, .76); o = bpy.data.objects.new('Sol', l); o.rotation_euler = (math.radians(50), 0, math.radians(38)); s.collection.objects.link(o)
    c = bpy.data.cameras.new('Camara'); c.lens = 32; c.clip_end = 3000; k = bpy.data.objects.new('Camara', c); s.collection.objects.link(k); s.camera = k
    y = mundo.altura(cx, cz); k.location = (cx - lado * .42, -(cz + lado * .5), y + lado * .3); v = bpy.data.objects.new('Mira', None); v.location = (cx, -cz, y); s.collection.objects.link(v); t = k.constraints.new('TRACK_TO'); t.target = v; t.track_axis = 'TRACK_NEGATIVE_Z'; t.up_axis = 'UP_Y'
    bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('--x', type=float, default=90); a.add_argument('--z', type=float, default=100); a.add_argument('--lado', type=float, default=160); a.add_argument('--foto', action='store_true'); a.add_argument('--muestras', type=int, default=24)
    a.add_argument('--salida', default=os.path.join(mundo.RAIZ, 'unreal', 'salida')); o = a.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]); os.makedirs(o.salida, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True); col = bpy.data.collections.new('Pueblo'); bpy.context.scene.collection.children.link(col); bpy.context.scene.unit_settings.system = 'METRIC'
    n, objs = monta(o.x, o.z, o.lado, col); base = os.path.join(o.salida, 'pueblo_%d_%d' % (o.x, o.z)); caras = sum(len(x.data.polygons) for x in objs); print('casas', n, 'objetos', len(objs), 'caras', caras)
    assert n and caras; bpy.ops.export_scene.gltf(filepath=base + '.glb', export_format='GLB', export_apply=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(base + '.blend'), compress=True)
    if o.foto: foto(o.x, o.z, o.lado, os.path.abspath(base + '.png'), o.muestras)
