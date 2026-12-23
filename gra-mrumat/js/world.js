// Scena: pokoje z rzutowaną teksturą, kamera, światło, cząsteczki, zwierzak.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Pet } from './pet.js';

const GL = new GLTFLoader(), TL = new THREE.TextureLoader(), A = 'assets/', clamp = THREE.MathUtils.clamp;
export const ROOMS = {
  salon:     { name: 'Pokój',     sun: 2.0, sunC: '#ffe9c8', hemi: 2.15, sky: '#fff6ea', gnd: '#e8a06c', shadow: 0.30, tint: 1 },
  kuchnia:   { name: 'Kuchnia',   sun: 2.0, sunC: '#fff0d0', hemi: 2.15, sky: '#fff8e8', gnd: '#c9d9b8', shadow: 0.26, tint: 1 },
  lazienka:  { name: 'Łazienka',  sun: 1.8, sunC: '#ffffff', hemi: 2.1, sky: '#f2fbff', gnd: '#f5c6d0', shadow: 0.22, tint: 1 },
  sypialnia: { name: 'Sypialnia', sun: 1.9, sunC: '#ffe9d6', hemi: 2.1, sky: '#f1ecff', gnd: '#e0a880', shadow: 0.28, tint: 1, night: { sun: 1.35, sunC: '#ffc58a', dir: [3, 2.2, 1.2], hemi: 1.05, sky: '#8190ea', gnd: '#3a3570', shadow: 0.35 } },
  ogrod:     { name: 'Ogród',     sun: 2.6, sunC: '#fff2c9', hemi: 2.0, sky: '#e6f6ff', gnd: '#8fd070', shadow: 0.34, dir: [-2.6, 4.6, 2.2], night: { sun: 1.0, sunC: '#ffd9a0', dir: [2, 3, 2.5], hemi: 1.25, sky: '#9fb0f5', gnd: '#3f7a5a', shadow: 0.4 } },
};
const CAM = new THREE.Vector3(0, 2.0, 10.5), AIM = new THREE.Vector3(0, 1.35, 0), PF = 34, ASP = 1.6;

