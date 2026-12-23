"""Postać gry: kotek albo ryś. Użycie: python pet.py kotek|rys <katalog wyjściowy>
Rzeźba z SDF -> remesh w Blenderze -> UV -> maska umaszczenia -> szkielet -> GLB."""
import sys, os, math
import numpy as np
import bpy
from mathutils import Vector
from skimage import measure
from sdf import *

KIND, OUT = sys.argv[1], sys.argv[2]
LYNX = KIND == 'rys'
S = (-1, 1)

# ---------- rzeźba ----------
def head(p):
    d = ellipsoid(p, (0, 0.0, 1.43), (0.61, 0.52, 0.50))
    for s in S:
        d = smin(d, ellipsoid(p, (s * 0.33, -0.10, 1.27), (0.31, 0.32, 0.25)), 0.16)
    d = smin(d, ellipsoid(p, (0, -0.30, 1.22), (0.24, 0.24, 0.16)), 0.12)
    for s in S:
        d = smin(d, ellipsoid(p, (s * 0.085, -0.505, 1.215), (0.115, 0.085, 0.085)), 0.05)
    d = smin(d, sphere(p, (0, -0.45, 1.135), 0.075), 0.06)
    for s in S:   # oczodoły
        d = smax(d, -ellipsoid(p, (s * 0.245, -0.57, 1.39), (0.165, 0.09, 0.19)), 0.06)
    if LYNX:      # bokobrody rysia
        for s in S:
            d = smin(d, round_cone(flat(p, (s * .5, 0, 1.2), (1, 1.25, 1)), (s * 0.47, -0.05, 1.27), (s * 0.70, -0.06, 0.96), 0.17, 0.02), 0.08)
            d = smin(d, round_cone(flat(p, (s * .5, 0, 1.2), (1, 1.25, 1)), (s * 0.50, 0.00, 1.38), (s * 0.80, 0.02, 1.16), 0.15, 0.02), 0.07)
    return d

EAR_TOP = (0.50, 0.02, 2.20) if LYNX else (0.47, 0.02, 2.10)
EX = 0.325   # podstawa ucha
def ear(p, s):
    c = (s * EX, 0.0, 1.78)
    q = flat(p, c, (1, 0.62, 1))
    d = round_cone(q, (s * (EX - .02), 0.03, 1.74), (s * EAR_TOP[0], EAR_TOP[1], EAR_TOP[2]), 0.215, 0.048) * 0.75
    q2 = flat(p, c, (1, 0.75, 1))
    inn = round_cone(q2, (s * (EX - .008), -0.172, 1.79), (s * (EAR_TOP[0] - 0.03), -0.132, EAR_TOP[2] - 0.11), 0.130, 0.018) * 0.8
    d = smax(d, -inn, 0.03)
    if LYNX:
        d = smin(d, round_cone(p, (s * 0.495, 0.03, 2.17), (s * 0.565, 0.07, 2.42), 0.030, 0.006), 0.035)
    return d

def torso(p):
    d = ellipsoid(p, (0, 0.03, 0.66), (0.335, 0.29, 0.40))
    d = smin(d, ellipsoid(p, (0, -0.04, 0.50), (0.345, 0.30, 0.29)), 0.14)
    return smin(d, ellipsoid(p, (0, 0.0, 0.98), (0.22, 0.20, 0.16)), 0.10)

ARM = [(0.255, 0.0, 0.895), (0.435, -0.02, 0.73), (0.565, -0.05, 0.56)]
def arm(p, s):
    a, b, c = [(s * x, y, z) for x, y, z in ARM]
    d = round_cone(p, a, b, 0.115, 0.102)
    d = smin(d, round_cone(p, b, c, 0.102, 0.112), 0.03)
    for i, t in enumerate((-0.055, 0, 0.055)):   # paluszki
        d = smin(d, sphere(p, (s * (0.60 + 0.012 * (i == 1)), -0.085 + t * 1.05, 0.495 + abs(t) * .15), 0.058), 0.03)
    return d

