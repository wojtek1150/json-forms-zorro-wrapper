// Zwierzak: futro warstwowe, oczy, mimika i animacja proceduralna.
import * as THREE from 'three';

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, TAU = Math.PI * 2;
const ease = (t) => t * t * (3 - 2 * t);
const bump = (t, a = 0.18, b = 0.8) => ease(clamp(t / a, 0, 1)) * (1 - ease(clamp((t - b) / (1 - b), 0, 1)));

export const COATS = {
  rudy:     { name: 'Rudzielec', base: '#f2a24e', dark: '#c4611f', light: '#fff3e0', iris: '#4fae6b' },
  bury:     { name: 'Bury tygrysek', base: '#a99a8c', dark: '#53473f', light: '#f6efe6', iris: '#e0a92e' },
  sniezny:  { name: 'Śnieżka', base: '#f7f3ee', dark: '#dcd3ca', light: '#ffffff', iris: '#3f9fe0' },
  czarny:   { name: 'Nocna Mruczka', base: '#4a4652', dark: '#24212b', light: '#f3eff2', iris: '#f0c02e' },
  karmel:   { name: 'Karmelek', base: '#d9a06e', dark: '#7a4526', light: '#fff0dc', iris: '#58b7a8' },
  zloty:    { name: 'Złoty ryś', base: '#e0a566', dark: '#5b3520', light: '#fff4e2', iris: '#d79b2c' },
  syberyj:  { name: 'Ryś syberyjski', base: '#c9c0b6', dark: '#4b4544', light: '#ffffff', iris: '#6fb8c9' },
  rudyrys:  { name: 'Lisi ryś', base: '#e2854a', dark: '#47261c', light: '#ffeedd', iris: '#7db84d' },
  mietowy:  { name: 'Miętowa magia', base: '#8fdcc4', dark: '#2f8f84', light: '#f4fffa', iris: '#f07a9b' },
  malina:   { name: 'Malinowa pianka', base: '#ff9fb8', dark: '#d4537f', light: '#fff2f5', iris: '#4a8fe0' },
  kosmos:   { name: 'Kosmiczny', base: '#5667c9', dark: '#262a6b', light: '#cfe4ff', iris: '#ffd23f' },
};

let furTex;
function furNoise() {                        // wysokości włosków: stożki w losowych punktach, kafelkowalne
  if (furTex) return furTex;
  const n = 256, cells = 60, out = new Uint8Array(n * n * 4), cs = n / cells;
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const hgt = new Float32Array(n * n), tint = new Float32Array(n * n);
  for (let i = 0; i < cells * cells * 1.5; i++) {
    const cx = rnd() * n, cy = rnd() * n, r = cs * (0.55 + rnd() * 0.5), h = 0.45 + rnd() * 0.55, t = rnd();
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const v = h * (1 - Math.hypot(x - cx, y - cy) / r), k = ((y + n) % n) * n + ((x + n) % n);
      if (v > hgt[k]) { hgt[k] = v; tint[k] = t; }
    }
  }
  for (let k = 0; k < n * n; k++) { out[k * 4] = hgt[k] * 255; out[k * 4 + 1] = tint[k] * 255; out[k * 4 + 3] = 255; }
  furTex = new THREE.DataTexture(out, n, n); furTex.wrapS = furTex.wrapT = THREE.RepeatWrapping;
  furTex.magFilter = THREE.LinearFilter; furTex.minFilter = THREE.LinearMipmapLinearFilter; furTex.generateMipmaps = true; furTex.needsUpdate = true;
  return furTex;
}

const COAT_GLSL = `
uniform vec3 cBase, cDark, cLight, cPink; uniform float uWet, uDirt, uBlush;
varying float vFur; varying float vAo; varying vec3 vBind;
vec3 coat(vec3 m){
  vec3 c = mix(cBase, cDark, m.r); c = mix(c, cLight, m.g); c = mix(c, cPink, m.b);
  float cheek = smoothstep(.16,.02,length((vBind-vec3(sign(vBind.x)*.40,1.235,.40))*vec3(1.,1.35,1.)));
  c = mix(c, vec3(1.,.42,.42), cheek*uBlush*.55);
  float d = smoothstep(.52,.70,sin(vBind.x*9.+1.3)*.35+sin(vBind.y*8.+vBind.z*5.)*.35+sin(vBind.z*11.-vBind.x*4.)*.3+.42);
  c = mix(c, vec3(.42,.30,.20), d*uDirt*.65);
  return c*mix(1.,.62,uWet);
}`;

