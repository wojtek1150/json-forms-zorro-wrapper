"""Akcesoria, jedzenie, zabawki i ikony. python items.py <out> [ikony]
Akcesoria modelowane wprost na postaci w pozie spoczynkowej (głowa: środek 0,0,1.43)."""
import sys, os
from kit import *
OUT = sys.argv[1]
gold = mat('#ffc22e', .28, .35); red = mat('#ef4255', .5); white = mat('#fffaf2', .6); dark = mat('#3a2b33', .5); teal = mat('#17a398', .5); blue = mat('#3d8bfd', .45); pink = mat('#ff8fb1', .55); yel = mat('#ffd23f', .5); green = mat('#57b85a', .6); brown = mat('#8a5a3b', .7); wood = mat('#c98f58', .7); orange = mat('#ff8a34', .5); purple = mat('#8a63d2', .5); silver = mat('#dfe6ee', .3, .3); navy = mat('#2b3a67', .6); lens = mat('#1f2a44', .08, .2)

# ---- czapki (między uszami, czubek głowy z≈1.93) ----
TOP = 1.90
cone((0, -.02, TOP + .20), .20, .012, .46, mat('#ff5d8f')); [torus((0, -.02, TOP + .04 + i * .115), .185 - i * .050, .016, c, s=28) for i, c in enumerate((yel, white, teal))]; ball((0, -.02, TOP + .45), .062, yel); torus((0, -.02, TOP - .01), .2, .022, white); done('hat_party')
lathe([(.21, 0), (.225, .02), (.215, .13), (.20, .13), (.195, .02)], gold, (0, -.03, TOP - .03))
for i in range(8): a = i / 8 * 2 * pi; cone((.21 * math.cos(a), -.03 + .21 * math.sin(a), TOP + .155), .052, .004, .13, gold, 12); ball((.21 * math.cos(a), -.03 + .21 * math.sin(a), TOP + .23), .022, red if i % 2 else blue, 10)
torus((0, -.03, TOP - .03), .218, .022, gold); done('hat_crown')
lathe([(.40, -.02), (.41, .0), (.24, .035), (.21, .06), (.19, .16), (.13, .32), (.085, .45), (.001, .60)], navy, (0, -.02, TOP - .02)); torus((0, -.02, TOP + .035), .214, .024, gold)
for x, z, r in ((-.09, .17, .042), (.08, .26, .034), (.0, .10, .030)): plate(star(5, r, r * .45), .016, gold, (x, -.02 - (.21 - z * .40), TOP + z), (pi / 2 - .32, 0, 0), .003)
done('hat_wizard')
lathe([(.27, -.06), (.285, 0), (.27, .10), (.21, .20), (.10, .265), (.001, .285)], red, (0, .0, TOP - .02), 40); torus((0, 0, TOP - .055), .272, .052, white, s=40)
for i in range(16): a = i / 16 * 2 * pi; ball((.05 * math.cos(a * 3), .05 * math.sin(a * 3), TOP + .30 + .03 * math.cos(a)), .05, white, 10)
done('hat_beanie')
lathe([(.25, -.05), (.26, 0), (.20, .13), (.09, .30), (.001, .40)], red, (0, 0, TOP - .02), 36); torus((0, 0, TOP - .05), .255, .055, white, s=36); tube([(0, 0, TOP + .28), (.10, -.02, TOP + .36), (.22, -.03, TOP + .26)], .062, red, taper=[1.2, .8, .4]); ball((.235, -.03, TOP + .22), .062, white); done('hat_santa')
torus((0, -.02, TOP + .01), .26, .03, green, s=36)
for i in range(9):
    a = i / 9 * 2 * pi; c = (.27 * math.cos(a), -.02 + .27 * math.sin(a), TOP + .03); m = (pink, yel, white)[i % 3]
    for k in range(5): b = k / 5 * 2 * pi; ball((c[0] + .036 * math.cos(b), c[1] - .02, c[2] + .036 * math.sin(b)), (.030, .022, .030), m, 8)
    ball((c[0], c[1] - .035, c[2]), .022, orange, 8)
