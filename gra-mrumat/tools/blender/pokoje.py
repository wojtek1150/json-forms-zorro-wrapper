"""Pokoje: render w Cycles + lekka geometria pod rzutowanie tekstury z kamery.
python pokoje.py <pokój> <out> [skala] [próbki] [noc]"""
import sys, os, json, struct
from kit import *
import addon_utils; addon_utils.enable('cycles')
ROOM, OUT = sys.argv[1], sys.argv[2]; K = float(sys.argv[3]); SPP = int(sys.argv[4]); NIGHT = len(sys.argv) > 5
rng = np.random.default_rng(11); U = rng.uniform
CAM, AIM, FOV, ASP = (0, -10.5, 2.0), (0, 0, 1.35), 34, 1.6
GEO = []   # duże obiekty eksportowane do gry
white = mat('#fffaf2', .5); red = mat('#ef4b57', .5); yel = mat('#ffcb3d', .5); teal = mat('#18a297', .5); blue = mat('#4a8df0', .5); pink = mat('#ff9cb8', .6); green = mat('#5bb65c', .7); dgreen = mat('#2f8f57', .7); orange = mat('#ff8d45', .5); purple = mat('#8f74dc', .6); dark = mat('#45333b', .5); gold = mat('#f2b233', .25, .7); steel = mat('#dfe7ee', .22, .8); clay = mat('#d9774f', .75)