export class Pet {
  constructor(gltf, mask, { shells = 14 } = {}) {
    this.root = new THREE.Group(); this.inner = new THREE.Group(); this.root.add(this.inner);
    this.inner.add(gltf.scene); this.bones = {}; this.time = Math.random() * 10; this.items = {};
    gltf.scene.traverse((o) => { if (o.isBone) this.bones[o.name] = o; if (o.isSkinnedMesh) this.body = o; });
    gltf.scene.updateMatrixWorld(true);
    this.rest = {}; this.bind = {};
    for (const [n, b] of Object.entries(this.bones)) { this.rest[n] = b.position.clone(); this.bind[n] = b.getWorldPosition(new THREE.Vector3()); }
    mask.flipY = false; mask.wrapS = mask.wrapT = THREE.RepeatWrapping; mask.anisotropy = 4;
    this.u = {
      cBase: { value: new THREE.Color() }, cDark: { value: new THREE.Color() }, cLight: { value: new THREE.Color() }, cPink: { value: new THREE.Color('#ff9d9a') },
      uWet: { value: 0 }, uDirt: { value: 0 }, uBlush: { value: 0.5 }, uSway: { value: new THREE.Vector3() }, uFur: { value: furNoise() }, uLen: { value: 0.085 },
      uRim: { value: new THREE.Color('#ffe2b8') }, uRimK: { value: 0.55 },
    };
    this.body.material = this.material(mask, 0); this.body.castShadow = true; this.body.frustumCulled = false; this.body.receiveShadow = true;
    this.mask = mask; this.shells = []; this.setShells(shells);
    this.buildFace(gltf); this.setCoat('rudy');
    this.pose = {}; for (const n in this.bones) this.pose[n] = { x: 0, y: 0, z: 0 };
    this.cur = structuredClone(this.pose); this.off = new THREE.Vector3(); this.offCur = new THREE.Vector3();
    this.yaw = 0; this.yawCur = 0; this.roll = 0; this.pitch = 0; this.pitchCur = 0; this.squash = 1; this.sq = 1; this.sqV = 0;
    this.look = new THREE.Vector2(); this.lookCur = new THREE.Vector2(); this.lookBias = new THREE.Vector2(); this.nextLook = 0;
    this.lid = 0; this.lidCur = 0; this.lidLow = 0; this.lidLowCur = 0; this.blink = 0; this.nextBlink = 2; this.mouthT = 0; this.mouthCur = 0; this.brow = 0; this.browCur = 0; this.pupil = 1; this.pupilCur = 1;
    this.mode = 'idle'; this.act = null; this.petting = 0; this.mood = 1; this.tail = { v: 0, a: 0 }; this.earF = { L: 0, R: 0 };
    this.holder = new THREE.Group(); this.bones.handR.add(this.holder);
  }