done('hat_flowers')
lathe([(.255, -.04), (.26, .04), (.22, .14), (.12, .20), (.001, .215)], blue, (0, .0, TOP - .03), 36); ball((0, 0, TOP + .185), .026, white, 10); plate([(x, y) for x, y in [(.26 * math.cos(t), -.16 - .20 * math.sin(t)) for t in np.linspace(0, pi, 18)]][::-1] , .024, blue, (0, -.05, TOP - .055), (-.10, 0, 0), .008); plate(star(5, .075, .036), .03, yel, (0, -.245, TOP + .05), (pi / 2 - .3, 0, 0), .006); done('hat_cap')
for s in (1, -1): ball((s * .13, -.10, TOP + .09), (.135, .055, .10), pink, rot=(0, s * -.32, 0)); ball((s * .06, -.125, TOP + .08), (.035, .055, .045), mat('#e8638f'), 10)
ball((0, -.12, TOP + .08), (.05, .055, .055), mat('#e8638f')); done('hat_bow')
lathe([(.30, 0), (.31, .012), (.18, .02), (.175, .22), (.165, .235), (.001, .235)], mat('#2f2a3a', .4), (0, -.02, TOP - .02)); torus((0, -.02, TOP + .035), .182, .026, red); done('hat_tophat')
lathe([(.36, -.02), (.37, .0), (.25, .03), (.20, .10), (.12, .15), (.001, .16)], mat('#e9c779', .8), (0, -.02, TOP - .02)); torus((0, -.02, TOP + .028), .235, .022, red); done('hat_straw')
# kask astronauty: przezroczysta kula
ball((0, 0, 1.50), (.86, .78, .78), mat('#cfeeff', .02, 0, 0, .18), 36); torus((0, 0, .985), .36, .07, white); torus((0, 0, .985), .36, .035, orange, scale=(1.12, 1.12, 1)); [cone((s * .85, 0, 1.45), .12, .12, .09, orange, rot=(0, pi / 2, 0), bev=.02) for s in (1, -1)]; done('hat_astro')

# ---- okulary (oczy: ±.243, -.53, 1.392) ----
def glasses(name, shape, fr, ln, r=.022):
    for s in (1, -1):
        M = Matrix.Translation((s * .243, -.585, 1.39)) @ Euler((0, 0, s * .27)).to_matrix().to_4x4() @ Euler(FR).to_matrix().to_4x4()
        pts = [(x * (s if shape is not circ else 1), y) for x, y in shape(.195)]
        tube([M @ Vector((x, y, 0)) for x, y in pts], r, fr, 2, True)
        if ln:
            if s < 0 and shape is not circ: pts = pts[::-1]
            plate(pts, .008, ln, bev=0).matrix_world = M
        tube([(s * .43, -.52, 1.42), (s * .56, -.28, 1.44), (s * .60, 0, 1.43)], .016, fr, 4)
    tube([(-.055, -.632, 1.41), (0, -.645, 1.43), (.055, -.632, 1.41)], .017, fr, 4); done(name)
glasses('gl_round', circ, gold, mat('#dff4ff', .05, 0, 0, .18)); glasses('gl_sun', lambda r: rrect(r * 2.1, r * 1.55, r * .5), dark, mat('#2a2140', .08, .3, 0, .82))
glasses('gl_heart', lambda r: heart(r * 1.12), mat('#ff4f7b', .3), mat('#ff8fb1', .1, 0, 0, .45)); glasses('gl_star', lambda r: star(5, r * 1.3, r * .72), yel, mat('#ffe58a', .1, 0, 0, .4)); glasses('gl_nerd', lambda r: rrect(r * 2, r * 1.8, r * .35), dark, mat('#ffffff', .05, 0, 0, .12), .03)

