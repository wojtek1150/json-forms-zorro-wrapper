"""Małe SDF-owe klocki do rzeźbienia postaci (numpy, wektorowo)."""
import numpy as np

def V(*a): return np.array(a, dtype=np.float64)

def ellipsoid(p, c, r):
    q = p - V(*c); r = V(*r)
    k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)

def sphere(p, c, r): return np.linalg.norm(p - V(*c), axis=1) - r

def round_cone(p, a, b, r1, r2):
    """Stożek z zaokrąglonymi końcami, między punktami a i b."""
    a, b = V(*a), V(*b); ba = b - a
    l2 = ba @ ba; rr = r1 - r2; a2 = l2 - rr * rr; il2 = 1.0 / l2
    pa = p - a; y = pa @ ba; z = y - l2
    x2 = np.sum((pa * l2 - np.outer(y, ba)) ** 2, axis=1)
    y2 = y * y * l2; z2 = z * z * l2
    k = np.sign(rr) * rr * rr * x2
    out = (np.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1
    m1 = np.sign(z) * a2 * z2 > k
    m2 = (~m1) & (np.sign(y) * a2 * y2 < k)
    out = np.where(m1, np.sqrt(x2 + z2) * il2 - r2, out)
    return np.where(m2, np.sqrt(x2 + y2) * il2 - r1, out)

def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25

def smax(a, b, k): return -smin(-a, -b, k)

def flat(p, c, s):
    """Spłaszcza przestrzeń wokół punktu c (osobno każda oś)."""
    return (p - V(*c)) / V(*s) + V(*c)

def rot(p, c, ax, deg):
    t = np.radians(deg); s, k = np.sin(t), np.cos(t); q = p - V(*c)
    i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[ax]
    r = q.copy(); r[:, i] = k * q[:, i] + s * q[:, j]; r[:, j] = -s * q[:, i] + k * q[:, j]
    return r + V(*c)

def grad(f, p, e=2e-3):
    g = np.zeros_like(p)
    for i in range(3):
        d = np.zeros(3); d[i] = e
        g[:, i] = f(p + d) - f(p - d)
    return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)

def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def noise3(p, seed=0):
    """Tani, gładki szum wartościowy 3D w [0,1]."""
    rng = np.random.default_rng(seed); tab = rng.random(4096)
    i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f)
    def h(d): 
        q = i + np.array(d)
        return tab[(q[:, 0] * 73856093 ^ q[:, 1] * 19349663 ^ q[:, 2] * 83492791) & 4095]
    x0 = lambda y, z: h((0, y, z)) * (1 - f[:, 0]) + h((1, y, z)) * f[:, 0]
    y0 = lambda z: x0(0, z) * (1 - f[:, 1]) + x0(1, z) * f[:, 1]
    return y0(0) * (1 - f[:, 2]) + y0(1) * f[:, 2]