def leg(p, s):
    d = round_cone(p, (s * 0.175, 0.03, 0.36), (s * 0.20, 0.0, 0.13), 0.165, 0.125)
    d = smin(d, ellipsoid(p, (s * 0.21, -0.10, 0.095), (0.140, 0.195, 0.10)), 0.06)
    for t in (-0.075, 0, 0.075):
        d = smin(d, sphere(p, (s * 0.21 + t, -0.255 + abs(t) * 0.35, 0.075), 0.062), 0.03)
    return d

if LYNX: TAIL = [(0, 0.24, 0.40), (0, 0.35, 0.44), (0, 0.44, 0.52), (0, 0.50, 0.62), (0, 0.53, 0.72)]
else:    TAIL = [(0, 0.24, 0.36), (0, 0.45, 0.33), (0, 0.63, 0.42), (0.02, 0.72, 0.62), (0.05, 0.72, 0.84), (0.05, 0.64, 1.04)]
TR = [0.10, 0.115, 0.125, 0.125, 0.10] if LYNX else [0.080, 0.080, 0.084, 0.088, 0.092, 0.070]
def tail(p):
    d = None
    for i in range(len(TAIL) - 1):
        e = round_cone(p, TAIL[i], TAIL[i + 1], TR[i], TR[i + 1])
        d = e if d is None else smin(d, e, 0.05)
    return d

PARTS = {'head': head, 'torso': torso, 'tail': tail}
for s, n in ((1, 'L'), (-1, 'R')):
    PARTS['ear' + n] = lambda p, s=s: ear(p, s)
    PARTS['arm' + n] = lambda p, s=s: arm(p, s)
    PARTS['leg' + n] = lambda p, s=s: leg(p, s)

def body(p):
    d = smin(PARTS['torso'](p), PARTS['head'](p), 0.07)
    for n in 'LR':
        d = smin(d, PARTS['ear' + n](p), 0.05)
        d = smin(d, PARTS['arm' + n](p), 0.06)
        d = smin(d, PARTS['leg' + n](p), 0.07)
    return smin(d, PARTS['tail'](p), 0.05)

# ---------- siatka ----------
vox = 0.0145
lo, hi = np.array([-1.0, -0.85, -0.08]), np.array([1.0, 1.0, 2.6])
ax = [np.arange(lo[i], hi[i], vox) for i in range(3)]
G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
D = np.concatenate([body(c) for c in np.array_split(G, 24)]).reshape([len(a) for a in ax])
v, f, _, _ = measure.marching_cubes(D, 0.0, spacing=(vox,) * 3); v += lo
print('mc', len(v), len(f))

bpy.ops.wm.read_factory_settings(use_empty=True)
me = bpy.data.meshes.new('body'); me.from_pydata(v.tolist(), [], f[:, ::-1].tolist()); me.update()
ob = bpy.data.objects.new('body', me); bpy.context.collection.objects.link(ob)
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = 17000 / len(f); m.use_symmetry = False
bpy.ops.object.modifier_apply(modifier='d')
me = ob.data
co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
for _ in range(2):   # lekkie wygładzenie siatki + powrót na idealną powierzchnię
    nb = np.zeros_like(co); cnt = np.zeros(len(co))
    e = np.zeros(len(me.edges) * 2, int); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2)
    np.add.at(nb, e[:, 0], co[e[:, 1]]); np.add.at(nb, e[:, 1], co[e[:, 0]])
    np.add.at(cnt, e[:, 0], 1); np.add.at(cnt, e[:, 1], 1)
    co = co * 0.5 + nb / cnt[:, None] * 0.5
    for _ in range(3): co -= grad(body, co) * body(co)[:, None]
me.vertices.foreach_set('co', co.ravel()); me.update()
nor = grad(body, co)
vol = np.einsum('ij,ij->i', nor, np.array([x.normal[:] for x in me.vertices])).mean()
if vol < 0: me.flip_normals()
print('mesh', len(me.vertices), len(me.polygons), 'normal agreement', round(float(vol), 3))