# ---- szyja (klatka: z≈.97) ----
torus((0, -.01, .985), .265, .072, red, scale=(1.06, 1, 1)); tube([(.10, -.27, .97), (.13, -.36, .85), (.12, -.37, .68)], .062, red, taper=[1, 1.1, 1.15]); [tube([(.135 + .001 * i, -.418, .72 + i * .055), (.105, -.425, .72 + i * .055)], .02, white) for i in range(0, 3)]; done('nk_scarf')
torus((0, -.01, .985), .262, .026, red); ball((0, -.31, .935), .062, gold); torus((0, -.31, .935), .063, .009, mat('#d99a10', .3, .8), (0, 0, 0)); ball((0, -.365, .915), .013, dark, 8); done('nk_bell')
for s in (1, -1): plate([(0, -.022), (.14, -.082), (.155, 0), (.14, .082), (0, .022)][::1 if s > 0 else 1], .05, teal, (0, -.31, .955), (pi / 2, 0, 0 if s > 0 else pi), .016)
ball((0, -.335, .955), .036, yel); torus((0, -.01, .985), .255, .02, teal); done('nk_bow')
torus((0, -.01, .985), .262, .045, orange); plate([(-.21, 0), (0, -.27), (.21, 0)], .03, orange, (0, -.335, .965), (pi / 2 - .16, 0, 0), .012); [ball((x, -.352 - z * .15, .965 - z), (.017, .01, .017), white, 8) for x, z in ((-.09, .05), (0, .05), (.09, .05), (-.045, .11), (.045, .11), (0, .17))]; done('nk_bandana')
tube([(-.20, -.18, 1.0), (-.10, -.32, .82), (0, -.365, .70)], .018, blue); tube([(.20, -.18, 1.0), (.10, -.32, .82), (0, -.365, .70)], .018, red); cone((0, -.375, .62), .085, .085, .028, gold, rot=(pi / 2, 0, 0), bev=.008); plate(star(5, .055, .026), .02, mat('#fff0b0', .3, .5), (0, -.395, .62), FR, .004); done('nk_medal')

# ---- plecy ----
def cape(b):
    n, k = 16, 10; g = [[b.verts.new(((.20 + .24 * v) * math.sin(u * 1.35) * 1.25, .235 + .22 * v + .06 * math.cos(u * 9) * v * .5 + .10 * math.cos(u * 1.35), .98 - .86 * v)) for u in np.linspace(-1, 1, n)] for v in np.linspace(0, 1, k)]
    for i in range(k - 1):
        for j in range(n - 1): b.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]))
o = add(bm_mesh(cape), red); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .025; torus((0, -.01, .985), .258, .03, red); ball((0, -.29, .965), .045, gold); done('bk_cape')
box((0, .39, .74), (.40, .20, .42), teal, .07); box((0, .50, .66), (.28, .08, .20), mat('#0f7f78'), .03); ball((0, .545, .70), .022, yel); [torus((s * .17, .06, .78), .20, .026, mat('#0f7f78'), (0, pi / 2, 0), scale=(1, 1.25, 1)) for s in (1, -1)]; tube([(-.06, .40, .95), (0, .40, 1.0), (.06, .40, .95)], .018, yel); done('bk_backpack')
def wing(s):
    pts = [(0, 0), (.16, .22), (.42, .36), (.62, .30), (.60, .16), (.50, .08), (.52, -.04), (.40, -.10), (.38, -.20), (.22, -.18), (.08, -.12)]
    return [(x * s, y) for x, y in (pts if s > 0 else pts[::-1])]
for s in (1, -1): plate(wing(s), .05, white, (s * .06, .33, .80), (pi / 2, 0, s * .5), .02); plate([(x * .7, y * .7) for x, y in wing(s)], .06, mat('#cfe9ff', .6), (s * .08, .345, .80), (pi / 2, 0, s * .5), .02)
done('bk_wings')
[cone((s * .11, .40, .72), .095, .095, .40, silver, bev=.02) for s in (1, -1)]; [ball((s * .11, .40, .92), (.095, .095, .10), red) for s in (1, -1)]; [cone((s * .11, .40, .48), .085, .05, .09, dark) for s in (1, -1)]; box((0, .33, .72), (.30, .06, .26), orange, .02); done('bk_jetpack')
N_WEAR = list(GROUPS)

