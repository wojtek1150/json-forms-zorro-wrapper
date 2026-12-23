"""Klocki do modelowania w Blenderze: bryły, materiały, łączenie w obiekty."""
import sys, os, math, json
import bpy, bmesh, numpy as np
from mathutils import Vector, Matrix, Euler
bpy.ops.wm.read_factory_settings(use_empty=True)
pi = math.pi; MATS = {}; FR = (math.pi / 2, 0, 0)   # FR: płytka frontem do kamery (-Y)
def hexc(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x / 12.92) if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c)
def mat(c, r=.55, m=0., em=0., a=1.):
    k = (c, r, m, em, a)
    if k in MATS: return MATS[k]
    t = bpy.data.materials.new(f'm{len(MATS)}'); t.use_nodes = True; b = t.node_tree.nodes['Principled BSDF']; rgb = hexc(c)
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if em: b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = em
    if a < 1: b.inputs['Alpha'].default_value = a
    MATS[k] = t; return t
CUR = []
def add(me, m, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=True, bevel=0, sub=0):
    o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; o.scale = scale if hasattr(scale, '__len__') else (scale,) * 3
    me.materials.append(m)
    for p in me.polygons: p.use_smooth = smooth
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = .6
    if sub: q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = sub
    CUR.append(o); return o
def bm_mesh(fn):
    b = bmesh.new(); fn(b); me = bpy.data.meshes.new('g'); b.to_mesh(me); b.free(); return me
def ball(c, r, m, s=20, rot=(0, 0, 0)): return add(bm_mesh(lambda b: bmesh.ops.create_uvsphere(b, u_segments=s, v_segments=max(6, s // 2), radius=1)), m, c, rot, r)
def box(c, s, m, bev=.02, rot=(0, 0, 0)):
    o = add(bm_mesh(lambda b: bmesh.ops.create_cube(b, size=1)), m, c, rot); o.data.transform(Matrix.Diagonal((*s, 1)))
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3
    return o
def cone(c, r1, r2, h, m, s=28, rot=(0, 0, 0), bev=0, scale=1): return add(bm_mesh(lambda b: bmesh.ops.create_cone(b, cap_ends=True, segments=s, radius1=r1, radius2=max(r2, .001), depth=h)), m, c, rot, scale, bevel=bev)
def torus(c, R, r, m, rot=(0, 0, 0), s=32, s2=10, scale=1, arc=1.):
    def f(b):
        n = s if arc == 1 else s + 1
        rings = [[b.verts.new(((R + r * math.cos(j / s2 * 2 * pi)) * math.cos(i / s * 2 * pi * arc), (R + r * math.cos(j / s2 * 2 * pi)) * math.sin(i / s * 2 * pi * arc), r * math.sin(j / s2 * 2 * pi))) for j in range(s2)] for i in range(n)]
        for i in range(s):
            for j in range(s2): b.faces.new((rings[i][j], rings[(i + 1) % n][j], rings[(i + 1) % n][(j + 1) % s2], rings[i][(j + 1) % s2]))
    return add(bm_mesh(f), m, c, rot, scale)
def lathe(prof, m, c=(0, 0, 0), s=36, rot=(0, 0, 0), scale=1, bev=0):
    def f(b):
        rg = []
        for r, z in prof: rg.append([b.verts.new((max(r, 1e-4) * math.cos(i / s * 2 * pi), max(r, 1e-4) * math.sin(i / s * 2 * pi), z)) for i in range(s)])
        for k in range(len(prof) - 1):
            for i in range(s): b.faces.new((rg[k][i], rg[k][(i + 1) % s], rg[k + 1][(i + 1) % s], rg[k + 1][i]))
        bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0005); bmesh.ops.recalc_face_normals(b, faces=b.faces)
    return add(bm_mesh(f), m, c, rot, scale, bevel=bev)
def tube(pts, r, m, res=6, closed=False, taper=None):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2; cu.use_fill_caps = True; cu.resolution_u = res
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1); sp.use_cyclic_u = closed
    for i, p in enumerate(pts): q = sp.bezier_points[i]; q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'; q.radius = taper[i] if taper else 1
    o = bpy.data.objects.new('c', cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear(); return add(me, m)
def plate(pts, h, m, c=(0, 0, 0), rot=(0, 0, 0), bev=.02, scale=1):   # wytłoczony kształt 2D (oś Z = grubość)
    def f(b):
        fc = b.faces.new([b.verts.new((x, y, -h / 2)) for x, y in pts]); r = bmesh.ops.extrude_face_region(b, geom=[fc])
        bmesh.ops.translate(b, vec=(0, 0, h), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(b, faces=b.faces)
    return add(bm_mesh(f), m, c, rot, scale, bevel=bev)
def star(n=5, R=1., r=.5, a0=pi / 2): return [((R if i % 2 == 0 else r) * math.cos(a0 + i * pi / n), (R if i % 2 == 0 else r) * math.sin(a0 + i * pi / n)) for i in range(2 * n)]
def heart(s=1., n=36): 
    o = []
    for i in range(n): t = i / n * 2 * pi; o.append((s * math.sin(t) ** 3, s * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16))
    return o[::-1]
def circ(r, n=28): return [(r * math.cos(i / n * 2 * pi), r * math.sin(i / n * 2 * pi)) for i in range(n)]
def rrect(w, h, r, n=6):
    o = []
    for cx, cy, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 1), (-w / 2 + r, -h / 2 + r, 2), (w / 2 - r, -h / 2 + r, 3)):
        o += [(cx + r * math.cos((a + i / n) * pi / 2), cy + r * math.sin((a + i / n) * pi / 2)) for i in range(n + 1)]
    return o
GROUPS = {}
def done(name):
    global CUR
    for o in CUR: 
        bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.convert(target='MESH')
    bpy.ops.object.select_all(action='DESELECT')
    for o in CUR: o.select_set(True)
    bpy.context.view_layer.objects.active = CUR[0]
    if len(CUR) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.name = o.data.name = name; GROUPS[name] = o; CUR = []; return o