# ---------- UV ----------
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=0.008, area_weight=0.6)
bpy.ops.object.mode_set(mode='OBJECT')

# ---------- maska umaszczenia: R=wzór, G=jasne partie, B=różowa skórka ----------
def coat(p, n):
    x, y, z = p.T; ax = np.abs(x); warp = (noise3(p * 7, 3) - 0.5)
    dh = PARTS['head'](p); dt = PARTS['torso'](p)
    is_head = smoothstep(0.03, -0.0, dh - 0.0) * smoothstep(1.02, 1.10, z)
    ears = np.minimum(PARTS['earL'](p), PARTS['earR'](p)); is_ear = smoothstep(0.03, 0.0, ears) * smoothstep(1.80, 1.88, z)
    tl = PARTS['tail'](p); is_tail = smoothstep(0.02, 0.0, tl) * smoothstep(0.26, 0.32, y)
    arms = np.minimum(PARTS['armL'](p), PARTS['armR'](p)); is_arm = smoothstep(0.02, 0.0, arms) * smoothstep(0.34, 0.40, ax) * (1 - is_head)
    legs = np.minimum(PARTS['legL'](p), PARTS['legR'](p)); is_leg = smoothstep(0.02, 0.0, legs) * smoothstep(0.34, 0.26, z)
    # jasne partie: pyszczek, broda, brzuch, łapki, okolice oczu
    light = smoothstep(0.02, -0.03, ellipsoid(p, (0, -0.47, 1.17), (0.27 + 0.05 * LYNX, 0.30, 0.165)) + warp * 0.03)
    for s in S:
        light = np.maximum(light, 0.85 * smoothstep(0.03, -0.02, ellipsoid(p, (s * 0.25, -0.5, 1.40), (0.19, 0.2, 0.22)) + warp * .03))
        if LYNX: light = np.maximum(light, smoothstep(0.05, -0.05, ellipsoid(p, (s * 0.58, -0.12, 1.13), (0.24, 0.2, 0.17))))
    light = np.maximum(light, smoothstep(0.03, -0.04, ellipsoid(p, (0, -0.30, 0.62), (0.215, 0.22, 0.36)) + warp * 0.05) * (1 - is_head))
    light = np.maximum(light, is_arm * smoothstep(0.62, 0.575, z + warp * .03))
    light = np.maximum(light, is_leg * smoothstep(0.17, 0.12, z + warp * .04))
    # wzór
    pat = np.zeros(len(p))
    for x0, w, z0, z1 in ((0, .030, 1.66, 1.93), (0.105, .026, 1.68, 1.90)):   # paski na czole ("M")
        pat = np.maximum(pat, smoothstep(w, w * .55, np.abs(ax - x0 - (z - 1.7) * 0.10 * (x0 > 0))) * smoothstep(z0, z0 + .05, z) * smoothstep(z1 + .05, z1 - .02, z) * (y < 0.25))
    for zc, tilt, w in ((1.36, .28, .027), (1.24, .16, .025)):                 # paski na policzkach
        pat = np.maximum(pat, smoothstep(w, w * .5, np.abs(z - zc - (ax - .5) * tilt + warp * .02)) * smoothstep(0.44, 0.50, ax) * smoothstep(.22, .12, y) * is_head)
    if LYNX:
        q = p * 8.2; best = np.full(len(p), 9.0)          # cętki
        base = np.floor(q); rng = np.random.default_rng(5); tab = rng.random((4096, 4))
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    c = base + [dx, dy, dz]; ci = c.astype(np.int64)
                    h = tab[(ci[:, 0] * 73856093 ^ ci[:, 1] * 19349663 ^ ci[:, 2] * 83492791) & 4095]
                    dist = np.linalg.norm(q - c - 0.2 - h[:, :3] * 0.6, axis=1) - (0.13 + 0.16 * h[:, 3])
                    best = np.minimum(best, dist)
        spots = smoothstep(0.08, -0.05, best)
        pat = np.maximum(pat, spots * (1 - is_head) * (1 - is_ear) * 0.92)
        pat = np.maximum(pat, spots * is_head * smoothstep(0.12, 0.28, y) * 0.55)
        pat = np.maximum(pat, is_ear * smoothstep(2.10, 2.20, z)); pat = np.maximum(pat, is_ear * smoothstep(.02, .07, y) * .55)
        pat = np.maximum(pat, is_tail * smoothstep(0.57, 0.63, z))
        pat = np.maximum(pat, 0.9 * smoothstep(.035, .012, np.abs(z - 1.045 - (0.74 - ax) * 0.35)) * smoothstep(.50, .56, ax) * is_head)
    else:
        band = np.abs(((z + ax * 0.16 + warp * 0.10) * 6.6) % 1 - 0.5)
        pat = np.maximum(pat, smoothstep(0.23, 0.15, band) * smoothstep(0.14, 0.24, ax + np.maximum(y, 0) * 1.2) * (1 - is_head) * (1 - is_arm) * (1 - is_leg) * (1 - is_tail) * (z > .3))
        ta = np.sqrt((y - .24) ** 2 + (z - .36) ** 2) + np.maximum(z - .5, 0) * .5
        pat = np.maximum(pat, is_tail * smoothstep(0.24, 0.16, np.abs((ta * 6.2) % 1 - 0.5))); pat = np.maximum(pat, is_tail * smoothstep(0.93, 0.98, z))
        pat = np.maximum(pat, is_arm * smoothstep(0.24, 0.16, np.abs(((z - ax) * 5.5) % 1 - .5)) * .9)
        for zc in (1.72, 1.56):
            pat = np.maximum(pat, smoothstep(.034, .018, np.abs(z - zc)) * smoothstep(.10, .25, y) * is_head)
    # różowe: wnętrze uszu, poduszki łap
    pink = np.zeros(len(p))
    for s in S:
        c = (s * EX, 0.0, 1.78); q2 = flat(p, c, (1, 0.75, 1))
        inn = round_cone(q2, (s * (EX - .008), -0.172, 1.79), (s * (EAR_TOP[0] - 0.03), -0.132, EAR_TOP[2] - 0.11), 0.130, 0.018)
        pink = np.maximum(pink, smoothstep(0.012, -0.004, inn) * (n[:, 1] < 0.35))
        pink = np.maximum(pink, smoothstep(0.012, -0.006, ellipsoid(p, (s * .21, -.08, 0.0), (.075, .075, .05))))
        for t in (-0.075, 0, 0.075):
            pink = np.maximum(pink, smoothstep(0.01, -0.005, sphere(p, (s * 0.21 + t, -0.245 + abs(t) * 0.35, 0.012), 0.033)))
    light = light * (1 - pink); pat = pat * (1 - pink) * (1 - light * 0.93)
    return np.stack([pat, light, pink], 1)