# ---- jedzenie (środek w 0, ~0.3 wys.) ----
cr = mat('#fff1d6', .7)
ball((0, 0, 0), (.17, .062, .098), mat('#5fb7e5', .3)); ball((-.02, -.012, -.02), (.145, .058, .07), mat('#d8f1ff', .3)); plate([(0, 0), (.12, .10), (.095, 0), (.12, -.10)], .03, mat('#3f94c9', .4), (.14, 0, 0), FR, .012); plate([(-.05, 0), (.03, .075), (.07, 0)], .02, mat('#3f94c9', .4), (0, 0, .085), FR, .006); [ball((-.105, s * .046, .022), .02, white, 10) for s in (1, -1)]; [ball((-.112, s * .060, .022), .011, dark, 8) for s in (1, -1)]; done('f_ryba')
lathe([(.075, 0), (.085, .01), (.085, .20), (.045, .27), (.045, .31)], mat('#f4fbff', .15), (0, 0, -.16)); cone((0, 0, .165), .054, .054, .035, blue, bev=.008); torus((0, 0, -.06), .0865, .006, blue, scale=(1, 1, 9)); plate(heart(.035), .012, white, (0, -.092, -.05), FR, .003); done('f_mleko')
lathe([(.001, .085), (.05, .115), (.12, .095), (.145, .01), (.11, -.10), (.05, -.135), (.001, -.115)], mat('#e8394a', .25)); tube([(0, 0, .09), (.012, 0, .15), (.03, 0, .18)], .01, brown); ball((.075, 0, .15), (.06, .03, .014), green, 12, (0, -.5, 0)); done('f_jablko')
lathe([(.001, -.21), (.02, -.19), (.055, -.02), (.072, .09), (.045, .13), (.001, .135)], orange, rot=(0, .5, 0)); [tube([(.06, 0, .11), (.09 + dx, dy, .20), (.10 + dx * 2.2, dy * 2, .25)], .017, green, taper=[1, .9, .3]) for dx, dy in ((0, 0), (.04, .02), (-.03, .02), (.02, -.03))]; done('f_marchewka')
lathe([(.001, -.09), (.16, -.09), (.165, -.08), (.165, .02), (.001, .02)], mat('#f7c77e', .7)); lathe([(.172, -.01), (.176, .03), (.14, .06), (.001, .065)], mat('#ffb3c9', .4)); [ball((.13 * math.cos(a), .13 * math.sin(a), .07), .028, white, 10) for a in np.linspace(0, 2 * pi, 9)[:-1]]; ball((0, 0, .10), .038, red, 14); tube([(0, 0, .13), (.015, 0, .17)], .005, green); done('f_tort')
plate([(-.15, .14), (0, .165), (.15, .14), (0, -.19)][::-1], .035, mat('#ffd35c', .5), (0, 0, 0), (pi / 2 - .5, 0, 0), .012); tube([(-.155, -.05, .135), (0, -.06, .165), (.155, -.05, .135)], .032, mat('#d98b45', .7)); [cone((x, -.02 + y, z), .032, .032, .016, red, 16, (pi / 2 - .5, 0, 0)) for x, y, z in ((-.05, -.03, .06), (.055, -.03, .07), (.0, .0, -.03))]; [ball((x, -.045, z), .013, green, 8) for x, z in ((.0, .09), (.03, .01), (-.035, .0))]; done('f_pizza')
lathe([(.001, -.20), (.012, -.195), (.082, .03), (.074, .03), (.001, .0)], mat('#e0a45c', .75)); ball((0, 0, .07), .092, pink); ball((0, 0, .17), .075, mat('#a8e6cf', .5)); ball((.02, 0, .25), .03, red, 12); done('f_lody')
def melon(b):
    n = 22; R = .20; f = [b.verts.new((R * math.cos(t), -.035, -R * math.sin(t) + .09)) for t in np.linspace(0, pi, n)]; fc = b.faces.new(f); r = bmesh.ops.extrude_face_region(b, geom=[fc]); bmesh.ops.translate(b, vec=(0, .07, 0), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(b, faces=b.faces)
add(bm_mesh(melon), mat('#ff5468', .4), scale=(.9, 1.01, .9), loc=(0, 0, .01)); add(bm_mesh(melon), mat('#e9fbe0', .5), scale=(.95, .97, .95), loc=(0, 0, .004)); add(bm_mesh(melon), mat('#3f9d4f', .4), scale=(1, .93, 1), loc=(0, 0, 0)); [ball((x, s * .037, z), (.009, .006, .015), dark, 8) for x, z in ((-.08, .05), (0, .05), (.08, .05), (-.04, -.01), (.04, -.01), (0, -.06)) for s in (1, -1)]; done('f_arbuz')
[tube([(0, 0, -.14), (0, 0, -.04)], .038, mat('#a8d977', .7)), [tube([(0, 0, -.06), (x, y, .02)], .022, mat('#a8d977', .7)) for x, y in ((.07, 0), (-.07, 0), (0, .06), (0, -.05))]]; rng = np.random.default_rng(2)
[ball((x + rng.uniform(-.02, .02), y, z), r, mat('#3f9d4f', .8), 10) for x, y, z, r in ((-.09, 0, .05, .062), (.09, 0, .05, .062), (0, -.05, .06, .065), (0, .06, .06, .06), (-.05, 0, .10, .06), (.05, 0, .10, .06), (0, 0, .13, .06))]; done('f_brokul')
plate([(-.17, -.07), (.17, -.07), (.17, .0), (-.17, .10)], .15, mat('#ffcf3f', .45), (0, 0, 0), FR, .015); [ball((x, -.074, z), (r, .018, r), mat('#e8a91a', .5), 12) for x, z, r in ((-.09, -.0, .028), (.03, -.02, .022), (.11, -.035, .016), (-.03, .03, .016))]; done('f_ser')
lathe([(.001, -.022), (.13, -.022), (.145, 0), (.13, .022), (.001, .026)], mat('#d99a55', .75), rot=(pi / 2 - .3, 0, 0)); [ball((.09 * math.cos(a) * k, -.028 + .02 * math.sin(a) * k * .9, .09 * math.sin(a) * k), .019, mat('#5b3520', .5), 8) for a, k in ((0, .9), (1.2, .8), (2.4, 1), (3.6, .8), (4.9, 1), (.6, .2))]; done('f_ciastko')
cone((0, 0, -.02), .105, .105, .09, mat('#2c3b34', .5), bev=.01); cone((0, 0, .03), .092, .092, .02, white, bev=.004); ball((0, 0, .055), (.085, .06, .026), mat('#ff8f5e', .3)); [torus((0, 0, .057), .03 + .02 * i, .004, white, scale=(1.4, .9, 1), rot=(0, 0, .3)) for i in range(1, 2)]; done('f_sushi')
[ball((x, 0, z), .05, purple, 14) for x, z in ((-.09, .07), (0, .07), (.09, .07), (-.045, -.005), (.045, -.005), (0, -.08))]; tube([(0, 0, .10), (.01, 0, .17)], .010, brown); ball((.06, 0, .15), (.07, .035, .015), green, 12, (0, -.35, 0)); done('f_winogrona')
tube([(-.15, 0, .08), (-.09, 0, -.03), (.02, 0, -.08), (.15, 0, -.035)], .048, yel, taper=[.45, .95, 1.05, .4]); tube([(-.165, 0, .115), (-.15, 0, .085)], .018, brown); done('f_banan')
N_FOOD = [n for n in GROUPS if n.startswith('f_')]
# ---- zabawki i rekwizyty ----
ball((0, 0, 0), .16, mat('#ffffff', .35), 28); [ball((0, 0, 0), (.1615, .1615, .1615), c, 28) for c in ()]
for i, c in enumerate((red, yel, blue)):
    def seg(b, i=i):
        s_, r_ = 14, 12; g = [[b.verts.new((.163 * math.sin(p) * math.cos(a), .163 * math.sin(p) * math.sin(a), .163 * math.cos(p))) for a in np.linspace(i * 2 * pi / 3, i * 2 * pi / 3 + pi / 3, s_)] for p in np.linspace(.02, pi - .02, r_)]
        for u in range(r_ - 1):
            for v in range(s_ - 1): b.faces.new((g[u][v], g[u + 1][v], g[u + 1][v + 1], g[u][v + 1]))
    add(bm_mesh(seg), c)
done('t_pilka')
ball((0, 0, 0), .14, mat('#ff6f91', .8), 22)
for i in range(9): torus((0, 0, 0), .139 * math.cos((i - 4) * .22), .011, mat('#ff8fab', .8), (.5, .3, 0), s=26, s2=6).location = Vector((0, 0, .139 * math.sin((i - 4) * .22))).xyz @ Euler((.5, .3, 0)).to_matrix().inverted().transposed().to_3x3().inverted().transposed() if False else Euler((.5, .3, 0)).to_matrix() @ Vector((0, 0, .139 * math.sin((i - 4) * .22)))
tube([(.10, -.08, -.10), (.2, -.12, -.135), (.28, -.05, -.135), (.36, -.12, -.135)], .011, mat('#ff8fab', .8)); done('t_wloczka')
box((0, 0, 0), (.24, .14, .11), mat('#ffd45e', .85), .035); box((0, 0, -.045), (.245, .145, .03), mat('#7cc36b', .9), .012); done('t_gabka')
cone((0, 0, 0), .085, .085, .028, gold, 40, (pi / 2, 0, 0), .008); torus((0, -.013, 0), .068, .007, mat('#ffe07a', .3, .8), (pi / 2, 0, 0), 36); plate([(-.018 + x, y) for x, y in [(0, -.035), (.018, -.035), (.036, -.035), (.036, .035), (.0, .035)]][::-1] if False else star(5, .04, .02), .012, mat('#fff0a8', .3, .6), (0, -.016, 0), FR, .003); torus((0, .013, 0), .068, .007, mat('#ffe07a', .3, .8), (pi / 2, 0, 0), 36); done('t_moneta')
# kołdra: w układzie sypialni (łóżko: y od -1.1 do 2.2, materac z=.84)
def qb(u, v): t = min(1, max(0, (v - .12) / .80)); return math.exp(-(u * 1.75) ** 2) * .62 * t * t * (3 - 2 * t)
def quilt(b):
    n, k = 30, 26; g = []
    for v in np.linspace(0, 1, k):
        row = []
        for u in np.linspace(-1, 1, n):
            y = -1.05 + 1.27 * v; body = qb(u, v); edge = abs(u) ** 9 * .42
            z = .90 + body + (.035 * math.sin(u * 7 + v * 3) * (1 - abs(u)) + .03 * math.sin(v * 9 + u * 2)) * min(1, v * 4) - edge - (.12 * (1 - v) ** 8)
            row.append(b.verts.new((u * 1.36, y + .06 * math.cos(u * 2.4) * v, z)))
        g.append(row)
    for i in range(k - 1):
        for j in range(n - 1): b.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]))