export class World {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.r.toneMapping = THREE.NeutralToneMapping; this.r.shadowMap.enabled = true;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 120); this.scene.background = new THREE.Color('#bfe6e0');
    this.proj = new THREE.PerspectiveCamera(PF, ASP, 0.1, 100); this.proj.position.copy(CAM); this.proj.lookAt(AIM); this.proj.updateMatrixWorld(true);
    this.hemi = new THREE.HemisphereLight('#fff', '#ddd', 1.8); this.sun = new THREE.DirectionalLight('#fff', 2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.radius = 5; this.sun.shadow.bias = -0.0015; this.sun.shadow.normalBias = 0.03; Object.assign(this.sun.shadow.camera, { left: -2, right: 2, top: 3, bottom: -1.2, near: 0.5, far: 14 }); this.scene.add(this.hemi, this.sun, this.sun.target);
    this.room = null; this.rooms = {}; this.tex = {}; this.props = {}; this.wearables = {}; this.active = true; this.home = new THREE.Group(); this.scene.add(this.home);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), new THREE.ShadowMaterial({ opacity: 0.3, color: '#4a2433' })); this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = 0.045; this.floor.receiveShadow = true; this.home.add(this.floor);
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(60,24,36,.62)'); gr.addColorStop(0.55, 'rgba(60,24,36,.26)'); gr.addColorStop(1, 'rgba(60,24,36,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.15), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); this.blob.rotation.x = -Math.PI / 2; this.blob.position.set(0, 0.05, 0.03); this.home.add(this.blob);
    this.par = new THREE.Vector2(); this.parT = new THREE.Vector2(); this.zoom = 1; this.zoomT = 1; this.lift = 0; this.liftT = 0; this.shiftY = 0; this.parts = []; this.updaters = new Set(); this.q = 'auto'; this.dpr = Math.min(devicePixelRatio || 1, 2); this.slow = 0; this.fade = 1; this.resize(); this.buildParticles();
  }

  async load(kind, onp) {
    let done = 0; const urls = [`${kind}.glb`, `${kind}-maska.webp`, 'rekwizyty.glb', 'akcesoria.glb', 'salon.glb', 'salon.webp'], tick = (x) => { onp?.(++done / urls.length); return x; };
    const [pg, pm, pr, ak] = await Promise.all([...urls.map((u) => (u.endsWith('glb') ? GL : TL).loadAsync(A + u).then(tick))]);
    for (const o of [...pr.scene.children]) this.props[o.name] = o; for (const o of [...ak.scene.children]) this.wearables[o.name] = o;
    for (const g of [pr.scene, ak.scene]) g.traverse((o) => { if (o.isMesh) { o.material.metalness = 0; if ((o.parent?.name || '').startsWith('p_chmura') || o.name.startsWith('p_chmura')) { o.material.emissive.set('#dfeeff'); o.material.emissiveIntensity = 0.42; } if (o.material.opacity < 1) { o.material.transparent = true; o.material.depthWrite = false; o.renderOrder = 40; } } });
    this.kind = kind; this.pet = new Pet(pg, pm, { shells: this.shells() }); this.home.add(this.pet.root);
    this.quilt = this.prop('t_koldra'); this.quilt.visible = false; this.home.add(this.quilt); this.ball = this.prop('t_pilka'); this.ball.visible = false; this.ball.scale.setScalar(1.55); this.ball.traverse((o) => (o.castShadow = true)); this.home.add(this.ball);
    this.buildFoam();
  }
  async setKind(kind) { if (kind === this.kind) return; const [g, m] = await Promise.all([GL.loadAsync(`${A}${kind}.glb`), TL.loadAsync(`${A}${kind}-maska.webp`)]); const old = this.pet; this.pet = new Pet(g, m, { shells: this.shells() }); this.kind = kind; old.root.removeFromParent(); this.home.add(this.pet.root); }
  prop(n) { const o = this.props[n].clone(); return o; }
  dress(on) { for (const [sl, bone] of [['hat', 'head'], ['gl', 'head'], ['nk', 'chest'], ['bk', 'chest']]) this.pet.wear(sl, on[sl] ? this.wearables[on[sl]].clone() : null, bone); }

  shells() { return this.q === 'niska' ? 0 : this.q === 'średnia' ? 8 : this.q === 'wysoka' ? 18 : 13; }
  quality(q) { this.q = q; this.dpr = Math.min(devicePixelRatio || 1, q === 'niska' ? 1.25 : q === 'wysoka' ? 2.5 : 2); this.pet?.setShells(this.shells()); this.resize(); this.slow = 0; }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = this.own ? this.gfov(w / h) : w / h > ASP * 0.94 ? 26 : 30; this.cam.updateProjectionMatrix(); this.wide = w / h > 1; }

  // Pokój = lekka bryła, na którą rzutujemy gotowy render z tej samej kamery.
  async room3d(id, night) {
    const key = id + (night ? '-noc' : ''), t = (f, srgb = true) => (this.tex[f] ??= TL.loadAsync(A + f).then((x) => { x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.generateMipmaps = false; x.minFilter = THREE.LinearFilter; return x; }));
    this.rooms[id] ??= GL.loadAsync(`${A}${id}.glb`).then((g) => { let m; g.scene.traverse((o) => { if (o.isMesh) m = o; }); m.geometry.computeBoundingSphere(); m.frustumCulled = false; const u = { tA: { value: null }, tB: { value: null }, mix_: { value: 0 }, mask: { value: null }, tint: { value: new THREE.Color('#fff') }, pm: { value: new THREE.Matrix4().multiplyMatrices(this.proj.projectionMatrix, this.proj.matrixWorldInverse) }, pic: { value: null }, dim: { value: 1 } };
      m.material = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: 'uniform mat4 pm; varying vec4 c; void main(){ c = pm*vec4(position,1.); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'uniform sampler2D tA,tB,mask; uniform float mix_,dim; uniform vec3 tint; varying vec4 c; void main(){ vec2 u = clamp(c.xy/c.w*.5+.5, .002, .998); vec3 a = mix(texture2D(tA,u).rgb, texture2D(tB,u).rgb, mix_); float m = texture2D(mask,u).r; float l = dot(a,vec3(.3,.59,.11)); a = mix(a, tint.r+tint.g+tint.b > 2.99 ? a : l*1.12*tint, m); gl_FragColor = vec4(a*dim,1.);\n#include <colorspace_fragment>\n }' });
      m.material.toneMapped = false; return m; });
    const white = (this.white ??= (() => { const d = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); d.needsUpdate = true; return d; })());
    const [m, a, k] = await Promise.all([this.rooms[id], t(key + '.webp'), ROOMS[id].tint ? t(id + '-sciana.webp', false).catch(() => white) : white]); return { m, a, k };
  }
  async go(id, night = false) {
    const tok = (this.tok = {}); const { m, a, k } = await this.room3d(id, night); if (tok !== this.tok) return; const u = m.material.uniforms;
    if (this.room !== id) { if (this.mesh) this.home.remove(this.mesh); this.mesh = m; this.home.add(m); u.tA.value = u.tB.value = a; u.mix_.value = 0; this.room = id; } else { u.tA.value = u.mix_.value > 0.5 ? u.tB.value : u.tA.value; u.tB.value = a; u.mix_.value = 0; this.mixing = true; }
    u.mask.value = k; u.tint.value.set(this.wall || '#fff'); this.night = night; const c = { ...ROOMS[id], ...(night ? ROOMS[id].night : {}) }; this.look = c; this.light(c, this.mixing ? 0.03 : 1); this.picture?.(id);
    const P = this.pet; P.root.position.set(0, 0.04, 0); P.root.rotation.set(0, 0, 0); this.quilt.visible = id === 'sypialnia'; this.foam.visible = id === 'lazienka'; this.ball.visible = id === 'ogrod'; this.floor.visible = this.blob.visible = id !== 'sypialnia' && id !== 'lazienka';
    this.zoomT = 1; this.liftT = 0; if (id === 'lazienka') P.root.position.set(0, 0.20, 0); if (id === 'ogrod') { this.ball.position.set(0.95, 0.27, 0.55); this.ballV = new THREE.Vector3(); }
  }
  light(c, k = 1) { this.lt = c; this.ltK = k; if (k === 1) this.applyLight(1); }
  applyLight(k) { const c = this.lt; this.sun.intensity += (c.sun - this.sun.intensity) * k; this.hemi.intensity += (c.hemi - this.hemi.intensity) * k; this._c ??= new THREE.Color(); this.sun.color.lerp(this._c.set(c.sunC), k); this.hemi.color.lerp(this._c.set(c.sky), k); this.hemi.groundColor.lerp(this._c.set(c.gnd), k); this.floor.material.opacity += (c.shadow - this.floor.material.opacity) * k; this._v ??= new THREE.Vector3(); this.sun.position.lerp(this._v.set(...(c.dir || [-2.2, 4.4, 3.6])), k); this.pet.eyeU.night.value += ((this.night ? 0.62 : 1) - this.pet.eyeU.night.value) * k; this.pet.u.uRim.value.lerp(this._c.set(this.night ? '#8ea2ff' : '#ffe2b8'), k); }

  // Ramka na ścianie w salonie pokazuje pokolorowany obrazek dziecka
  setPicture(canvas) { if (!canvas) { this.frame && (this.frame.visible = false); return; } if (!this.frame) { this.frame = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.74), new THREE.MeshBasicMaterial({ toneMapped: false, color: '#f4ead9' })); this.frame.position.set(0.98, 2.92, -2.49); this.home.add(this.frame); } this.frame.material.map?.dispose(); const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.frame.material.map = t; this.frame.material.needsUpdate = true; this.picture = (id) => (this.frame.visible = id === 'salon'); this.picture(this.room); }
  setWall(c) { this.wall = c; if (this.mesh) this.mesh.material.uniforms.tint.value.set(c); }

  buildFoam() { this.foam = new THREE.Group(); this.foam.visible = false; this.home.add(this.foam); this.foamK = 0; const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25, emissive: '#dff3ff', emissiveIntensity: 0.22 }), g = new THREE.SphereGeometry(1, 14, 10); this.foamB = []; for (let i = 0; i < 74; i++) { const a = i * 2.399, r = Math.sqrt((i + 0.5) / 74), b = new THREE.Mesh(g, m); b.position.set(Math.cos(a) * r * 1.34, 0.70 + (i % 5) * 0.018, Math.sin(a) * r * 0.80); b.userData = { s: 0.10 + ((i * 7) % 11) * 0.010, p: i }; this.foam.add(b); this.foamB.push(b); }
    const w = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: '#8fdcf2', roughness: 0.05, transparent: true, opacity: 0.88 })); w.rotation.x = -Math.PI / 2; w.scale.set(1.46, 0.9, 1); w.position.y = 0.68; this.foam.add(w);
    this.suds = []; for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(g, m); b.visible = false; b.userData.k = 0; this.home.add(b); this.suds.push(b); } }

  buildParticles() { const mk = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const heart = (g) => { g.fillStyle = '#ff5274'; g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(-6, 28, 12, 2, 32, 20); g.bezierCurveTo(52, 2, 70, 28, 32, 56); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(20, 22, 5, 7, -0.6, 0, 7); g.fill(); };
    const star = (g) => { g.fillStyle = '#ffd23f'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 13 : 29, a = -Math.PI / 2 + (i * Math.PI) / 5; g.lineTo(32 + r * Math.cos(a), 32 + r * Math.sin(a)); } g.fill(); };
    const bub = (g) => { const r = g.createRadialGradient(26, 24, 4, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.3, 'rgba(220,245,255,.25)'); r.addColorStop(0.9, 'rgba(170,220,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,.95)'); g.fillStyle = r; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); };
    const zz = (g) => { g.fillStyle = '#fff'; g.font = '800 54px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText('z', 32, 48); }; const crumb = (g) => { g.fillStyle = '#c98548'; g.beginPath(); g.arc(32, 32, 22, 0, 7); g.fill(); }; const dust = (g) => { g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill(); }; const note = (g) => { g.fillStyle = '#12797a'; g.beginPath(); g.ellipse(24, 48, 11, 8, -0.4, 0, 7); g.fill(); g.fillRect(32, 10, 5, 38); g.beginPath(); g.moveTo(37, 10); g.quadraticCurveTo(56, 16, 48, 34); g.quadraticCurveTo(50, 22, 37, 22); g.fill(); };
    this.pt = Object.fromEntries(Object.entries({ heart, star, bub, zz, crumb, dust, note }).map(([k, f]) => [k, mk(f)])); this.pool = []; }
  burst(kind, pos, n = 8, o = {}) { for (let i = 0; i < n; i++) { const s = this.pool.pop() || new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false })); s.material.map = this.pt[kind]; s.material.needsUpdate = true; s.position.copy(pos); s.renderOrder = 60; const a = Math.random() * 6.28, v = (o.v ?? 1.2) * (0.5 + Math.random() * 0.7); s.userData = { vx: Math.cos(a) * v * (o.sx ?? 1), vy: (o.up ?? 1.4) + Math.sin(a) * v * 0.5, vz: 0.4, g: o.g ?? -1.6, t: 0, d: (o.d ?? 1.1) * (0.7 + Math.random() * 0.6), s: (o.s ?? 0.2) * (0.7 + Math.random() * 0.6) }; (o.parent || this.home).add(s); this.parts.push(s); } }
  headPos() { return this.pet.bones.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.45, 0.6)); }

  // Dokąd trafia palec: części ciała jako proste kule (tanie i odporne na futro)
  setInset(px) { this.side = innerWidth >= 900; this.sideT = this.side && px > 0 ? innerWidth * 0.165 : 0; this.insT = this.side ? 40 : Math.max(px, Math.min(120, innerHeight * 0.14)); }   // na szerokim ekranie panel stoi z boku
  // Gry 3D przejmują scenę: dom znika, zwierzak przechodzi do ich grupy
  enter(group, look, fov = () => 30) { this.own = true; this.gfov = fov; this.resize(); this.home.visible = false; this.insT = this.ins = this.sideT = this.sx = 0; this.cam.clearViewOffset(); this.scene.add(group); group.add(this.pet.root); this.saved = this.look; this.scene.background = new THREE.Color(look.bg); this.scene.fog = look.fog ? new THREE.Fog(look.bg, ...look.fog) : null; this.night = false; this.light({ ...ROOMS.ogrod, ...look }); }
  leave(group) { this.own = false; this.scene.remove(group); this.home.add(this.pet.root); this.home.visible = true; this.scene.fog = null; const P = this.pet; P.mode = 'idle'; P.yaw = 0; P.yawCur = 0; P.air = 0; P.stop(); P.root.scale.setScalar(1); P.root.rotation.set(0, 0, 0); this.sun.target.position.set(0, 0, 0); this.cam.up.set(0, 1, 0); this.resize(); group.traverse((o) => { if (o.userData.own) { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); } }); }
  hit(x, y) {
    const n = new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), rc = (this.rc ??= new THREE.Raycaster()); rc.setFromCamera(n, this.cam); const B = this.pet.bones, p = new THREE.Vector3(); let best = null;
    const test = (name, bone, off, r) => { B[bone].localToWorld(p.set(...off)); const d = rc.ray.distanceToPoint(p); if (d < r) { const z = p.distanceTo(rc.ray.origin) - r; if (!best || z < best.z) best = { name, z, p: rc.ray.at(z + r * 0.4, new THREE.Vector3()) }; } };
    test('glowa', 'head', [0, 0.42, 0], 0.62); test('nos', 'head', [0, 0.2, 0.55], 0.12); test('brzuch', 'spine', [0, 0.02, 0.05], 0.40); test('lapaL', 'handL', [0, 0, 0], 0.17); test('lapaR', 'handR', [0, 0, 0], 0.17); test('stopaL', 'footL', [0, 0, 0.1], 0.2); test('stopaR', 'footR', [0, 0, 0.1], 0.2);
    if (this.ball.visible && rc.ray.distanceToPoint(this.ball.position) < 0.34) best = { name: 'pilka', p: this.ball.position.clone() }; if (best) { const h = this.pet.bones.head.getWorldPosition(new THREE.Vector3()).project(this.cam); best.x = clamp((n.x - h.x) * 3.4 * this.cam.aspect, -1, 1); } return best;
  }
  project(v) { const p = v.clone().project(this.cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }
  unproject(x, y, z = 1) { const rc = (this.rc2 ??= new THREE.Raycaster()); rc.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), this.cam); const t = (z - rc.ray.origin.z) / rc.ray.direction.z; return rc.ray.at(t, new THREE.Vector3()); }

  update(dt) {
    const k = 1 - Math.exp(-dt * 5); this.par.lerp(this.parT, k); this.zoom += (this.zoomT - this.zoom) * k; this.lift += (this.liftT - this.lift) * k;
    if (!this.own) { this.cam.position.set(this.par.x * 0.55, CAM.y + this.par.y * 0.22 + this.lift, 10.5 / this.zoom); this.cam.lookAt(this.par.x * 0.10, AIM.y + this.lift + this.shiftY, 0); this.ins = (this.ins || 0) + ((this.insT || 0) - (this.ins || 0)) * (1 - Math.exp(-dt * 7)); this.sx = (this.sx || 0) + ((this.sideT || 0) - (this.sx || 0)) * (1 - Math.exp(-dt * 7)); if (this.ins > 1 || this.sx > 1) this.cam.setViewOffset(innerWidth, innerHeight, this.sx, this.ins / 2, innerWidth, innerHeight); else if (this.cam.view?.enabled) this.cam.clearViewOffset(); }
    if (this.mixing) { const u = this.mesh.material.uniforms.mix_; u.value = Math.min(1, u.value + dt * 1.1); if (u.value === 1) this.mixing = false; } if (this.ltK < 1) this.applyLight(1 - Math.exp(-dt * 3));
    this.pet.update(dt); const P = this.pet;
    if (this.floor.visible) { const h = P.offCur.y; this.blob.material.opacity = clamp(1 - h * 1.4, 0.2, 1); const s = 1 + h * 0.5; this.blob.scale.set(s, s, 1); this.blob.position.x = P.root.position.x + P.offCur.x; }
    if (this.room === 'lazienka') { const t = P.time; this.foamB.forEach((b) => { const u = b.userData, s = u.s * (0.25 + this.foamK * 1.05) * (1 + 0.05 * Math.sin(t * 2 + u.p)); b.scale.setScalar(Math.max(0.001, s)); b.position.y = 0.70 + (u.p % 5) * 0.018 * this.foamK + Math.sin(t * 1.6 + u.p) * 0.008; }); }
    for (const b of this.suds) if (b.visible) { b.userData.k = clamp(b.userData.k + (b.userData.t - b.userData.k) * k, 0, 1); b.scale.setScalar(Math.max(0.001, b.userData.s * b.userData.k)); if (b.userData.k < 0.02 && !b.userData.t) b.visible = false; }
    if (this.ball.visible && this.ballV) this.ballStep(dt);
    for (let i = this.parts.length - 1; i >= 0; i--) { const s = this.parts[i], u = s.userData; u.t += dt; if (u.t > u.d) { s.removeFromParent(); this.parts.splice(i, 1); this.pool.push(s); continue; } u.vy += u.g * dt; s.position.x += u.vx * dt; s.position.y += u.vy * dt; s.position.z += u.vz * dt; const q = u.t / u.d; s.scale.setScalar(u.s * Math.min(1, q * 8) * (1 - q * q * 0.4)); s.material.opacity = 1 - q * q; }
    for (const f of this.updaters) f(dt);
  }
  ballStep(dt) { const b = this.ball, v = this.ballV, g = 0.29; v.y -= 7 * dt; b.position.addScaledVector(v, dt); if (b.position.y < g) { b.position.y = g; if (Math.abs(v.y) > 0.8) this.onBounce?.(); v.y = Math.abs(v.y) * 0.62; if (v.y < 0.4) v.y = 0; v.x *= 0.86; v.z *= 0.86; } const lim = this.wide ? 3 : 1.15; if (Math.abs(b.position.x) > lim) { b.position.x = Math.sign(b.position.x) * lim; v.x *= -0.7; } if (b.position.z > 1.6 || b.position.z < 0.35) { b.position.z = clamp(b.position.z, 0.35, 1.6); v.z *= -0.6; } b.rotation.z -= (v.x * dt) / 0.25; b.rotation.x += (v.z * dt) / 0.25; }
  kickBall(dx = 0) { this.ballV.set(dx || (Math.random() - 0.5) * 2.4, 4.6 + Math.random() * 1.2, (Math.random() - 0.4) * 0.8); }

  frame_(dt) { // automatyczna jakość: jeśli telefon nie nadąża, mniej warstw futra i mniejsza rozdzielczość
    this.update(dt); this.r.render(this.scene, this.cam);
    if (this.q === 'auto' && !document.hidden) { this.slow = this.slow * 0.97 + (dt > 0.028 ? 0.03 : 0); this.age = (this.age || 0) + 1; if (this.slow > 0.62 && this.age > 90) { this.age = 0; this.slow = 0.2; const n = this.pet.shells.length; if (n > 5) this.pet.setShells(Math.max(5, n - 4)); else if (this.dpr > 1.1) { this.dpr = Math.max(1, this.dpr - 0.35); this.resize(); } } }
  }
}