def raster_uv(me, size, fn):
    """Liczy fn(pozycja, normalna) dla każdego teksela."""
    me.calc_loop_triangles(); uv = me.uv_layers.active.data
    P = np.full((size, size, 3), np.nan); N = np.zeros((size, size, 3))
    for t in me.loop_triangles:
        a, b, c = [np.array(uv[l].uv[:]) * size - 0.5 for l in t.loops]; ia, ib, ic = t.vertices
        x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, size - 1), min(y1, size - 1)
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-9: continue
        l1 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den
        l2 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den; l3 = 1 - l1 - l2
        ok = (l1 > -0.02) & (l2 > -0.02) & (l3 > -0.02)
        if not ok.any(): continue
        w = np.stack([l1[ok], l2[ok], l3[ok]], 1)
        P[Y[ok], X[ok]] = w @ co[[ia, ib, ic]]; N[Y[ok], X[ok]] = w @ nor[[ia, ib, ic]]
    m = ~np.isnan(P[..., 0]); val = np.zeros((size, size, 3)); val[m] = fn(P[m], N[m])
    from scipy import ndimage
    idx = ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True)   # dylatacja wysp
    return val[idx[0], idx[1]]

from PIL import Image
tex = raster_uv(me, 1536, coat)
Image.fromarray((np.clip(tex[::-1], 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{KIND}-maska.webp', quality=88, method=6)

# ---------- AO i długość futra w kolorach wierzchołków ----------
ao = np.zeros(len(co))
for h in (0.03, 0.07, 0.13, 0.22): ao += np.clip((h - body(co + nor * h)) / h, 0, 1) * 0.25
ao = 1 - np.clip(ao, 0, 1) * 0.85
x, y, z = co.T; axx = np.abs(x)
fur = np.full(len(co), 0.62)
face = smoothstep(0.10, -0.12, ellipsoid(co, (0, -0.52, 1.30), (0.40, 0.25, 0.30)))
fur = fur * (1 - face * 0.72)
fur = np.where((z > 1.05) & (z < 1.5) & (axx > .4), np.maximum(fur, 0.62 + 0.38 * smoothstep(.40, .56, axx) * smoothstep(1.5, 1.3, z)), fur)
fur = np.maximum(fur, smoothstep(0.03, -.05, ellipsoid(co, (0, -0.22, 0.90), (0.24, 0.18, 0.16))) * 0.95)       # kryza na piersi
fur = np.where(tail(co) < 0.02, np.maximum(fur, 0.55 + 0.45 * smoothstep(.3, .5, y)), fur)
hands = np.minimum(np.minimum(sphere(co, (.60, -.08, .5), .12), sphere(co, (-.60, -.08, .5), .12)), np.minimum(ellipsoid(co, (.21, -.12, .06), (.15, .24, .1)), ellipsoid(co, (-.21, -.12, .06), (.15, .24, .1))))
fur = np.where(hands < 0.04, 0.34, fur)
earm = np.minimum(PARTS['earL'](co), PARTS['earR'](co)) < 0.01
fur = np.where(earm & (z > 1.86), 0.34, fur)
c = coat(co, nor); fur = fur * (1 - c[:, 2] * 0.96)
if LYNX: fur = np.where(z > 2.24, 0.55, fur)
for s in S:
    e_ = ellipsoid(co, (s * .243, -.45, 1.392), (.165, .16, .195)); fur = np.minimum(fur, 0.05 + 0.5 * smoothstep(0.0, 0.075, e_))
fur = np.where((z < 0.02), 0.05, fur)
col = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
col.data.foreach_set('color', np.stack([ao, fur, np.zeros_like(ao), np.ones_like(ao)], 1).astype(np.float32).ravel())
me.color_attributes.active_color = col

# ---------- szkielet: wszystkie kości pionowo, więc w glTF mają zerowy obrót spoczynkowy ----------
B = {'hips': ((0, 0.02, 0.40), None), 'spine': ((0, 0.02, 0.62), 'hips'), 'chest': ((0, 0.01, 0.84), 'spine'), 'head': ((0, 0.0, 1.06), 'chest')}
for s, n in ((1, 'L'), (-1, 'R')):
    B['ear' + n] = ((s * EX, 0.02, 1.76), 'head')
    B['armU' + n] = ((s * ARM[0][0], ARM[0][1], ARM[0][2]), 'chest'); B['armL' + n] = ((s * ARM[1][0], ARM[1][1], ARM[1][2]), 'armU' + n)
    B['hand' + n] = ((s * 0.58, -0.07, 0.53), 'armL' + n)
    B['leg' + n] = ((s * 0.175, 0.03, 0.34), 'hips'); B['foot' + n] = ((s * 0.205, 0.0, 0.12), 'leg' + n)
for i in range(len(TAIL) - 1): B[f'tail{i+1}'] = (TAIL[i], f'tail{i}' if i else 'hips')
arm_d = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', arm_d); bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for n, (h, par) in B.items():
    b = arm_d.edit_bones.new(n); b.head = h; b.tail = (h[0], h[1], h[2] + 0.08); b.roll = 0
    if par: b.parent = arm_d.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')

# wagi: miękkie przypisanie do części + podział wzdłuż kończyn
names = list(PARTS); dd = np.stack([PARTS[n](co) for n in names], 1)
part = np.exp(-(dd - dd.min(1, keepdims=True)) / 0.022); part /= part.sum(1, keepdims=True)
W = {n: np.zeros(len(co)) for n in B}
P = dict(zip(names, part.T))
neck = smoothstep(0.98, 1.14, z)
W['head'] += P['head'] * np.maximum(neck, .0); W['chest'] += P['head'] * (1 - neck)
t1, t2 = smoothstep(0.42, 0.64, z), smoothstep(0.66, 0.90, z)
W['hips'] += P['torso'] * (1 - t1); W['spine'] += P['torso'] * t1 * (1 - t2); W['chest'] += P['torso'] * t1 * t2
for s, n in ((1, 'L'), (-1, 'R')):
    e = smoothstep(1.72, 1.90, z); W['ear' + n] += P['ear' + n] * e; W['head'] += P['ear' + n] * (1 - e)
    a = V(*ARM[0]) * [s, 1, 1]; b = V(*ARM[2]) * [s, 1, 1]; t = (co - a) @ (b - a) / ((b - a) @ (b - a))
    sh = smoothstep(-0.05, 0.22, t); el = smoothstep(0.38, 0.66, t)
    W['chest'] += P['arm' + n] * (1 - sh); W['armU' + n] += P['arm' + n] * sh * (1 - el); W['armL' + n] += P['arm' + n] * sh * el
    k = smoothstep(0.40, 0.26, z); ft = smoothstep(0.17, 0.09, z)
    W['hips'] += P['leg' + n] * (1 - k); W['leg' + n] += P['leg' + n] * k * (1 - ft); W['foot' + n] += P['leg' + n] * k * ft
T = np.array(TAIL); seg = len(TAIL) - 1; bd = np.full(len(co), 9.); bt = np.zeros(len(co))
for i in range(seg):
    ba = T[i + 1] - T[i]; t = np.clip((co - T[i]) @ ba / (ba @ ba), 0, 1); d = np.linalg.norm(co - T[i] - np.outer(t, ba), axis=1)
    m_ = d < bd; bd = np.where(m_, d, bd); bt = np.where(m_, i + t, bt)
for i in range(seg):
    lo_ = np.clip(bt - i + 0.5, 0, 1) if i else np.ones(len(co)); hi_ = np.clip(bt - i - 0.5, 0, 1) if i < seg - 1 else 0
    W[f'tail{i+1}'] += P['tail'] * (lo_ - hi_)
for n, w in W.items():
    g = ob.vertex_groups.new(name=n)
    for i in np.nonzero(w > 0.004)[0]: g.add([int(i)], float(w[i]), 'REPLACE')
ob.parent = rig; am = ob.modifiers.new('a', 'ARMATURE'); am.object = rig
for poly in me.polygons: poly.use_smooth = True
me.normals_split_custom_set_from_vertices(nor.tolist())
mat = bpy.data.materials.new('futro'); me.materials.append(mat)

# ---------- dodatki twarzy na kości głowy ----------
def sdf_mesh(name, fn, lo, hi, vox, rgb, tris=500):
    ax = [np.arange(lo[i], hi[i], vox) for i in range(3)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    vv, ff, _, _ = measure.marching_cubes(fn(g).reshape([len(a) for a in ax]), 0.0, spacing=(vox,) * 3); vv += np.array(lo)
    mm = bpy.data.meshes.new(name); mm.from_pydata(vv.tolist(), [], ff[:, ::-1].tolist()); mm.update()
    o = bpy.data.objects.new(name, mm); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / len(ff)); bpy.ops.object.modifier_apply(modifier='d')
    c2 = np.array([v.co[:] for v in o.data.vertices]); nn = grad(fn, c2)
    if np.einsum('ij,ij->i', nn, np.array([v.normal[:] for v in o.data.vertices])).mean() < 0: o.data.flip_normals()
    for p_ in o.data.polygons: p_.use_smooth = True
    o.data.normals_split_custom_set_from_vertices(nn.tolist())
    mt = bpy.data.materials.new(name); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (*rgb, 1); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .3
    o.data.materials.append(mt); return o

def to_head(o, origin):
    o.data.transform(__import__('mathutils').Matrix.Translation(-Vector(origin)))
    o.parent = rig; o.parent_type = 'BONE'; o.parent_bone = 'head'
    bpy.context.view_layer.update(); o.matrix_world = __import__('mathutils').Matrix.Translation(Vector(origin))

nose = sdf_mesh('nose', lambda p: smin(smin(ellipsoid(p, (.032, -.598, 1.292), (.045, .034, .030)), ellipsoid(p, (-.032, -.598, 1.292), (.045, .034, .030)), .03), ellipsoid(p, (0, -.600, 1.266), (.026, .030, .028)), .03), (-.12, -.68, 1.2), (.12, -.52, 1.36), .005, (.75, .22, .26), 700)
to_head(nose, (0, -.59, 1.28))
def surf_y(x_, z_):  # punkt na przedzie pyszczka
    lo_, hi_ = -1.0, 0.0
    for _ in range(40):
        mid = (lo_ + hi_) / 2
        if head(np.array([[x_, mid, z_]]))[0] > 0: lo_ = mid
        else: hi_ = mid
    return (lo_ + hi_) / 2
pts = []
for i in range(25):
    t = i / 24 * 2 - 1; xx = t * 0.155; zz = 1.196 - 0.040 * math.sin(abs(t) * math.pi) + 0.018 * abs(t) ** 3
    pts.append((xx, surf_y(xx, zz) - 0.004, zz))
def curve(name, plist, r, rgb, taper=False, res=4):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res // 2; cu.use_fill_caps = True
    for pl in plist:
        sp = cu.splines.new('POLY'); sp.points.add(len(pl) - 1)
        for i, q in enumerate(pl): sp.points[i].co = (*q, 1); sp.points[i].radius = (1 - 0.8 * i / (len(pl) - 1)) if taper else (0.55 + 0.45 * math.sin(math.pi * i / (len(pl) - 1)) ** .5)
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    mm = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    o = bpy.data.objects.new(name, mm); bpy.context.collection.objects.link(o)
    for p_ in mm.polygons: p_.use_smooth = True
    mt = bpy.data.materials.new(name); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (*rgb, 1); mm.materials.append(mt); return o
stem = [(0, surf_y(0, z_) - .004, z_) for z_ in np.linspace(1.262, 1.196, 6)]
to_head(curve('mouth', [pts, stem], .0085, (.10, .035, .04)), (0, -.58, 1.19))
wh = []
for s in S:
    for k, (dz, dx) in enumerate(((.035, 0), (0, .02), (-.035, 0))):
        x0, z0 = s * .135, 1.225 + dz * .9; y0 = surf_y(x0, z0) + .01
        wh.append([(x0 + s * t * (.44 + dx), y0 + t * .06 + t * t * .16, z0 + dz * 2.6 * t - .07 * t * t) for t in np.linspace(0, 1, 9)])
to_head(curve('whiskers', wh, .0052, (1, 1, 1), True), (0, -.5, 1.2))

bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{KIND}.blend')
bpy.ops.export_scene.gltf(filepath=f'{OUT}/{KIND}.glb', export_format='GLB', export_yup=True, export_animations=False, export_skins=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_image_format='NONE')
print('ok', os.path.getsize(f'{OUT}/{KIND}.glb') // 1024, 'KB')