o = add(bm_mesh(quilt), mat('#5b7be0', .85)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .07; q.offset = 0; q = o.modifiers.new('b', 'BEVEL'); q.width = .02; q.segments = 2
def qz(u, v): return .90 + qb(u, v)
tube([(u * 1.36, .22 + .06 * math.cos(u * 2.4), qz(u, 1) + .03 - abs(u) ** 9 * .42) for u in np.linspace(-1, 1, 15)], .085, white)
for u, v, r in ((-.62, .75, .10), (-.25, .52, .10), (.14, .72, .11), (.5, .5, .10), (.74, .82, .08), (-.78, .35, .08), (.05, .28, .09), (-.1, .86, .08)): plate(star(5, r, r * .5), .02, yel, (u * 1.36, -1.05 + 1.27 * v, qz(u, v) + .05), (math.atan2(qb(u, v + .05) - qb(u, v - .05), .127), math.atan2(qb(u - .04, v) - qb(u + .04, v), .109), 0), .004)
done('t_koldra')
N_TOY = [n for n in GROUPS if n.startswith('t_')]
# ---- plener do biegu i skoków ----
trunk = mat('#9a6844', .8)
cone((0, 0, .45), .15, .10, .95, trunk, 12); [ball(c, r, mat(k, .9), 16) for c, r, k in (((0, 0, 1.45), .62, '#5cbf63'), ((-.42, 0, 1.15), .44, '#4fae55'), ((.42, 0, 1.18), .46, '#6cca70'), ((.05, -.3, 1.15), .42, '#62c268'), ((0, 0, 1.95), .40, '#7ad47c'))]; done('p_drzewo')
cone((0, 0, .2), .12, .10, .45, trunk, 12); [cone((0, 0, .65 + i * .42), .62 - i * .14, .10, .62, mat(k, .9), 18, bev=.03) for i, k in enumerate(('#2f9467', '#38a674', '#46b985'))]; ball((0, 0, 1.86), .07, yel, 10); done('p_choinka')
[ball(c, r, mat(k, .9), 14) for c, r, k in (((0, 0, .22), .32, '#58b85e'), ((-.28, 0, .15), .22, '#4aa553'), ((.28, .02, .16), .24, '#68c66c'))]; [ball(c, .045, pink, 8) for c in ((-.08, -.30, .28), (.14, -.27, .36), (-.27, -.20, .22), (.30, -.2, .22))]; done('p_krzak')
ball((0, 0, .16), (.34, .26, .22), mat('#b8b2bd', .85), 12); ball((.22, -.06, .10), (.18, .16, .13), mat('#cdc7d2', .85), 10); done('p_kamien')
cone((0, 0, .24), .24, .24, 1.5, trunk, 18, (0, pi / 2, 0), .03); [cone((s * .755, 0, .24), .20, .20, .02, mat('#e8c08f', .7), 18, (0, pi / 2, 0)) for s in (1, -1)]; ball((.2, -.1, .46), (.18, .14, .05), mat('#6cca70', .9), 10); done('p_kloda')
[cone((s * .92, 0, .95), .085, .085, 1.9, white, 14) for s in (1, -1)]; [torus((s * .92, 0, z), .088, .03, red, s=16) for s in (1, -1) for z in (.35, .85, 1.35)]; [ball((s * .92, 0, 1.96), .13, yel, 14) for s in (1, -1)]; box((0, 0, 1.62), (1.62, .09, .62), mat('#fff6e2', .7), .05); box((0, -.0, 1.62), (1.74, .05, .74), teal, .07); done('p_brama')
[ball(c, r, mat('#ffffff', .95), 16) for c, r in (((0, 0, 0), (.44, .30, .30)), ((-.42, 0, -.06), (.30, .24, .21)), ((.42, 0, -.05), (.32, .25, .22)), ((.16, 0, .17), (.27, .22, .22)), ((-.18, 0, .13), (.24, .2, .2)))]; done('p_chmura')
ball((0, 0, 0), (.30, .30, .35), red, 22); cone((0, 0, -.37), .055, .02, .06, red, 12); ball((-.11, -.20, .14), (.05, .03, .08), mat('#ffc7cd', .3), 10, (0, .4, 0)); tube([(0, 0, -.40), (.05, 0, -.6), (-.04, 0, -.8), (0, 0, -1.0)], .008, white); done('p_balon')
N_TOY += [n for n in GROUPS if n.startswith('p_')]
if __name__ == '__main__':
    for grp, names in (('akcesoria', N_WEAR), ('rekwizyty', N_FOOD + N_TOY)):
        bpy.ops.object.select_all(action='DESELECT'); [GROUPS[n].select_set(True) for n in names]
        bpy.ops.export_scene.gltf(filepath=f'{OUT}/{grp}.glb', export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_texcoords=False, export_image_format='NONE')
        print(grp, len(names), os.path.getsize(f'{OUT}/{grp}.glb') // 1024, 'KB', sum(len(GROUPS[n].data.polygons) for n in names), 'faces')
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/items.blend')