def nmat(c1, c2, scale=(1, 1, 1), detail=3, r=.6, bump=.0, kind='noise', c3=None, rough2=None):
    """Materiał proceduralny: drewno, tynk, tkanina, trawa."""
    m = bpy.data.materials.new('n'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; N = t.nodes.new; L = t.links.new
    co = N('ShaderNodeTexCoord'); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale; L(co.outputs['Object'], mp.inputs['Vector'])
    if kind == 'noise': x = N('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = 1; x.inputs['Detail'].default_value = detail; out = x.outputs[0]
    elif kind == 'wave': x = N('ShaderNodeTexWave'); x.inputs['Scale'].default_value = 1; x.inputs['Distortion'].default_value = 2.2; x.inputs['Detail'].default_value = detail; out = x.outputs[1]
    L(mp.outputs[0], x.inputs['Vector']); rp = N('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].position = .32; e[1].position = .68; e[0].color = (*hexc(c1), 1); e[1].color = (*hexc(c2), 1)
    L(out, rp.inputs[0]); L(rp.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = r
    if bump: q = N('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = .03; L(out, q.inputs['Height']); L(q.outputs[0], b.inputs['Normal'])
    m['key'] = 1; return m
WOOD = nmat('#c98a52', '#e0a86c', (1.2, 14, 14), 4, .5); WOODD = nmat('#8d5a39', '#a87149', (1.5, 16, 16), 4, .5); WOODL = nmat('#e9c08a', '#f5d6a6', (1.2, 12, 12), 4, .5); WOODV = nmat('#dca469', '#edbd84', (14, 14, 1.2), 4, .5)
def G(o): GEO.append(o); return o

def shell(wall, floor='plank', c1='#d79a62', c2='#e9b67e', wain=None, wz=1.3):
    w = G(box((0, 2.75, 3.4), (16, .3, 7.6), wall, 0)); w['wall'] = 1
    for s in (1, -1): G(box((s * 6.6, 0, 3.4), (.3, 9, 7.6), wall, 0))['wall'] = 1
    if floor == 'plank':
        for i in range(44): 
            x = -6.6 + i * .30; off = U(0, 2)
            for j in range(5): m = nmat(c1, c2, (9, .8, 9), 4, .42) if i < 1 else None; box((x, -6 + off + j * 2.4, -.05), (.292, 2.39, .1), PLK[rng.integers(len(PLK))], .006)
        G(box((0, 0, -.08), (14, 14, .1), PLK[0], 0))
    elif floor == 'check':
        for i in range(-11, 11):
            for j in range(-11, 5): box((i * .6 + .3, j * .6 + .3, -.05), (.594, .594, .1), (white, mat(c1, .35))[(i + j) % 2], .008)
        G(box((0, 0, -.08), (14, 14, .1), white, 0))
    box((0, 2.56, .13), (13, .08, .26), white, .02)
    if wain:
        for i in range(44): box((-6.6 + i * .30, 2.565, wz / 2 + .1), (.285, .06, wz), wain, .015)
        box((0, 2.53, wz + .12), (13, .13, .08), white, .02)
PLK = [nmat(a, b, (9, .8, 9), 4, .4) for a, b in (('#d99c63', '#e6b27b'), ('#cf9059', '#dfa66e'), ('#dda56e', '#ebbb87'), ('#d3965e', '#e2ab73'))]

def rug(c, r, cols, y=-.1):
    n = len(cols)
    for i, m in enumerate(cols): cone((c[0], c[1], .02 + i * .006), r * (1 - i / n), r * (1 - i / n) - .015, .03, m, 64, bev=.01)
def cushion(c, s, m, rot=(0, 0, 0)): return add(bm_mesh(lambda b: bmesh.ops.create_cube(b, size=1)), m, c, rot, s, sub=3)
def plant(c, h=1.2, pot=clay, kind='monstera', s=1.):
    x, y, z = c; lathe([(.001, 0), (.17 * s, 0), (.23 * s, .34 * s), (.25 * s, .36 * s), (.25 * s, .42 * s), (.20 * s, .42 * s), (.19 * s, .36 * s), (.001, .36 * s)], pot, c); g1 = [mat(k, .45) for k in ('#3f9d5a', '#57b56a', '#2f8a4e', '#74c47c')]
    if kind == 'monstera':
        for i in range(13):
            a = i * 2.4; l = h * U(.55, 1); r = .16 + .34 * U(.4, 1) * s; tip = (x + r * math.cos(a) * 1.3, y + r * math.sin(a) * .8, z + .36 * s + l); tube([(x, y, z + .36 * s), (x + r * .4 * math.cos(a), y + r * .3 * math.sin(a), z + .36 * s + l * .6), tip], .012 * s, g1[2])
            plate(heart(.17 * s * U(.8, 1.25)), .012, g1[i % 4], tip, (pi / 2 - .5 + U(-.3, .3), U(-.4, .4), a * .0 + U(-.8, .8)), .004)
    elif kind == 'snake':
        for i in range(9): a = i * 2.4; q = .10 * s; plate([(-.035, 0), (.035, 0), (.05, .5 * h), (0, h * U(.8, 1.1)), (-.05, .5 * h)], .014, g1[i % 4], (x + q * math.cos(a), y + q * math.sin(a), z + .34 * s), (pi / 2 + U(-.15, .15), U(-.15, .15), U(-.6, .6)), .004)
    else:
        for i in range(26): a = i * 2.4; r = .22 * s * math.sqrt(U(0, 1)); ball((x + r * math.cos(a), y + r * math.sin(a), z + .42 * s + U(0, h)), U(.07, .13) * s, g1[i % 4], 12)
def books(x0, x1, y, z, hmax=.42):
    x = x0; pal = [mat(k, .6) for k in ('#ef5b5b', '#ffcb3d', '#3fa7a0', '#4a8df0', '#ff9cb8', '#8f74dc', '#fff1d6', '#ff8d45', '#5bb65c')]
    while x < x1 - .05:
        w = U(.05, .11); h = hmax * U(.68, .98); m = pal[rng.integers(9)]
        if U() < .12: x += .08; continue
        box((x + w / 2, y, z + h / 2), (w - .006, .26, h), m, .01, (0, U(-.03, .03), 0)); box((x + w / 2, y - .131, z + h * .72), (w - .02, .004, .03), white if U() < .6 else gold, .001); x += w
def frame(c, w, h, fm, pic): box(c, (w + .12, .06, h + .12), fm, .02); o = box((c[0], c[1] - .032, c[2]), (w, .01, h), pic, 0); return o
def bunting(x0, x1, z, y=2.5, n=11, sag=.35):
    pts = []; pal = (red, yel, teal, blue, pink, orange)
    for i in range(n + 1): t = i / n; pts.append((x0 + (x1 - x0) * t, y, z - sag * 4 * t * (1 - t)))
    tube(pts, .010, white)
    for i in range(n): a = Vector(pts[i]).lerp(Vector(pts[i + 1]), .5); plate([(-.13, 0), (0, -.27), (.13, 0)], .014, pal[i % 6], tuple(a), (pi / 2, math.atan2(pts[i][2] - pts[i + 1][2], pts[i + 1][0] - pts[i][0]), 0), .004)
def bulbs(pts, n=16, col='#ffe2a0', e=9):
    cu = [Vector(p) for p in pts]; tube(pts, .008, dark)
    for i in range(n): t = i / (n - 1) * (len(cu) - 1); k = min(int(t), len(cu) - 2); p = cu[k].lerp(cu[k + 1], t - k); ball((p.x, p.y - .02, p.z - .06), .038, mat(col, .4, 0, e), 10)
def window(cx, cz, w, h, sky=('#8fd3f5', '#e2f6ff'), curtains=None, arch=False, night=False):
    y = 2.6
    sk = bpy.data.materials.new('sky'); sk.use_nodes = True; t = sk.node_tree; b = t.nodes['Principled BSDF']; co = t.nodes.new('ShaderNodeTexCoord'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); rp = t.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (*hexc(sky[1]), 1); rp.color_ramp.elements[1].color = (*hexc(sky[0]), 1); t.links.new(co.outputs['Generated'], sp.inputs[0]); t.links.new(sp.outputs[2], rp.inputs[0]); t.links.new(rp.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .45 if night else 1.15; b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    if arch: pts = [(-w / 2, -h / 2), (w / 2, -h / 2)] + [(w / 2 * math.cos(a), h / 2 - w / 2 + w / 2 * math.sin(a)) for a in np.linspace(0, pi, 24)]
    else: pts = rrect(w, h, .08)
    plate(pts, .02, sk, (cx, y - .02, cz), FR, 0)
    def hill(x, z, r, c):
        k = plate([(max(-w / 2 + .02, min(w / 2 - .02, x + r * math.cos(a))), max(-h / 2 + .02, z + r * .55 * math.sin(a))) for a in np.linspace(pi, 0, 26)][::-1] + [(max(-w / 2 + .02, x - r), -h / 2 + .02), (min(w / 2 - .02, x + r), -h / 2 + .02)], .006, mat(c, .8, 0, .25 if night else .75), (cx, y - .036 - U(0, .006), cz), FR, 0)
    if night:
        ball((cx + w * .22, y - .05, cz + h * .22), (.15, .01, .15), mat('#fff3c4', .5, 0, 3), 24); [ball((cx + U(-.45, .45) * w, y - .045, cz + U(-.05, .42) * h), (.013,) * 3, mat('#ffffff', .5, 0, 6), 6) for _ in range(22)]; hill(-.2 * w, -.42 * h, .7 * w, '#28407a'); hill(.3 * w, -.5 * h, .6 * w, '#1d3163')
    else:
        [ball((cx + dx * w, y - .045, cz + dz * h), (r, .012, r * .6), mat('#ffffff', .5, 0, 1.2), 14) for dx, dz, r in ((-.25, .22, .13), (-.17, .25, .11), (-.32, .20, .09), (.25, .08, .10), (.33, .07, .08))]; hill(-.25 * w, -.40 * h, .75 * w, '#9ad67d'); hill(.32 * w, -.48 * h, .65 * w, '#6fbf6a')
    M = Matrix.Translation((cx, y - .07, cz)) @ Euler(FR).to_matrix().to_4x4(); tube([M @ Vector((*p, 0)) for p in pts], .055, white, 1, True)
    box((cx, y - .07, cz), (.05, .05, h), white, .01); box((cx, y - .07, cz - h * .05), (w, .05, .05), white, .01); ball((cx, y - .09, cz - h * .05), .04, white, 12); G(box((cx, y - .12, cz - h / 2 - .05), (w + .35, .30, .08), white, .02))
    if curtains:
        for s in (1, -1):
            def f(b, s=s):
                n, k = 26, 14; g = [[b.verts.new((cx + s * (w / 2 + .32 - (.55 + .10 * math.sin(v * 3)) * u), y - .22 + .05 * math.sin(u * 26), cz + h / 2 + .22 - v * (h + .5))) for u in np.linspace(0, 1, n)] for v in np.linspace(0, 1, k)]
                for i in range(k - 1):
                    for j in range(n - 1): b.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]))
            G(add(bm_mesh(f), curtains))
        tube([(cx - w / 2 - .45, y - .22, cz + h / 2 + .24), (cx + w / 2 + .45, y - .22, cz + h / 2 + .24)], .025, gold); [ball((cx + s * (w / 2 + .47), y - .22, cz + h / 2 + .24), .05, gold, 14) for s in (1, -1)]

def light_area(loc, size, e, c=(1, 1, 1), aim=(0, 0, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; l.color = c; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; bpy.context.collection.objects.link(o)
def light_sun(rot, e, a, c): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.angle = a; l.color = c; o = bpy.data.objects.new('s', l); o.rotation_euler = rot; bpy.context.collection.objects.link(o)
def light_pt(loc, e, c, r=.1): l = bpy.data.lights.new('p', 'POINT'); l.energy = e; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('p', l); o.location = loc; bpy.context.collection.objects.link(o)
def world(c, e): w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*hexc(c), 1); b.inputs[1].default_value = e
def gobo():   # maska okienna: ciepła plama słońca na ścianie i podłodze
    for x in (-1.15, 0, 1.15): box((x + 5.6, -5.5, 5.2), (.10, .05, 3.0), dark, 0)

# =========================================================== pokoje
def salon():
    shell(nmat('#f7d9b9', '#f9dfc3', (3, 3, 3), 2, .9), 'plank', wain=mat('#4fb3a5', .55), wz=1.25)
    window(-.78, 3.02, 1.45, 1.75, curtains=mat('#ffb84d', .85), arch=True)
    frame((.98, 2.55, 2.92), .78, .78, WOODL, white); frame((.98, 2.55, 3.92), .42, .42, yel, mat('#bfe6e0')); plate(star(5, .13, .065), .02, red, (.98, 2.50, 3.92), FR, .005)
    bunting(-3.6, 3.6, 5.0, sag=.42, n=17)
    rug((0, -.1), 1.75, [mat(c, .95) for c in ('#ef6f6c', '#ffe9c9', '#4fb3a5', '#ffe9c9', '#ffcb3d')])
    # sofa po lewej
    vel = mat('#e86a6f', .85); G(box((-3.0, 1.55, .42), (2.5, 1.1, .42), vel, .14)); G(box((-3.0, 2.05, .95), (2.5, .36, 1.0), vel, .17)); [G(box((-3.0 + s * 1.27, 1.55, .62), (.34, 1.15, .62), vel, .15)) for s in (1, -1)]; [cushion((-3.0 + s * .55, 1.42, .72), (1.08, .95, .26), mat('#f07f82', .85)) for s in (1, -1)]
    cushion((-2.25, 1.45, 1.02), (.55, .24, .55), yel, (-.25, .15, .1)); cushion((-3.6, 1.5, 1.02), (.55, .24, .55), teal, (-.25, -.12, -.1)); [cone((-3 + sx * 1.1, 1.55 + sy * .4, .1), .05, .04, .2, WOODD) for sx in (1, -1) for sy in (1, -1)]
    # regał po prawej
    X = 3.05; G(box((X, 2.35, 1.55), (1.9, .06, 3.1), WOODV, .01)); [G(box((X + s * .95, 2.16, 1.55), (.07, .44, 3.1), WOODV, .015)) for s in (1, -1)]; [G(box((X, 2.16, z), (1.9, .44, .06), WOODL, .012)) for z in (.12, .78, 1.42, 2.06, 2.70, 3.10)]
    books(2.18, 3.4, 2.12, .81); books(2.6, 3.95, 2.12, 1.45); books(2.16, 3.0, 2.12, 2.09); ball((3.55, 2.1, 2.27), .17, mat('#6fb7ff', .3)); torus((3.55, 2.1, 2.27), .20, .012, gold, (0, 1.2, 0)); cone((3.55, 2.1, 2.10), .09, .03, .06, gold); ball((2.35, 2.1, 1.58), .13, pink); plant((3.45, 2.12, .81), .3, white, 'b', .42) if 0 else None
    for i, c in enumerate((red, yel, blue)): torus((3.72, 2.1, .84 + i * .075), .15 - i * .03, .037, c, s=24)
    plant((2.5, 2.1, 3.13), .4, yel, 'b', .55); plant((1.85, 1.75, 0), 1.35, clay, 'monstera', 1.05); plant((-1.55, 2.15, 0), 1.1, white, 'snake', .85)
    # klocki z cyframi i piłka
    for (x, y, z, c, r) in ((1.55, -.55, .19, red, .35), (1.98, -.35, .19, blue, -.2), (1.78, -.42, .57, yel, .12)): box((x, y, z), (.37, .37, .37), c, .045, (0, 0, r)); box((x - .02 + .185 * math.sin(r), y - .187 * math.cos(r), z), (.24, .012, .24), white, .02, (0, 0, r))
    def digit(ch, c, r, s=.26):
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = ch; cu.extrude = .008; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.size = s; cu.offset = .008; o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); o.location = c; o.rotation_euler = (pi / 2, 0, r); cu.materials.append(dark)
    digit('1', (1.53 + .193 * math.sin(.35), -.55 - .197 * math.cos(.35), .19), .35); digit('2', (1.96 - .193 * math.sin(.2), -.35 - .197 * math.cos(.2), .19), -.2); digit('3', (1.76 + .193 * math.sin(.12), -.42 - .197 * math.cos(.12), .57), .12)
    # lampa stojąca i żarówki
    cone((-1.72, 1.4, .02), .2, .19, .04, dark) if 0 else None; tube([(4.4, 1.6, 0), (4.4, 1.6, 2.4)], .025, gold); lathe([(.36, 0), (.24, .42)], mat('#fff0d0', .8, 0, 1.2), (4.4, 1.6, 2.2))
    light_area((-3.5, -7, 6.5), 4, 520, (1, .95, .88)); light_area((4.5, -6, 4.5), 4, 170, (.85, .93, 1)); light_sun((.95, .10, -.62), 2.6, .06, (1, .86, .66)); gobo(); world('#fff1e0', .55)

def kuchnia():
    shell(nmat('#ffe7a8', '#ffecb8', (3, 3, 3), 2, .9), 'check', '#7cc9bd')
    for i in range(-21, 22):       # kafelki
        for j in range(4): box((i * .33 + (j % 2) * .165, 2.585, 1.40 + j * .20), (.32, .03, .19), mat(('#ffffff', '#f3fbf9', '#e4f5f2')[rng.integers(3)], .18), .012)
    cab = mat('#2f9d93', .45); G(box((0, 2.15, .60), (13, .86, 1.0), cab, .02)); G(box((0, 2.10, 1.17), (13.2, 1.0, .12), WOODL, .03)); box((0, 1.78, .08), (13, .1, .16), dark, 0)
    for i in range(-7, 8):
        x = i * .86; box((x, 1.715, .50), (.80, .05, .66), mat('#38b0a5', .45), .03); box((x, 1.685, .50), (.60, .02, .46), cab, .02); box((x, 1.715, .97), (.80, .05, .20), mat('#38b0a5', .45), .03); ball((x, 1.66, .97), .035, gold, 14); ball((x + .30, 1.66, .74), .035, gold, 14)
    window(-.05, 3.35, 1.9, 1.5, curtains=mat('#ff7f6e', .85))
    fr = mat('#ff9e9e', .3); G(box((-2.55, 1.95, 1.55), (1.35, 1.1, 3.1), fr, .16)); box((-2.55, 1.39, 2.35), (1.25, .06, 1.30), mat('#ffadad', .3), .10); box((-2.55, 1.39, .92), (1.25, .06, 1.42), mat('#ffadad', .3), .10); [tube([(-2.05, 1.36, z - h), (-2.05, 1.28, z - h + .05), (-2.05, 1.28, z + h - .05), (-2.05, 1.36, z + h)], .03, steel) for z, h in ((2.15, .28), (1.2, .28))]
    for x, z, c in ((-2.9, 2.6, yel), (-2.65, 2.45, teal), (-2.8, 1.35, blue), (-2.5, 2.70, red)): ball((x, 1.35, z), (.06, .02, .06), c, 14)
    box((-2.72, 1.352, 1.10), (.34, .01, .40), white, .003, (0, .06, 0)); ball((-2.72, 1.345, 1.10), (.08, .01, .08), orange, 14)
    # kuchenka z garnkiem
    G(box((2.35, 2.0, .62), (1.25, 1.05, 1.16), white, .05)); box((2.35, 1.46, .55), (1.0, .04, .62), dark, .05); box((2.35, 1.43, .55), (.8, .02, .40), mat('#ffb45c', .3, 0, 1.6), .04); tube([(1.95, 1.40, .93), (2.75, 1.40, .93)], .025, steel); [cone((2.35 + i * .24, 1.45, 1.08), .05, .045, .06, red, 20, FR) for i in (-2, -1, 0, 1, 2)]; box((2.35, 1.95, 1.225), (1.2, .95, .03), dark, .01)
    lathe([(.28, 0), (.30, .02), (.30, .34), (.27, .34), (.26, .06), (.001, .05)], red, (2.1, 1.9, 1.25)); lathe([(.31, 0), (.22, .09), (.001, .12)], red, (2.1, 1.9, 1.60)); ball((2.1, 1.9, 1.75), .045, yel); [torus((2.1 + s * .33, 1.9, 1.48), .05, .017, dark, FR) for s in (1, -1)]; lathe([(.24, 0), (.26, .10), (.001, .02)], mat('#5a5f6b', .3, .6), (2.7, 1.8, 1.25))
    # półki
    for x, w, z in ((2.3, 1.7, 2.55), (2.3, 1.7, 3.35)): G(box((x, 2.40, z), (w, .42, .07), WOODL, .02))
    jars = [mat(c, .5) for c in ('#ff8d45', '#ffcb3d', '#ef5b5b', '#8f74dc', '#5bb65c')]
    for i in range(5): x = 1.62 + i * .33; cone((x, 2.38, 2.74), .115, .115, .28, jars[i], 24, bev=.03); cone((x, 2.38, 2.90), .10, .10, .06, WOODD, 24, bev=.01); box((x, 2.262, 2.74), (.13, .01, .10), white, .003)
    for i in range(4): cone((1.75 + i * .11, 2.42, 3.62), .20, .20, .025, (white, teal, pink, yel)[i], 32, (pi / 2, 0, pi / 2 - .5), .008)
    plant((2.75, 2.38, 3.38), .22, red, 'b', .62)
    # blat: owoce, deska, mikser
    lathe([(.001, 0), (.16, 0), (.36, .16), (.34, .17), (.15, .03), (.001, .03)], blue, (-1.42, 1.95, 1.23)); [ball((-1.42 + dx, 1.95 + dy, 1.45 + dz), .115, c, 18) for dx, dy, dz, c in ((-.14, 0, 0, red), (.13, -.02, 0, orange), (0, -.12, .02, green), (0, .08, .10, yel), (.02, -.02, .13, red))]
    box((1.32, 2.2, 1.55), (.42, .06, .60), WOODD, .04, (-.2, 0, 0)); lathe([(.12, 0), (.13, .02), (.12, .30), (.10, .30)], white, (1.42, 1.85, 1.23)); [tube([(1.42 + d, 1.85, 1.4), (1.42 + d * 2.2, 1.86, 1.78)], .02, m) for d, m in ((-.05, WOODD), (0, WOODL), (.05, WOODD))]; [ball((1.42 + d * 2.2, 1.86, 1.80), (.045, .02, .065), m, 12) for d, m in ((-.05, WOODD), (.05, WOODD))]
    # lampy, mata, miska
    for x in (-1.25, 1.25): tube([(x, .9, 7), (x, .9, 4.55)], .012, dark); lathe([(.36, 0), (.30, .16), (.10, .30), (.04, .34)], (yel, red)[x > 0], (x, .9, 4.22)); ball((x, .9, 4.26), .10, mat('#fff0c8', .4, 0, 8), 16)
    rug((0, -.1), 1.55, [mat(c, .95) for c in ('#ffcb3d', '#fff4dc', '#ff8d6e', '#fff4dc')])
    lathe([(.001, 0), (.26, 0), (.32, .02), (.25, .19), (.21, .19), (.18, .08), (.001, .07)], red, (1.42, -.75, .0)); ball((1.42, -.75, .12), (.20, .20, .07), mat('#8a5a3b', .8)); [ball((1.42 + .12 * math.cos(a), -.75 + .12 * math.sin(a), .19), .045, mat('#a8683f', .8), 10) for a in np.linspace(0, 6.28, 7)[:-1]]
    light_area((-3.5, -7, 6.5), 4, 520, (1, .96, .9)); light_area((4.5, -6, 4.5), 4, 190, (.88, .95, 1)); light_sun((.95, .10, -.62), 2.2, .06, (1, .88, .68)); gobo(); world('#fff4e4', .6)

def lazienka():
    shell(nmat('#bfe8f0', '#c8edf4', (3, 3, 3), 2, .9), 'check', '#f7a8b8')
    for i in range(-15, 16):
        for j in range(8): box((i * .42, 2.58, .30 + j * .30), (.405, .04, .285), mat(('#ffffff', '#f2fbff', '#dff4fb', '#ffffff', '#ffd9e1')[rng.integers(5)], .12), .02)
    box((0, 2.55, 2.66), (13, .10, .10), pink, .03)
    window(.78, 3.75, 1.15, 1.15, arch=False)
    torus((-.72, 2.52, 3.62), .60, .07, gold, FR, 56); cone((-.72, 2.545, 3.62), .60, .60, .02, mat('#e9f8ff', .03, 1), 56, FR)
    # wanna (kot stoi w środku)
    por = mat('#ffffff', .1); e = (1.62, 1.0, 1); prof = [(.62, .10), (.80, .16), (.93, .50), (1.0, .82), (1.06, .86), (1.07, .90), (1.02, .925), (.95, .90), (.90, .80), (.84, .50), (.72, .22), (.001, .20)]
    G(lathe(prof, por, (0, 0, 0), 64, scale=e)); [ball((sx * 1.05, sy * .55, .08), (.11, .11, .11), gold, 18) for sx in (1, -1) for sy in (1, -1)]
    for i in range(3): a = -pi / 2 + (i - 1) * .55; plate(star(5, .10, .05) if i % 2 else heart(.10), .02, (pink, yel, pink)[i], (1.62 * .93 * math.cos(a), .945 * math.sin(a), .50), (pi / 2 - .25, 0, a + pi / 2), .006)
    # kaczuszka, bateria, prysznic
    c = (1.35, -.35, 1.0); ball(c, (.17, .14, .13), yel); ball((c[0] - .10, c[1], c[2] + .16), .10, yel); cone((c[0] - .22, c[1], c[2] + .15), .035, .012, .07, orange, 14, (0, -pi / 2, 0)); [ball((c[0] - .15, c[1] + s * .08, c[2] + .18), .016, dark, 8) for s in (1, -1)]
    tube([(1.95, .9, 0), (1.95, .9, 3.9), (1.75, .75, 4.25), (1.35, .55, 4.25)], .038, gold, taper=None); lathe([(.05, .12), (.06, .06), (.24, .0), (.22, -.02), (.001, -.02)], gold, (1.35, .55, 4.13)); [ball((1.95, .8, z), .07, m, 16) for z, m in ((1.55, red), (1.80, blue))]
    # półka z butelkami, ręczniki
    G(box((-3.0, 2.36, 2.95), (1.7, .4, .07), WOODL, .02)); [(cone((x, 2.34, 2.98 + h / 2), .095, .095, h, m, 22, bev=.03), cone((x, 2.34, 3.02 + h), .045, .045, .07, white, 16, bev=.01)) for x, h, m in ((-3.6, .36, pink), (-3.3, .28, teal), (-3.02, .40, yel), (-2.72, .30, purple))]; plant((-2.40, 2.34, 2.98), .2, white, 'b', .5)
    G(box((3.05, 2.0, .75), (1.6, .9, 1.3), mat('#3fb0b8', .45), .05)); G(box((3.05, 1.97, 1.44), (1.75, 1.05, .10), white, .03)); lathe([(.20, 0), (.42, .16), (.45, .22), (.40, .22), (.18, .05), (.001, .05)], por, (3.05, 1.95, 1.49)); tube([(3.05, 2.35, 1.5), (3.05, 2.35, 1.95), (3.05, 2.05, 1.98), (3.05, 2.02, 1.86)], .035, gold); [ball((3.05 + s * .1, 1.53, .8), .035, gold) for s in (1, -1)]
    for i, m in enumerate((red, white, yel)): G(box((-1.95 - 0 * i, 1.85, .22 + i * .19), (.80, .5, .17), m, .075))
    G(box((-1.95, 1.85, .07), (.95, .62, .14), WOODD, .03)); tube([(-2.5, 2.47, 2.35), (-1.45, 2.47, 2.35)], .022, gold); G(box((-1.95, 2.44, 1.95), (.75, .06, .85), mat('#ffcb3d', .95), .025)); box((-1.95, 2.40, 1.65), (.755, .02, .06), white, .005)
    rug((0, -1.45), .9, [mat('#ffffff', .95), mat('#7fd3dc', .95), mat('#ffffff', .95)]); plant((2.05, 1.9, 0), 1.0, pink, 'monstera', .85) if 0 else plant((-3.6, 1.6, 0), 1.3, yel, 'monstera', 1.0)
    for _ in range(34): ball((U(-2.6, 2.6), U(-.6, 1.8), U(1.3, 4.6)), U(.025, .10), mat('#ffffff', .02, 0, 0, .22), 16)
    light_area((-3.5, -7, 6.5), 4, 400, (1, .98, .95)); light_area((4.5, -6, 4.5), 4, 170, (.85, .95, 1)); light_sun((.95, .10, -.62), 1.8, .06, (1, .92, .8)); gobo(); world('#eefaff', .5)

def sypialnia():
    shell(nmat('#8fa6e8', '#99afee', (3, 3, 3), 2, .9), 'plank', wain=mat('#f4efff', .6), wz=1.25)
    window(0, 3.55, 1.7, 1.5, sky=('#1b2a66', '#4a4fa8') if NIGHT else ('#8fd3f5', '#ffe9d0'), curtains=mat('#ff9cb8', .85), night=NIGHT)
    rug((0, -1.0), 2.4, [mat(c, .95) for c in ('#ffcb3d', '#fff4dc', '#ff9cb8', '#fff4dc')])
    # łóżko
    G(box((0, 2.32, 1.15), (2.9, .22, 1.9), WOODL, .10)); [ball((s * 1.38, 2.32, 2.15), .13, yel, 20) for s in (1, -1)]; plate(star(5, .22, .115), .05, yel, (0, 2.18, 1.88), FR, .012)
    G(box((0, .55, .38), (2.75, 3.5, .36), WOODL, .08)); G(box((0, .55, .66), (2.6, 3.4, .36), white, .13)); G(box((0, -1.22, .55), (2.9, .2, .85), WOODL, .09))
    G(cushion((0, 1.62, 1.12), (2.0, .85, .62), mat('#fff6ea', .9), (-.55, 0, 0))); G(cushion((-.92, 1.75, 1.10), (.85, .5, .72), mat('#ffcb3d', .9), (-.5, .25, 0))); G(cushion((.95, 1.75, 1.08), (.78, .5, .70), mat('#7fd3c8', .9), (-.5, -.25, 0)))
    # szafki nocne i lampka
    for s in (1, -1): G(box((s * 1.98, 2.0, .48), (.82, .72, .92), WOODL, .05)); [box((s * 1.98, 1.63, z), (.68, .03, .34), white, .02) for z in (.30, .68)]; [ball((s * 1.98, 1.60, z), .035, gold, 14) for z in (.30, .68)]
    lathe([(.14, 0), (.15, .03), (.05, .08), (.045, .32)], teal, (1.98, 1.95, .94)); lathe([(.30, 0), (.17, .34)], mat('#ffe3a6', .8, 0, 5 if NIGHT else .5), (1.98, 1.95, 1.24)); ball((-1.98, 1.95, 1.13), .15, mat('#ffd9b0', .5)); [cone((-1.98 + s * .10, 1.95, 1.28), .045, .008, .10, mat('#ffd9b0', .5), 14) for s in (1, -1)]; [ball((-1.98 + s * .05, 1.81, 1.15), .016, dark, 8) for s in (1, -1)]; books(-2.3, -2.12, 2.0, .94, .3)
    # półka chmurka, księżyc, gwiazdki
    G(box((-2.45, 2.42, 3.0), (1.4, .36, .07), WOODL, .02)); books(-3.05, -2.2, 2.40, 3.04, .38); plant((-1.98, 2.40, 3.04), .22, pink, 'b', .55)
    plate([(.36 * math.cos(t), .36 * math.sin(t)) for t in np.linspace(.75, 5.53, 30)] + [(.15 + .265 * math.cos(t), .265 * math.sin(t)) for t in np.linspace(5.25, 1.03, 20)], .08, mat('#ffe28a', .5, 0, 3.5 if NIGHT else .35), (2.35, 2.50, 3.35), (pi / 2, .3, 0), .03)
    [plate(star(5, r, r * .5), .03, mat('#ffe28a', .5, 0, 2.5 if NIGHT else .3), (x, 2.55, z), (pi / 2, a, 0), .006) for x, z, r, a in ((1.55, 3.0, .09, .2), (1.75, 3.9, .12, -.2), (2.9, 3.0, .10, .4), (-1.5, 4.2, .11, .1), (-1.45, 2.75, .07, 0), (3.1, 4.0, .08, .2))]
    bulbs([(-4, 2.45, 5.1), (-2, 2.45, 4.62), (0, 2.45, 4.95), (2, 2.45, 4.62), (4, 2.45, 5.1)], 25, '#ffdf9a', 14 if NIGHT else 2.5)
    # miś i wieloryb przy łóżku
    t = (1.98, -.35, 0); m = mat('#c98a5a', .95); m2 = mat('#f3d9b8', .95); ball((t[0], t[1], .30), (.27, .24, .30), m); ball((t[0], t[1] - .02, .74), .23, m); [ball((t[0] + s * .17, t[1], .92), .085, m) for s in (1, -1)]; ball((t[0], t[1] - .20, .69), (.10, .08, .08), m2); ball((t[0], t[1] - .28, .72), .028, dark, 10); [ball((t[0] + s * .08, t[1] - .225, .80), .028, dark, 12) for s in (1, -1)]; [ball((t[0] + s * .25, t[1] - .10, .40), (.08, .10, .15), m) for s in (1, -1)]; [ball((t[0] + s * .15, t[1] - .25, .10), (.10, .16, .10), m) for s in (1, -1)]; ball((t[0], t[1] - .20, .30), (.15, .08, .19), m2)
    if NIGHT: light_pt((1.98, 1.9, 1.5), 45, (1, .72, .38), .15); light_area((-2, -7, 6), 4, 95, (.55, .65, 1)); light_area((0, 2.3, 4.4), 1.4, 30, (.6, .7, 1), (0, 0, .8)); world('#33418f', .38)
    else: light_area((-3.5, -7, 6.5), 4, 500, (1, .95, .9)); light_area((4.5, -6, 4.5), 4, 190, (.88, .93, 1)); light_sun((.95, .10, -.62), 2.2, .06, (1, .86, .7)); gobo(); world('#fff0ea', .55)

def ogrod():
    gr = nmat('#7cc457', '#97d56b', (1.3, 1.3, 1.3), 4, .9); gr2 = nmat('#69b552', '#82c863', (.8, .8, .8), 4, .9); gr3 = nmat('#8fd08a', '#a6dba0', (.5, .5, .5), 3, .9)
    G(ball((0, 1.0, -9.0), (24, 16, 9.0), gr, 96))
    G(ball((-6.5, 13, -3.0), (9, 5, 5.4), gr2, 64)); G(ball((6.5, 15, -3.2), (11, 5, 6.6), gr3, 64)); G(ball((0, 22, -5), (16, 5, 8.6), mat('#a9dcc4', .9), 64))
    rng2 = np.random.default_rng(4)
    if 1:   # trawa: kępki
        b = bmesh.new()
        for _ in range(5200):
            x = rng2.uniform(-7, 7); y = rng2.uniform(-5.5, 7); z = -9 + 9 * math.sqrt(max(0, 1 - (x / 24) ** 2 - ((y - 1) / 16) ** 2)); 
            if x * x + (y * 1.0) ** 2 < 1.1: continue
            for k in range(4): a = rng2.uniform(0, 6.28); h = rng2.uniform(.05, .15); w = .013; dx, dy = math.cos(a), math.sin(a); q = [b.verts.new((x + dx * .03 - dy * w, y + dy * .03 + dx * w, z - .01)), b.verts.new((x + dx * .03 + dy * w, y + dy * .03 - dx * w, z - .01)), b.verts.new((x + dx * (.03 + h * .5), y + dy * (.03 + h * .5), z + h))]; b.faces.new(q)
        me = bpy.data.meshes.new('grass'); b.to_mesh(me); b.free(); add(me, nmat('#6cbb4b', '#a5de72', (2, 2, 2), 2, .8), smooth=False)
    gz = lambda x, y: -9 + 9 * math.sqrt(1 - (x / 24) ** 2 - ((y - 1) / 16) ** 2)
    def tree(x, y, s, cols, apples=None):
        z = gz(x, y) - .05; G(tube([(x, y, z), (x + .05 * s, y, z + .9 * s), (x - .05 * s, y, z + 1.9 * s)], .17 * s, WOODD, taper=[1.4, 1, .7])); 
        for i, (dx, dy, dz, r) in enumerate(((0, 0, 2.6, .95), (-.75, .1, 2.15, .70), (.75, .0, 2.2, .72), (-.35, -.3, 2.95, .62), (.42, -.25, 3.05, .64), (0, -.55, 2.25, .62))): o = G(ball((x + dx * s, y + dy * s, z + dz * s), r * s, cols[i % len(cols)], 40)); d = o.modifiers.new('d', 'DISPLACE'); tx = bpy.data.textures.new('c', 'CLOUDS'); tx.noise_scale = .28; d.texture = tx; d.strength = .22 * s; d.texture_coords = 'GLOBAL'
        if apples: [ball((x + s * a, y + s * b_, z + s * c), .10 * s, apples, 16) for a, b_, c in ((-.85, -.55, 2.1), (-.2, -1.02, 2.35), (.55, -.8, 2.3), (.25, -.75, 3.1), (-.65, -.65, 2.85), (.95, -.55, 2.5), (.1, -1.05, 1.95))]
    lf = [nmat(a, b_, (3, 3, 3), 3, .85) for a, b_ in (('#4fae55', '#73c766'), ('#5db95b', '#83d070'), ('#46a354', '#69bf63'))]; bl = [nmat(a, b_, (3, 3, 3), 3, .85) for a, b_ in (('#ff9fc0', '#ffc2d6'), ('#ffb0cb', '#ffd3e1'))]
    tree(-2.35, 2.6, 1.15, lf, red); tree(3.1, 4.4, 1.25, bl); tree(-5.6, 5.5, 1.3, lf); tree(6.2, 3.2, 1.1, lf, yel); tree(-.1, 11, 1.0, bl)
    # płotek
    for i in range(-16, 17):
        x = i * .42; y = 4.9 + .15 * math.sin(i * .5)
        if abs(i - 2) < 2: continue
        z = gz(x, y); plate([(-.12, 0), (.12, 0), (.12, .66), (0, .82), (-.12, .66)], .05, white, (x, y, z - .05), (pi / 2, 0, 0), .015)
    for a, b_ in ((-16, 0), (4, 16)): tube([(i * .42, 4.95 + .15 * math.sin(i * .5), gz(i * .42, 4.9) + .42) for i in range(a, b_ + 1)], .035, white, 2)
    # ścieżka z kamieni
    for i in range(9): y = -1.0 + i * .72; x = .55 * math.sin(i * .62) + i * .07; ball((x + (.0 if i else 0), y, gz(x, y) + .005), (.36, .25, .045), mat(('#f3e2c7', '#ead5b5', '#f7ead4')[i % 3], .8), 22, (0, 0, U(-.4, .4))) if not (abs(y) < .1) else None
    # domek-budka, drogowskaz
    x, y = 2.0, 1.9; z = gz(x, y); G(box((x, y, z + .55), (1.15, 1.0, 1.1), mat('#ffe3b3', .7), .05)); [G(plate([(-.80, 0), (0, .72), (.80, 0)][::-1], 1.25, red, (x, y, z + 1.06), FR, .05))]; cone((x, y - .505, z + .42), .29, .29, .04, dark, 36, FR); box((x, y - .505, z + .21), (.58, .04, .42), dark, .005); torus((x, y - .52, z + .42), .30, .045, white, FR, arc=.5); plate(heart(.10), .03, red, (x, y - .52, z + .92), FR, .008); [cone((x + .42, y - .02, z + 1.75), .10, .10, .32, white, 4, (0, 0, pi / 4), .01)]
    tube([(-1.62, .55, gz(-1.62, .55) - .1), (-1.62, .55, 1.55)], .055, WOODD); plate([(-.42, -.13), (.32, -.13), (.46, 0), (.32, .13), (-.42, .13)], .06, yel, (-1.58, .49, 1.28), (pi / 2, .08, 0), .015); plate([(.40, -.13), (-.32, -.13), (-.46, 0), (-.32, .13), (.40, .13)][::-1], .06, teal, (-1.62, .49, .93), (pi / 2, .05, 0), .015)
    # kwiaty i grzybki
    fc = [mat(c, .6) for c in ('#ff6f91', '#ffcb3d', '#ffffff', '#8f74dc', '#ff8d45')]
    for _ in range(150):
        x, y = rng2.uniform(-5.5, 5.5), rng2.uniform(-2.6, 6)
        if math.hypot(x, y) < 1.25 or (abs(x) < .8 and -1.4 < y < 6): continue
        z = gz(x, y); h = rng2.uniform(.14, .30); s = rng2.uniform(.7, 1.15); m = fc[rng2.integers(5)]; tube([(x, y, z), (x, y, z + h)], .010, dgreen, 1); [ball((x + .045 * s * math.cos(a), y - .01, z + h + .045 * s * math.sin(a)), (.036 * s, .016, .036 * s), m, 8) for a in np.linspace(0, 6.28, 6)[:-1]]; ball((x, y - .02, z + h), .026 * s, yel if m != fc[1] else orange, 8)
    for x, y, s in ((-1.25, -.85, 1), (-1.52, -.72, .7), (1.45, -.95, .85)): z = gz(x, y); lathe([(.05, 0), (.06, .12), (.045, .2)], white, (x, y, z - .02), 18, scale=s); ball((x, y, z + .20 * s), (.17 * s, .17 * s, .12 * s), red, 22); [ball((x + .11 * s * math.cos(a), y - .07 * s, z + (.25 + .04 * math.sin(a * 2)) * s), .024 * s, white, 8) for a in (0, 1.1, 2.2, 3.1)]
    # niebo i chmury
    sk = bpy.data.materials.new('dome'); sk.use_nodes = True; t = sk.node_tree; b = t.nodes['Principled BSDF']; ge = t.nodes.new('ShaderNodeNewGeometry'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 0; mr.inputs[2].default_value = 16; rp = t.nodes.new('ShaderNodeValToRGB'); el = rp.color_ramp.elements
    c0, c1, c2 = (('#6a5fb0', '#2c3a86', '#141f55') if NIGHT else ('#fff0d2', '#a9e0f2', '#58b7ec')); el[0].color = (*hexc(c0), 1); el[1].color = (*hexc(c2), 1); q = el.new(.38); q.color = (*hexc(c1), 1)
    t.links.new(ge.outputs['Position'], sp.inputs[0]); t.links.new(sp.outputs[2], mr.inputs[0]); t.links.new(mr.outputs[0], rp.inputs[0]); t.links.new(rp.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1; b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    G(box((0, 30, 8), (70, .1, 40), sk, 0)).visible_shadow = False
    cl = mat('#5b66b5' if NIGHT else '#ffffff', .9, 0, .12 if NIGHT else .32)
    for x, y, z, s in ((-2.6, 26, 7.4, 1.25), (4.6, 26, 9.4, 1.5), (-9, 27, 10.0, 1.7), (11, 27, 6.6, 1.5), (1.2, 27, 5.6, .8)): [G(ball((x + dx * s, y, z + dz * s), r * s, cl, 28)) for dx, dz, r in ((0, .1, .95), (-1.0, -.1, .68), (1.05, -.08, .72), (-1.75, -.25, .45), (1.8, -.25, .45), (.35, .45, .6))]
    if NIGHT:
        ball((-3.2, 28, 10.6), 1.0, mat('#fff3c4', .5, 0, 2.2), 40); [ball((rng2.uniform(-18, 18), 29, rng2.uniform(4, 18)), rng2.uniform(.03, .08), mat('#ffffff', .5, 0, 5), 6) for _ in range(160)]
        [ball((rng2.uniform(-4, 4), rng2.uniform(-1, 4), rng2.uniform(.4, 2.8)), .025, mat('#ffe98a', .5, 0, 26), 8) for _ in range(46)]; bulbs([(-2.4, 2.0, 3.3), (-.6, 2.2, 2.85), (1.3, 1.9, 2.95), (2.0, 1.9, 2.6)], 15, '#ffd88a', 22); light_pt((2.0, 1.2, .5), 30, (1, .7, .35), .15); light_pt((-.4, 1.4, 2.7), 40, (1, .78, .45), .5); light_sun((.7, .5, 0), .9, .1, (.6, .72, 1)); world('#4a5bb0', .55)
    else: light_sun((.80, -.55, .15), 4.2, .06, (1, .92, .76)); world('#bfe6ff', .95)

globals()[ROOM]()
sc = bpy.context.scene; bpy.context.view_layer.update()
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); cam.location = CAM; cam.rotation_euler = (Vector(AIM) - Vector(CAM)).to_track_quat('-Z', 'Y').to_euler(); cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = math.radians(FOV); cam.data.clip_end = 200; sc.camera = cam
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = SPP; cy.use_denoising = True; cy.max_bounces = 6; cy.diffuse_bounces = 4; cy.glossy_bounces = 3; cy.transparent_max_bounces = 8; cy.sample_clamp_indirect = 4; cy.caustics_reflective = cy.caustics_refractive = False; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03
sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = float(os.environ.get('EXPO', 0)); H = int(1520 * K); sc.render.resolution_y = H; sc.render.resolution_x = int(H * ASP); sc.render.image_settings.file_format = 'PNG'
name = ROOM + ('-noc' if NIGHT else '')
# ---- geometria: tylko duże bryły, bez ścianek odwróconych od kamery ----
if not NIGHT:
    dg = bpy.context.evaluated_depsgraph_get(); vs, fs, wall = [], [], []; n0 = 0
    for o in GEO:
        ev = o.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles(); M = np.array(o.matrix_world); v = np.array([q.co[:] for q in me.vertices]) @ M[:3, :3].T + M[:3, 3]; f = np.array([t.vertices[:] for t in me.loop_triangles])
        a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; nn = np.cross(b - a, c - a); vis = np.einsum('ij,ij->i', nn, np.array(CAM) - (a + b + c) / 3) > -.12 * np.linalg.norm(nn, axis=1) * 11; f = f[vis]
        if len(f) > 420:   # uproszczenie gęstych brył
            t = bpy.data.meshes.new('t'); t.from_pydata(v.tolist(), [], f.tolist()); q = bpy.data.objects.new('t', t); bpy.context.collection.objects.link(q); d = q.modifiers.new('d', 'DECIMATE'); d.ratio = 420 / len(f); bpy.context.view_layer.update(); e2 = q.evaluated_get(bpy.context.evaluated_depsgraph_get()); m2 = e2.to_mesh(); m2.calc_loop_triangles(); v = np.array([x.co[:] for x in m2.vertices]); f = np.array([x.vertices[:] for x in m2.loop_triangles]); bpy.data.objects.remove(q); dg = bpy.context.evaluated_depsgraph_get()
        u, inv = np.unique(f, return_inverse=True); vs.append(v[u]); fs.append(inv.reshape(-1, 3) + n0); wall += [1 if o.get('wall') else 0] * len(u); n0 += len(u)
    v = np.concatenate(vs); f = np.concatenate(fs); v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1).astype(np.float32); wall = np.array(wall, np.uint8)
    # prosty format: nagłówek JSON + bufory (pozycje f32, ściana u8, indeksy u16/u32)
    idx = f.astype(np.uint16 if n0 < 65536 else np.uint32); buf = v.tobytes() + idx.tobytes() + wall.tobytes()
    if len(buf) % 4: buf += b'\0' * (4 - len(buf) % 4)
    def acc(bv, ct, n, ty, extra={}): return {'bufferView': bv, 'componentType': ct, 'count': n, 'type': ty, **extra}
    bv = [{'buffer': 0, 'byteOffset': 0, 'byteLength': v.nbytes}, {'buffer': 0, 'byteOffset': v.nbytes, 'byteLength': idx.nbytes}]
    js = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': ROOM}], 'meshes': [{'primitives': [{'attributes': {'POSITION': 0}, 'indices': 1}]}], 'buffers': [{'byteLength': len(buf)}], 'bufferViews': bv,
          'accessors': [acc(0, 5126, n0, 'VEC3', {'min': v.min(0).tolist(), 'max': v.max(0).tolist()}), acc(1, 5123 if idx.dtype == np.uint16 else 5125, idx.size, 'SCALAR')]}
    j = json.dumps(js).encode(); j += b' ' * (-len(j) % 4); open(f'{OUT}/{ROOM}.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(buf)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(buf), b'BIN\0') + buf); print('geometria', n0, len(f), len(buf) // 1024, 'KB')
sc.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
from PIL import Image
Image.open(f'{OUT}/{name}.png').convert('RGB').save(f'{OUT}/{name}.webp', quality=84, method=6); print(name, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')

# ---- maska ścian do zmiany koloru tapety ----
if not NIGHT and any(o.get('wall') for o in bpy.data.objects):
    def flat_(c): t = bpy.data.materials.new('f'); t.use_nodes = True; b = t.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Specular IOR Level'].default_value = 0; b.inputs['Emission Color'].default_value = (c, c, c, 1); b.inputs['Emission Strength'].default_value = 1; return t
    W1, W0 = flat_(1), flat_(0)
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.hide_render = True
        if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(W1 if o.get('wall') else W0)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    sc.view_settings.view_transform = 'Raw'; sc.view_settings.exposure = 0; sc.render.resolution_y = 760; sc.render.resolution_x = 1216; cy.samples = 16; cy.use_denoising = False; sc.render.filepath = f'{OUT}/{name}-maska.png'; bpy.ops.render.render(write_still=True)
    Image.open(f'{OUT}/{name}-maska.png').convert('L').save(f'{OUT}/{name}-sciana.webp', quality=70, method=6)