  material(mask, h) {
    const m = new THREE.MeshStandardMaterial({ map: mask, roughness: 0.92, metalness: 0, vertexColors: true });
    const shell = h > 0;
    if (shell) { m.alphaTest = 0.5; m.alphaToCoverage = true; }
    const uH = { value: h };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u, { uH });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        uniform float uH, uLen, uWet; uniform vec3 uSway; varying float vFur; varying float vAo; varying vec3 vBind;`)
        .replace('#include <color_vertex>', 'vAo = color.r; vFur = color.g; vBind = position;')
        .replace('#include <begin_vertex>', `vec3 transformed = position;
          ${shell ? `vec3 comb = position.y > 1.06 ? normalize(position - vec3(0.,1.36,.62)) + vec3(0.,-.25,0.) : vec3(0.,-1.,0.);
          if (position.y > 1.75) comb = vec3(sign(position.x)*.25,1.,-.1);
          comb -= normal*dot(comb,normal);
          float L = color.g*uLen*mix(1.,.55,uWet);
          transformed += normal*L*uH*(1.-.18*uH) + (comb*.75*(1.+uWet) + uSway)*L*uH*uH;` : ''}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uH, uRimK; uniform vec3 uRim; uniform sampler2D uFur; ${COAT_GLSL}`)
        .replace('#include <map_fragment>', `vec4 msk = texture2D(map, vMapUv);
          ${shell ? `vec4 fn = texture2D(uFur, vMapUv*5.5);
          float cut = mix(fn.r, step(.42, fn.r)*fn.r*1.15, uWet) - uH*.93;
          if (vFur < .06) cut = -1.;
          diffuseColor.a = clamp(cut/max(fwidth(cut),.002)+.5, 0., 1.);
          vec3 cc = coat(msk.rgb)*(.955+.09*fn.g)*mix(.88,1.10,uH);` : `vec3 cc = coat(msk.rgb)*mix(1.,.90,smoothstep(.05,.3,vFur));`}
          diffuseColor.rgb = cc*mix(.62,1.,vAo);`)
        .replace('#include <color_fragment>', '')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { float fr = pow(1.-saturate(dot(normalize(vNormal), normalize(vViewPosition))), 2.6);
          totalEmissiveRadiance += uRim*diffuseColor.rgb*fr*uRimK*vAo*${shell ? '(.25+uH)' : '.3'}; }`);
    };
    m.customProgramCacheKey = () => (shell ? 'futro' : 'skora');
    return m;
  }

  setShells(n) {
    this.shells.forEach((s) => { s.removeFromParent(); s.material.dispose(); }); this.shells = [];
    for (let i = 1; i <= n; i++) {
      const s = new THREE.SkinnedMesh(this.body.geometry, this.material(this.mask, i / n));
      s.bind(this.body.skeleton, this.body.bindMatrix); s.frustumCulled = false; s.receiveShadow = true; s.renderOrder = i; s.raycast = () => {};
      this.body.parent.add(s); this.shells.push(s);
    }
  }

  setCoat(id) {
    const c = COATS[id] || COATS.rudy; this.coat = id;
    for (const [k, v] of [['cBase', c.base], ['cDark', c.dark], ['cLight', c.light]]) this.u[k].value.set(v);
    this.eyeU?.iris.value.set(c.iris); this.lidMat?.color.set(c.base).lerp(new THREE.Color(c.light), 0.86); this.browMat?.color.set(c.dark);
  }

  buildFace(gltf) {
    const head = this.bones.head, hb = this.bind.head;
    const std = (c, r = 0.5) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    gltf.scene.traverse((o) => {
      if (o.name === 'nose') { o.material = new THREE.MeshPhysicalMaterial({ color: '#ec7280', roughness: 0.28, clearcoat: 0.6 }); this.nose = o; }
      if (o.name === 'mouth') { o.material = std('#5a2a2e', 0.6); this.mouth = o; }
      if (o.name === 'whiskers') { o.material = new THREE.MeshBasicMaterial({ color: '#ffffff' }); this.whiskers = o; }
    });
    this.eyeU = { iris: { value: new THREE.Color('#4fae6b') }, look: { value: new THREE.Vector2() }, pupil: { value: 1 }, glow: { value: 1 }, night: { value: 1 } };
    const eyeMat = new THREE.ShaderMaterial({
      uniforms: this.eyeU, transparent: false,
      vertexShader: 'varying vec3 p; varying vec3 n; void main(){ p=position; n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 iris; uniform vec2 look; uniform float pupil, glow, night; varying vec3 p; varying vec3 n;
        float disc(vec2 q, vec2 c, vec2 r, float s){ return smoothstep(1.+s, 1.-s, length((q-c)/r)); }
        void main(){
          vec2 q = p.xy; vec2 c = look*vec2(.20,.15); float d = length(q-c);
          vec3 col = mix(vec3(1.), vec3(.84,.88,.95), smoothstep(-.1,1.,q.y)*.7);
          float ir = smoothstep(.92,.88,d);
          vec3 ic = mix(iris*1.45+.10, iris*.42, smoothstep(-.65,.70,(q-c).y));
          float ang = atan(q.y-c.y,q.x-c.x); ic *= .93+.10*sin(ang*26.)*smoothstep(.2,.7,d);
          ic = mix(ic, iris*.16, smoothstep(.70,.92,d));
          float pu = smoothstep(.03,-.03,length((q-c)/vec2(.86,1.))-.60*pupil); ic = mix(ic, vec3(.035,.025,.05), pu);
          ic += iris*.55*disc(q,c+vec2(0.,-.50),vec2(.55,.24),.7)*(1.-pu*.55);
          col = mix(col, ic, ir);
          col += vec3(1.)*disc(q, c*.45+vec2(-.27,.34), vec2(.215,.25), .10)*glow;
          col += vec3(.95)*disc(q, c*.45+vec2(.29,-.28), vec2(.10,.11), .16)*.85*glow;
          col += vec3(.8)*disc(q, c*.45+vec2(.17,.45), vec2(.055,.06), .2)*.8*glow;
          col = mix(vec3(.10,.05,.06), col, smoothstep(1.,.90,length(q)));
          col = min(col, vec3(1.)) * night;
          gl_FragColor = vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.lidMat = std('#fff3e0', 0.95); this.browMat = std('#c4611f', 0.9);
    const lash = new THREE.MeshBasicMaterial({ color: '#3a1f22' });
    this.eyes = [];
    for (const s of [1, -1]) {
      const g = new THREE.Group(); g.position.set(s * 0.243 - hb.x, 1.392 - hb.y, 0.436 - hb.z); g.rotation.set(-0.04, s * 0.27, s * -0.05); g.scale.set(0.152, 0.184, 0.095);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 24), eyeMat); g.add(eye);
      const mk = (top) => {
        const piv = new THREE.Group();
        const lidG = new THREE.SphereGeometry(1.09, 28, 14, 0, TAU, 0, Math.PI / 2); if (!top) lidG.rotateX(Math.PI);
        piv.add(new THREE.Mesh(lidG, this.lidMat));
        const ln = new THREE.Mesh(new THREE.TorusGeometry(1.085, 0.045, 6, 28, Math.PI), lash); ln.rotation.x = Math.PI / 2; piv.add(ln); g.add(piv); return piv;
      };
      const up = mk(true), low = mk(false);
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.085, 4, 10), this.browMat); brow.position.set(s * 0.235 - hb.x, 1.655 - hb.y, 0.478 - hb.z); brow.rotation.z = Math.PI / 2; brow.scale.z = 0.7;
      head.add(g, brow); this.eyes.push({ g, up, low, brow, s });
    }
    this.mouthU = { open: { value: 0 } };
    this.mouthOpen = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({
      uniforms: this.mouthU, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 p; void main(){ vec2 q=p.xy; if(q.y>.42-.22*cos(q.x*3.1)*0.) discard;
        vec3 c=mix(vec3(.20,.03,.05),vec3(.42,.07,.10),smoothstep(.4,-1.,q.y));
        c=mix(c,vec3(1.,.45,.48),smoothstep(1.05,.95,length((q-vec2(0.,-.78))/vec2(.62,.52))));
        float f=min(length((q-vec2(.42,.40))*vec2(1.,.62)),length((q-vec2(-.42,.40))*vec2(1.,.62))); c=mix(c,vec3(1.),smoothstep(.16,.13,f));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` }));
    this.mouthPos = new THREE.Vector3(-hb.x, 1.165 - hb.y, 0.505 - hb.z); this.mouthOpen.position.copy(this.mouthPos); head.add(this.mouthOpen);
  }

  // Akcesoria są modelowane na postaci w pozie spoczynkowej, więc wystarczy odjąć pozycję kości.
  wear(slot, obj, bone = 'head') {
    if (this.items[slot]) { this.items[slot].removeFromParent(); delete this.items[slot]; }
    if (!obj) return;
    const g = new THREE.Group(); g.add(obj); g.position.copy(this.bind[bone]).negate(); this.bones[bone].add(g); this.items[slot] = g;
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  }

  play(name, dur = 1.4, opt = {}) { this.act = { name, t: 0, dur, ...opt }; return new Promise((r) => (this.act.done = r)); }
  stop() { this.act?.done?.(); this.act = null; }
  hop(v = 3.2) { this.sqV -= v; }

  update(dt) {
    dt = Math.min(dt, 0.05); const t = (this.time += dt), P = this.pose, B = this.bones;
    for (const n in P) P[n].x = P[n].y = P[n].z = 0;
    this.off.set(0, 0, 0); let lid = 0.04, low = 0, mouth = 0, brow = 0, pupil = 1, wag = 0.35, wagSp = 2.2, yaw = this.yaw, pitch = 0, roll = 0, rate = 11, blush = 0.35, hide = 0;
    const arm = (n, z, x = 0, el = 0, ex = 0) => { const s = n === 'L' ? 1 : -1; P['armU' + n].z += s * z; P['armU' + n].x += x; P['armL' + n].z += s * el; P['armL' + n].x += ex; };
    // baza: oddech i lekkie kołysanie
    const br = Math.sin(t * 1.9), sway = Math.sin(t * 0.8);
    P.spine.x += br * 0.012; P.chest.x += -br * 0.018; P.head.x += br * 0.014; P.head.z += sway * 0.025; P.hips.z += sway * 0.018; P.spine.z -= sway * 0.022;
    arm('L', -0.34 + br * 0.03, 0.05, -0.05); arm('R', -0.34 + br * 0.03, 0.05, -0.05);
    if (this.mood < 0.35) { P.head.x += 0.16; P.chest.x += 0.06; brow = -0.9; lid = 0.26; wag = 0.1; P.earL.z -= 0.35; P.earR.z += 0.35; blush = 0.1; }
    else if (this.mood > 0.8) { low = 0.10; blush = 0.6; }

    if (this.mode === 'sleep' || this.mode === 'bed') {   // leży w łóżku, oparty o poduszkę
      const zz = this.mode === 'sleep'; lid = zz ? 1 : 0.12; rate = 5; wag = 0.05; const s = Math.sin(t * 1.35);
      pitch = -0.85; P.head.x += (zz ? 0.38 : 0.46) + s * 0.02; P.chest.x += s * 0.03; P.head.y += zz ? 0.25 : 0; arm('L', 0.05, -0.55, 0.3); arm('R', 0.05, -0.55, 0.3);
      P.legL.z = 0.14; P.legR.z = -0.14; mouth = zz ? 0.10 + 0.08 * Math.max(0, s) : 0; brow = 0.2;
    } else if (this.mode === 'run') {
      const w = t * (this.runSpeed || 11), s = Math.sin(w), c = Math.cos(w); rate = 40; P.legL.x += -s * 1.05; P.legR.x += s * 1.05; P.footL.x += Math.max(0, c) * 0.5; P.footR.x += Math.max(0, -c) * 0.5;
      arm('L', -0.25, s * 1.0, 0.1, -0.7); arm('R', -0.25, -s * 1.0, 0.1, -0.7); this.off.y = Math.abs(c) * 0.10; P.chest.x += 0.18; P.head.x -= 0.10; P.chest.y += s * 0.12; wag = 0.5; wagSp = 9; mouth = 0.35; low = 0.15;
      if (this.air > 0) { this.off.y = 0; P.legL.x = -0.7; P.legR.x = 0.6; arm('L', 1.5); arm('R', 1.5); mouth = 0.9; }
    } else if (this.mode === 'sit') {
      P.legL.x = -1.35; P.legR.x = -1.35; P.legL.y = 0.28; P.legR.y = -0.28; this.off.y = -0.24; P.spine.x += 0.05;
    } else if (this.mode === 'bath') { this.off.y = -0.02; arm('L', 0.35, -0.35, 0.45); arm('R', 0.35, -0.35, 0.45); low = 0.25; mouth = 0.18; blush = 0.7; }

    if (this.petting > 0) { // głaskanie: mruży oczy i wtula się w dłoń
      const k = Math.min(1, this.petting); lid = lerp(lid, 0.5, k); low = lerp(low, 0.62, k); blush = 1; P.head.z += -this.petX * 0.22 * k; P.head.x += -0.08 * k; P.earL.z -= 0.2 * k; P.earR.z += 0.2 * k; P.hips.z += Math.sin(t * 5) * 0.03 * k; wag = 0.6; wagSp = 4; this.petting = Math.max(0, this.petting - dt * 1.6); mouth = Math.max(mouth, 0.12 * k);
    }

    const a = this.act;
    if (a) {
      a.t += dt; const k = clamp(a.t / a.dur, 0, 1), e = bump(k), w = a.t;
      switch (a.name) {
        case 'wave': arm('R', 1.45 * e, -0.25 * e, (0.55 + Math.sin(w * 13) * 0.45) * e); P.head.z += 0.13 * e; P.chest.z += 0.06 * e; mouth = 0.75 * e; low = 0.3 * e; break;
        case 'jump': { const n = a.n || 2, ph = (k * n) % 1, j = Math.sin(ph * Math.PI); this.off.y = j * 0.42 * (a.h || 1); rate = 24; arm('L', 1.5 * e); arm('R', 1.5 * e); P.legL.x -= j * 0.4; P.legR.x += j * 0.3; mouth = 0.95 * e; low = 0.35 * e; wag = 0.8; if (ph < (a.ph || 0)) this.sqV -= 2.6; a.ph = ph; break; }
        case 'spin': { const j = Math.sin(k * Math.PI); this.off.y = j * 0.40; yaw += ease(k) * TAU; rate = 26; arm('L', 1.5 * e); arm('R', 1.5 * e); mouth = 0.8 * e; break; }
        case 'dance': { const b = w * 7.4, s = Math.sin(b), s2 = Math.sin(b / 2); rate = 18; P.hips.z += s2 * 0.16 * e; P.spine.z -= s2 * 0.20 * e; P.head.z += s2 * 0.18 * e; this.off.y = Math.abs(s) * 0.07 * e; this.off.x = s2 * 0.08 * e; const up = Math.floor(w / 1.7) % 2; arm('L', (up ? 1.45 : 0.8 + s * 0.4) * e, 0, (0.5 + s * 0.4) * e); arm('R', (up ? 1.45 : 0.8 - s * 0.4) * e, 0, (0.5 - s * 0.4) * e); yaw += Math.sin(b / 4) * 0.35 * e; mouth = (0.45 + 0.3 * s) * e; low = 0.3 * e; wag = 0.9; wagSp = 7; break; }
        case 'eat': { const r = bump(k, 0.16, 0.9), c = Math.sin(w * 13); arm('R', 0.55 * r, -1.55 * r, -0.55 * r, -0.95 * r); arm('L', 0.35 * r, -1.35 * r, -0.55 * r, -0.95 * r); mouth = k < 0.3 ? 1 * r : (0.22 + 0.22 * c) * r; P.head.x += (0.05 + c * 0.03) * r; low = 0.35 * r; blush = 0.9; wag = 0.7; break; }
        case 'no': P.head.y += Math.sin(w * 11) * 0.38 * e; brow = -0.5 * e; arm('L', 0.3 * e, -0.5 * e, 0.4 * e); lid = Math.max(lid, 0.12); break;
        case 'yes': P.head.x += Math.sin(w * 10) * 0.20 * e; low = 0.3 * e; mouth = 0.4 * e; break;
        case 'think': arm('R', 0.35 * e, -1.5 * e, -0.5 * e, -1.05 * e); P.head.z += 0.16 * e; this.look.set(-0.5 * e, 0.7 * e); brow = 0.6 * e; break;
        case 'tickle': { const s = Math.sin(w * 22); rate = 26; P.hips.z += s * 0.07 * e; P.chest.z -= s * 0.09 * e; P.head.x -= 0.16 * e; arm('L', 0.35 * e, -0.9 * e, 0.5 * e, -0.5); arm('R', 0.35 * e, -0.9 * e, 0.5 * e, -0.5); lid = 1 * e; low = 0.2; mouth = 0.95 * e; blush = 1; this.off.y = Math.abs(s) * 0.02; break; }
        case 'shake': { const s = Math.sin(w * 34); rate = 40; P.hips.y += s * 0.25 * e; P.chest.y += s * 0.3 * e; P.head.y += Math.sin(w * 34 - 1) * 0.42 * e; lid = 1; arm('L', 0.4 * e); arm('R', 0.4 * e); break; }
        case 'yawn': mouth = 1.15 * e; lid = 0.85 * e; P.head.x -= 0.26 * e; arm('L', 1.5 * e, 0, 0.3 * e); arm('R', 1.3 * e, 0, 0.9 * e); P.chest.x -= 0.10 * e; break;
        case 'clap': { const s = Math.abs(Math.sin(w * 10)); rate = 28; arm('L', 0.1 * e, -1.25 * e, (-0.45 - s * 0.45) * e); arm('R', 0.1 * e, -1.25 * e, (-0.45 - s * 0.45) * e); mouth = 0.8 * e; low = 0.35 * e; this.off.y = s * 0.04 * e; break; }
        case 'love': arm('L', 0.35 * e, -1.2 * e, -0.75 * e); arm('R', 0.35 * e, -1.2 * e, -0.75 * e); lid = 0.5 * e; low = 0.62 * e; blush = 1; P.head.z += Math.sin(w * 3) * 0.14 * e; break;
        case 'surprise': this.off.y = Math.sin(Math.min(1, k * 3) * Math.PI) * 0.18; mouth = 0.7 * e; brow = 1 * e; pupil = 0.6; arm('L', 1.0 * e, 0, 0.6 * e); arm('R', 1.0 * e, 0, 0.6 * e); lid = 0; break;
        case 'kick': { const s = Math.sin(clamp(k * 1.6, 0, 1) * Math.PI); rate = 26; P.legR.x = -1.35 * s; P.chest.x -= 0.14 * s; arm('L', 0.9 * s); arm('R', 0.9 * s); mouth = 0.6 * e; break; }
        case 'sneeze': { const s = k < 0.55 ? k / 0.55 : 0; P.head.x += (k < 0.55 ? -0.35 * s : 0.38 * (1 - (k - 0.55) / 0.45)); lid = 1; mouth = k > 0.5 && k < 0.7 ? 1 : 0.3 * s; if (k > 0.55 && !a.f) { a.f = 1; this.sqV -= 3; } rate = 24; break; }
      }
      if (a.t >= a.dur) { this.act = null; a.done?.(); }
    }

    // spojrzenie
    if (t > this.nextLook) { this.nextLook = t + 1.4 + Math.random() * 3; this.lookBias.set(Math.random() < 0.55 ? 0 : (Math.random() - 0.5) * 1.2, Math.random() < 0.6 ? 0 : (Math.random() - 0.5) * 0.7); }
    const tx = clamp(this.look.x + this.lookBias.x * (this.mode === 'sleep' ? 0 : 1), -1, 1), ty = clamp(this.look.y + this.lookBias.y, -1, 1);
    this.lookCur.x += (tx - this.lookCur.x) * (1 - Math.exp(-dt * 9)); this.lookCur.y += (ty - this.lookCur.y) * (1 - Math.exp(-dt * 9));
    if (this.mode !== 'sleep') { P.head.y += this.lookCur.x * 0.34; P.head.x -= this.lookCur.y * 0.20; P.chest.y += this.lookCur.x * 0.10; }
    this.eyeU.look.value.copy(this.lookCur);

    // ogon i uszy
    const segs = B.tail5 ? 5 : 4;
    for (let i = 1; i <= segs; i++) { P['tail' + i].z += Math.sin(t * wagSp - i * 0.65) * wag * (0.10 + i * 0.05); P['tail' + i].x += Math.sin(t * 1.1 - i * 0.5) * 0.04; }
    for (const n of ['L', 'R']) { if (Math.random() < dt * 0.25) this.earF[n] = 1; this.earF[n] = Math.max(0, this.earF[n] - dt * 4); const s = n === 'L' ? 1 : -1; P['ear' + n].z += -s * Math.sin(this.earF[n] * Math.PI * 2) * 0.16; P['ear' + n].x += Math.sin(this.earF[n] * Math.PI) * 0.12; }

    // wygładzanie pozy
    const f = 1 - Math.exp(-dt * rate);
    for (const n in P) { const c = this.cur[n], p = P[n]; c.x += (p.x - c.x) * f; c.y += (p.y - c.y) * f; c.z += (p.z - c.z) * f; B[n].rotation.set(c.x, c.y, c.z); }
    const oldY = this.offCur.y; this.offCur.lerp(this.off, 1 - Math.exp(-dt * Math.max(rate, 14)));
    this.yawCur += (yaw - this.yawCur) * (1 - Math.exp(-dt * 12)); if (Math.abs(yaw - this.yawCur) > 5) this.yawCur += Math.sign(yaw - this.yawCur) * TAU * Math.round(Math.abs(yaw - this.yawCur) / TAU);
    this.pitchCur += (pitch - this.pitchCur) * (1 - Math.exp(-dt * 5));
    this.sqV += ((1 - this.sq) * 190 - this.sqV * 13) * dt; this.sq = clamp(this.sq + this.sqV * dt, 0.7, 1.3);
    this.inner.position.copy(this.offCur); this.inner.rotation.set(this.pitchCur, this.yawCur, roll); const q = 1 / Math.sqrt(this.sq); this.inner.scale.set(q, this.sq, q);
    B.chest.scale.setScalar(1 + br * 0.010);
    // futro reaguje na ruch
    const vy = clamp((this.offCur.y - oldY) / Math.max(dt, 1e-3), -4, 4); const sw = this.u.uSway.value; sw.x += ((Math.sin(t * 1.3) * 0.10 - (this.swayX || 0)) - sw.x) * 0.2; sw.y += (-vy * 0.35 - sw.y) * 0.25;

    // mimika
    if (t > this.nextBlink) { this.blink = 1; this.nextBlink = t + (Math.random() < 0.2 ? 0.28 : 2 + Math.random() * 3.6); }
    this.blink = Math.max(0, this.blink - dt * 6.5); const bl = Math.sin(this.blink * Math.PI);
    const g = 1 - Math.exp(-dt * 15); this.lidCur += (lid - this.lidCur) * g; this.lidLowCur += (low - this.lidLowCur) * g; this.mouthCur += (Math.max(mouth, this.mouthT) - this.mouthCur) * (1 - Math.exp(-dt * 20)); this.browCur += (brow - this.browCur) * g; this.pupilCur += (pupil * (this.pupil || 1) - this.pupilCur) * g;
    this.u.uBlush.value += (blush - this.u.uBlush.value) * g; this.eyeU.pupil.value = this.pupilCur;
    const L = clamp(Math.max(this.lidCur, bl), 0, 1);
    for (const e of this.eyes) {
      const lo = Math.min(this.lidLowCur, 1.02 - L * 0.9);
      e.up.rotation.x = lerp(-1.02, 0.42, L); e.low.rotation.x = lerp(1.32, 0.0, clamp(lo + (L > 0.9 ? 0.45 * (L - 0.9) * 10 : 0), 0, 1));
      e.up.rotation.z = e.s * (this.browCur < 0 ? this.browCur * 0.22 : 0);
      e.brow.rotation.z = Math.PI / 2 + e.s * (0.16 + (this.browCur < 0 ? this.browCur * 0.62 : 0)); e.brow.position.y = 1.665 - this.bind.head.y + Math.max(0, this.browCur) * 0.05 - bl * 0.01;
    }
    const mo = clamp(this.mouthCur, 0, 1.2); this.mouthOpen.visible = mo > 0.04; this.mouthOpen.scale.set(0.060 + mo * 0.030, 0.02 + mo * 0.105, 0.062); this.mouthOpen.position.y = this.mouthPos.y - mo * 0.022; this.mouthOpen.position.z = this.mouthPos.z + 0.012;
    this.whiskers.rotation.z = Math.sin(t * 2.1) * 0.02; this.whiskers.rotation.x = mo * 0.06;
  }
}
