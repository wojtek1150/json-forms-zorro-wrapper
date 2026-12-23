// Start gry, dom zwierzaka i opieka.
import * as THREE from 'three';
import { World, ROOMS } from './world.js'; import { Game, NEEDS, today } from './state.js'; import { FOOD, WALLS } from './data.js';
import { $, $$, h, ik, esc, wait, loadIcons, toast, modal, anyOpen, onLayers, confetti, flyCoins } from './ui.js';
import { initAudio, setAudio, play, purr, setMusic } from './audio.js'; import { map, nodeReward } from './lekcja.js'; import { shop, wardrobe, awards, gift, parentGate, welcome } from './panele.js';
import { gallery, thumbCanvas } from './kolorowanki.js'; import { gamesMenu } from './gry.js';

const world = new World($('#scena')); let store = null; try { store = window.localStorage; store.getItem('x'); } catch { store = null; }
const game = new Game(store), s = () => game.s; let ready = false, bub, last = performance.now();
const NEED_IC = { glod: ['i_miska', 'kuchnia'], energia: ['i_energia', 'sypialnia'], czystosc: ['i_kapiel', 'lazienka'], zabawa: ['i_serce', 'ogrod'] };
const RL = [['salon', 'i_dom'], ['kuchnia', 'i_miska'], ['lazienka', 'i_kapiel'], ['sypialnia', 'i_ksiezyc'], ['ogrod', 'i_ogrod']];
const isNight = () => { const g = new Date().getHours(); return g >= 20 || g < 6; };

export const app = {
  game, world, cloud: false, say, go, refresh, inset: (px) => world.setInset(px), nodeReward: (n) => nodeReward(app, n),
  async changeKind() { await world.setKind(s().pet.kind); world.pet.setCoat(s().pet.coat); world.dress(s().on); poseFor(world.room); if (world.look) world.light(world.look); world.pet.play('jump', 1.2); play.happy(); },
  wake() { if (s().sleeping) sleep(false); if (world.room === 'sypialnia' || world.room === 'lazienka') go('salon'); },
};
window.app = app;

function say(t, ms = 3200) { const d = $('#dymek'); d.textContent = t; d.hidden = false; d.style.animation = 'none'; void d.offsetWidth; d.style.animation = ''; clearTimeout(bub); bub = setTimeout(() => (d.hidden = true), ms); }
function refresh() {
  const g = s(); $('#lv').textContent = g.lv; $('#imie').textContent = g.pet.name; $('#xp').style.width = `${(g.xp / game.xpNeed()) * 100}%`; $('#ile').textContent = g.coins; needs(); side(); tray();
}
function needs() { const n = s().needs, box = $('#potrzeby'); if (!box.children.length) { box.innerHTML = Object.keys(NEEDS).map((k) => `<button class="need" data-n="${k}">${`<span>${ik(NEED_IC[k][0], 31)}</span>`}</button>`).join(''); $$('.need', box).forEach((b) => (b.onclick = () => { play.tap(); go(NEED_IC[b.dataset.n][1]); })); } $$('.need', box).forEach((b) => { const v = n[b.dataset.n]; b.style.setProperty('--p', v); b.style.setProperty('--c', v < 30 ? 'var(--berry)' : v < 60 ? 'var(--honey)' : 'var(--leaf)'); b.classList.toggle('low', v < 30); b.setAttribute('aria-label', `${NEEDS[b.dataset.n]}: ${Math.round(v)} na 100`); }); world.pet.mood = game.mood; world.pet.u.uDirt.value = Math.max(0, (62 - n.czystosc) / 62); }
function side() { const g = s(), q = g.quests.filter((x) => x.done).length; $('#bok').innerHTML = `${g.gift === 'czeka' ? `<button class="side new" data-a="gift" aria-label="Prezent na dziś">${ik('i_prezent', 42)}</button>` : ''}<button class="side" data-a="mis" aria-label="Misje, zrobione ${q} z 3">${ik('i_misje', 40)}</button><button class="side" data-a="odz" aria-label="Odznaki">${ik('i_puchar', 40)}</button>`; const A = { gift: () => gift(app), mis: () => awards(app, 0), odz: () => awards(app, 1) }; $$('[data-a]', $('#bok')).forEach((b) => (b.onclick = () => { play.tap(); A[b.dataset.a](); })); }

function poseFor(id) { const P = world.pet, sl = s().sleeping; P.mode = id === 'sypialnia' ? (sl ? 'sleep' : 'bed') : id === 'lazienka' ? 'bath' : 'idle'; P.root.position.set(0, id === 'sypialnia' ? 0.72 : id === 'lazienka' ? 0.20 : 0.04, id === 'sypialnia' ? 0.30 : 0); }
async function go(id) {
  if (!ready && world.room) return; if (s().sleeping && id !== 'sypialnia') sleep(false, true); const cv = $('#scena'), same = world.room === id;
  if (world.room && !same) { play.whoosh(); cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); await wait(150); }
  world.pet.stop(); rinse(true); await world.go(id, id === 'sypialnia' ? s().sleeping : id === 'ogrod' && isNight()); poseFor(id); cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: 'forwards' }); $$('#pokoje button').forEach((b) => b.setAttribute('aria-current', b.dataset.r === id)); tray();
  if (!same) { const n = s().needs; if (id === 'ogrod') world.pet.play('jump', 1.3); if (id === 'kuchnia') say(n.glod > 90 ? 'Mam pełny brzuszek!' : 'Mniam, co dziś jemy?'); if (id === 'lazienka') say(n.czystosc > 88 ? 'Lśnię czystością!' : 'Pocieraj mnie palcem jak gąbką!'); if (id === 'sypialnia' && !s().sleeping) say(n.energia > 85 ? 'Jeszcze nie chce mi się spać' : 'Zgaś lampkę, pora na sen'); }
}
function tray() {
  const t = $('#taca'), r = world.room, g = s(), lv = g.lv; let o = '';
  if (r === 'kuchnia') { const l = FOOD.filter((f) => g.food[f.id] > 0); o = l.map((f) => `<button class="tac" data-f="${f.id}" aria-label="${f.name}, sztuk ${g.food[f.id]}">${ik(f.id, 54)}<small>${g.food[f.id]}</small></button>`).join('') + `<button class="tac wide" data-t="sklep">${ik('i_sklep', 44)}Kup</button>`; }
  if (r === 'lazienka') o = `<button class="tac wide ${bath.soap >= 1 ? 'on' : 'no'}" data-t="prysznic">${ik('i_kapiel', 50)}Prysznic</button>`;
  if (r === 'sypialnia') o = `<button class="tac wide ${g.sleeping ? '' : 'on'}" data-t="lampka">${ik(g.sleeping ? 'i_energia' : 'i_ksiezyc', 48)}${g.sleeping ? 'Zapal lampkę' : 'Zgaś lampkę'}</button>`;
  if (r === 'ogrod') o = `<button class="tac wide" data-t="pilka">${ik('t_pilka', 48)}Kopnij</button><button class="tac wide" data-t="skok">${ik('i_rakieta', 48)}Hop!</button>`;
  if (r === 'salon') o = [['wave', 'Cześć', 'i_gwiazda', 1], ['dance', 'Taniec', 'i_gry', 1], ['spin', 'Obrót', 't_wloczka', 2], ['clap', 'Brawo', 'i_puchar', 3]].filter((x) => lv >= x[3]).map((x) => `<button class="tac wide" data-p="${x[0]}">${ik(x[2], 40)}${x[1]}</button>`).join('');
  t.innerHTML = o; const A = { sklep: () => shop(app, 0), prysznic: shower, lampka: () => sleep(!s().sleeping), pilka: () => kick(0), skok: () => { world.pet.play('jump', 1.4, { n: 2, h: 1.3 }); play.jump(); fun(2); } };
  $$('[data-t]', t).forEach((b) => (b.onclick = () => { play.tap(); A[b.dataset.t](); })); $$('[data-p]', t).forEach((b) => (b.onclick = () => { const p = b.dataset.p; world.pet.play(p, { dance: 5, wave: 2, spin: 0.95, clap: 2 }[p]); p === 'dance' ? (world.burst('note', world.headPos(), 7, { s: 0.24, d: 2, g: -0.2, up: 0.8 }), play.giggle()) : play.happy(); fun(2); })); $$('[data-f]', t).forEach(dragFood);
}
let funT = 0; const fun = (v) => { const n = performance.now(); game.need('zabawa', n - funT < 2500 ? v * 0.25 : v); funT = n; };

// ---------- jedzenie: dotknij albo przeciągnij do pyszczka ----------
let eating = false;
function dragFood(b) { b.onpointerdown = (e) => { const x0 = e.clientX, y0 = e.clientY; let g = null; const mv = (m) => { if (!g && y0 - m.clientY > 14) { g = h(`<div class="drag">${ik(b.dataset.f, 86)}</div>`); document.body.append(g); try { b.setPointerCapture(e.pointerId); } catch { /* wskaźnik już puszczony */ } } if (g) { g.style.left = `${m.clientX}px`; g.style.top = `${m.clientY}px`; const [hx, hy] = world.project(world.headPos()); world.pet.mouthT = Math.hypot(m.clientX - hx, m.clientY - hy) < 130 ? 0.9 : 0.2; lookAt_(m.clientX, m.clientY); } }, up = (m) => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', cn); world.pet.mouthT = 0; if (g) { g.remove(); const [hx, hy] = world.project(world.headPos()); if (Math.hypot(m.clientX - hx, m.clientY - hy) < 170) feed(b.dataset.f); } else if (Math.hypot(m.clientX - x0, m.clientY - y0) < 10) feed(b.dataset.f); }, cn = () => { g?.remove(); world.pet.mouthT = 0; b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); }; b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', cn, { once: true }); }; b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') feed(b.dataset.f); }; }
async function feed(id) {
  if (eating) return; if (s().needs.glod >= 98) { world.pet.play('no', 1.1); return say('Brzuszek pełny po same uszy!'); }
  if (!game.eat(id)) return; eating = true; const P = world.pet, o = world.prop(id); o.scale.setScalar(1.55); o.position.set(0, -0.14, 0.84); P.bones.head.add(o); const a = P.play('eat', 2.7); game.save(); refresh();
  for (let i = 0; i < 3; i++) { await wait(620); play.crunch(); world.burst('crumb', P.bones.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.08, 0.62)), 5, { s: 0.055, v: 0.6, up: 0.7, g: -4, d: 0.6 }); o.scale.multiplyScalar(0.74); o.position.y += 0.035; o.position.z -= 0.03; }
  await a; o.removeFromParent(); eating = false; world.burst('heart', world.headPos(), 6, { s: 0.2, g: 0.2, up: 0.9 }); play.happy(); say(FOOD.find((f) => f.id === id).fun > 9 ? 'Pychota! Jeszcze!' : 'Mniam, dziękuję!'); P.play('love', 1.6);
}
// ---------- kąpiel ----------
const bath = { soap: 0, busy: false };
function scrub(p) { if (p.y < 0.95) return; const B = world.suds, b = B.find((x) => !x.visible) || B[Math.floor(Math.random() * B.length)]; b.visible = true; b.position.copy(p).add(new THREE.Vector3((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.1, -0.08)); b.userData = { s: 0.08 + Math.random() * 0.09, k: 0, t: 1 }; const was = bath.soap; bath.soap = Math.min(1, bath.soap + 0.045); world.foamK = bath.soap; play.bubble(); if (Math.random() < 0.6) world.burst('bub', p, 2, { s: 0.16, g: 0.5, up: 0.6, v: 0.5, d: 1.8 }); if (was < 1 && bath.soap >= 1) { say('Ile piany! Teraz prysznic!'); play.good(); tray(); } }
function rinse(now) { for (const b of world.suds || []) { b.userData.t = 0; if (now) { b.visible = false; b.userData.k = 0; } } if (now) { bath.soap = 0; world.foamK = 0; if (world.pet) world.pet.u.uWet.value = 0; } }
async function shower() {
  if (bath.busy) return; if (bath.soap < 1) return say('Najpierw piana! Pocieraj mnie palcem.'); bath.busy = true; const P = world.pet; P.play('love', 2.6); const drops = setInterval(() => { world.burst('bub', new THREE.Vector3((Math.random() - 0.5) * 0.8, 3.7, 0.3), 5, { s: 0.10, g: -9, up: -1, v: 0.5, d: 0.75 }); play.splash(); }, 110);
  for (let i = 0; i <= 20; i++) { P.u.uWet.value = i / 20; world.foamK = 1 - i / 20; if (i === 5) rinse(); await wait(110); } clearInterval(drops); if (world.room !== 'lazienka') { bath.busy = false; return; } P.play('shake', 1.3); play.whoosh(); world.burst('bub', world.headPos(), 26, { s: 0.09, v: 3, g: -4, d: 0.8 }); for (let i = 0; i <= 12; i++) { P.u.uWet.value = 1 - i / 12; await wait(90); }
  bath.soap = 0; bath.busy = false; game.need('czystosc', 100); game.need('zabawa', 8); game.stat('kapiele'); game.addXp(5); game.save(); refresh(); world.burst('star', world.headPos(), 14, { s: 0.24 }); play.level(); say('Pachnę jak kwiatek!'); P.play('jump', 1.2, { n: 1 });
}
// ---------- sen ----------
async function sleep(on, quiet) { const g = s(); if (g.sleeping === on) return; if (on && g.needs.energia > 92) { world.pet.play('no', 1); return say('Nie chce mi się spać. Pobawmy się!'); } g.sleeping = on; if (on) { play.yawn(); world.pet.play('yawn', 1.5); game.stat('sny'); setMusic('noc'); await wait(1300); if (!s().sleeping) return; world.pet.mode = 'sleep'; } else { setMusic('dom'); if (world.room === 'sypialnia') world.pet.mode = 'bed'; if (!quiet) { play.happy(); say(g.needs.energia > 80 ? 'Dzień dobry! Mam mnóstwo energii!' : 'Jeszcze minutkę…'); } } if (!quiet && world.room === 'sypialnia') world.go('sypialnia', on).then(() => poseFor('sypialnia')); game.save(); tray(); }
function kick(dx) { world.pet.play('kick', 0.8); setTimeout(() => { world.kickBall(dx); play.kick(); }, 170); game.stat('pilka'); fun(3); game.addXp(1); refresh(); }

// ---------- dotyk ----------
const lookAt_ = (x, y) => { const [hx, hy] = world.project(world.headPos()); world.pet.look.set(Math.max(-1, Math.min(1, (x - hx) / (innerWidth * 0.36))), Math.max(-1, Math.min(1, (hy - y) / (innerHeight * 0.3)))); };
let tp = null; const cv = $('#scena');
cv.addEventListener('pointerdown', (e) => { initAudio(); setAudio(s().opt); if (!ready || world.own) return; const hit = world.hit(e.clientX, e.clientY); tp = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, hit, d: 0, t: performance.now(), acc: 0 }; try { cv.setPointerCapture(e.pointerId); } catch { /* jw. */ } if (!s().sleeping) lookAt_(e.clientX, e.clientY); });
cv.addEventListener('pointermove', (e) => {
  if (!ready || world.own) return; world.parT.set((e.clientX / innerWidth - 0.5) * 1.4, (0.5 - e.clientY / innerHeight) * 1.2); if (!tp) { if (e.pointerType === 'mouse' && !s().sleeping) lookAt_(e.clientX, e.clientY); return; }
  const st = Math.hypot(e.clientX - tp.lx, e.clientY - tp.ly); tp.lx = e.clientX; tp.ly = e.clientY; tp.d += st; tp.acc += st; if (!tp.hit || s().sleeping) return; const q = world.hit(e.clientX, e.clientY); if (!q || q.name === 'pilka') return;
  if (world.room === 'lazienka') { if (tp.acc > 26 && !bath.busy) { tp.acc = 0; scrub(q.p); } return; }
  if (tp.d > 24) { world.pet.petting = 1.2; world.pet.petX = q.x; purr(1); if (tp.acc > 85) { tp.acc = 0; world.burst('heart', q.p, 2, { s: 0.17, g: 0.3, up: 0.9, v: 0.6 }); game.stat('glaski'); fun(1.5); navigator.vibrate?.(8); } }
});
const up = (e) => {
  if (!tp) return; const { hit, d, x } = tp, dx = e.clientX - x, quick = performance.now() - tp.t < 600; tp = null; purr(0); setTimeout(() => world.pet.look.set(0, 0), 900); if (!ready || world.own || e.type === 'pointercancel') return;
  if (d < 14) return hit ? tap(hit) : 0; if (!hit && quick && Math.abs(dx) > 55 && !anyOpen()) { const i = RL.findIndex((r) => r[0] === world.room), n = RL[i + (dx < 0 ? 1 : -1)]; if (n) go(n[0]); } refresh();
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
function tap(k) {
  const P = world.pet; if (s().sleeping) { play.purr?.(); return say('Zzz… ciii, śpię…'); } if (k.name === 'pilka') return kick((Math.random() - 0.5) * 2.6); if (world.room === 'lazienka') { scrub(k.p); return; } if (world.room === 'sypialnia') { play.meow(); say('Miau?'); return; }
  P.hop(2); if (k.name === 'nos') { P.play('sneeze', 1.4); play.sneeze(); setTimeout(() => say('A psik!'), 800); } else if (k.name === 'brzuch') { P.play('tickle', 1.6); play.giggle(); say('Hihi, to łaskocze!'); } else if (k.name.startsWith('lapa')) { P.play('wave', 1.6); play.happy(); say('Piątka!'); } else if (k.name.startsWith('stopa')) { P.play('jump', 1, { n: 1 }); play.jump(); } else { P.play(['yes', 'love', 'surprise'][Math.floor(Math.random() * 3)], 1.3); play.meow(); world.burst('heart', k.p, 3, { s: 0.18, g: 0.3 }); }
  game.stat('glaski'); fun(1.5); refresh();
}

// ---------- pętla ----------
let acc = 0, chat = 14, limitMin = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; if (world.pet) world.frame_(dt); if (ready) { acc += dt; if (acc > 1) { second(acc); acc = 0; } if (!$('#dymek').hidden) bubblePos(); } requestAnimationFrame(loop);
}
function bubblePos() { const p = world.pet.bones.head.getWorldPosition(new THREE.Vector3()); p.y += world.pet.mode === 'sleep' || world.pet.mode === 'bed' ? 0.95 : 1.2; const [x, y] = world.project(p), d = $('#dymek'), r = $('#hud').getBoundingClientRect(); d.style.left = `${x - r.left}px`; d.style.top = `${Math.max(150, y - 6)}px`; }
function second(dt) {
  const g = s(); if (document.hidden) return; game.tick(dt); if (!anyOpen() && !world.own) needs(); const d = today(); g.played[d] = (g.played[d] || 0) + dt; if (g.day !== d) { game.catchUp(); refresh(); }
  if (g.sleeping) { if (Math.random() < 0.8) world.burst('zz', world.headPos(), 1, { s: 0.3, g: 0.25, up: 0.5, v: 0.4, d: 2.4 }); if (g.needs.energia >= 99) sleep(false); }
  limitMin += dt; if (g.opt.limit && g.played[d] > g.opt.limit * 60 && !app.limitShown && !anyOpen() && !world.own) { app.limitShown = true; modal(`${ik('i_ksiezyc', 110)}<h2>Na dziś wystarczy</h2><p>${esc(g.pet.name)} idzie odpocząć. Wasz czas na dziś się skończył, widzimy się jutro!</p><button class="btn full" data-x>Dobranoc</button>`, { onClose: async () => { await go('sypialnia'); g.needs.energia = Math.min(80, g.needs.energia); sleep(true); } }); }
  chat -= dt; if (chat < 0 && !anyOpen() && !world.own && !g.sleeping && !eating && !bath.busy) { chat = 16 + Math.random() * 14; const n = g.needs, L = []; if (n.glod < 35) L.push('Burczy mi w brzuszku…', 'Marzy mi się coś pysznego'); if (n.energia < 28) L.push('Oczy same mi się zamykają'); if (n.czystosc < 35) L.push('Moje futerko prosi o kąpiel'); if (n.zabawa < 35) L.push('Pobawimy się?'); if (!L.length) L.push('Mam 4 łapki. Dwa koty mają 8!', 'Pogłaszcz mnie za uszkiem', 'Policzysz moje wąsy?', 'Nauczymy się czegoś nowego?', 'Lubię, gdy razem liczymy', 'Zagramy w coś?', 'Mrrr…'); say(L[Math.floor(Math.random() * L.length)]); play.meow(); world.pet.play(L.length < 7 ? 'think' : 'yes', 1.4); }
}

// ---------- zdarzenia gry ----------
let ups = null; game.addEventListener('level', (e) => { ups = { lv: e.data.lv, coins: (ups?.coins || 0) + e.data.coins }; setTimeout(levelUp, 1500); });
function levelUp() { if (!ups || !ready || anyOpen() || world.own || app.pause) return; const { lv, coins } = ups; ups = null; { play.level(); confetti(90); modal(`<h2>Poziom ${lv}!</h2>${ik('hat_crown', 120)}<div class="got"><span>${ik('t_moneta', 40)}${coins}</span></div><p>Zajrzyj do sklepu i minigier, bo mogły się odblokować nowe rzeczy.</p><button class="btn full honey" data-x>Hurra!</button>`, { onClose: () => { flyCoins(8); refresh(); } }); } }
game.addEventListener('badge', (e) => toast(e.data.icon, `Odznaka: ${e.data.name}`, `+${e.data.coins} monet`)); game.addEventListener('quest', (e) => { toast(e.data.icon, 'Misja wykonana!', `${e.data.text}. +${e.data.coins} monet`); });
for (const n of ['coins', 'xp']) game.addEventListener(n, () => { $('#ile').textContent = s().coins; $('#xp').style.width = `${(s().xp / game.xpNeed()) * 100}%`; $('#lv').textContent = s().lv; });
onLayers({ hold: () => app.pause || !!$('.task'), change: (n) => { $('#hud').classList.toggle('mini', n > 0); if (!n && ready) { refresh(); setTimeout(levelUp, 500); } } });
addEventListener('resize', () => world.resize()); addEventListener('pagehide', () => ready && game.save()); document.addEventListener('visibilitychange', () => { if (!ready) return; if (document.hidden) game.save(); else { game.catchUp(); last = performance.now(); refresh(); } }); setInterval(() => ready && game.save(), 12000);
addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- zapis w chmurze (gdy gra działa jako artefakt Claude) ----------
async function cloud() {
  if (!window.claude?.use) return; try { const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); const id = db && user && (await user.id()); if (!id) return; const doc = db.doc(`data/users/${id}/zapis`), snap = await doc.get(); if (snap.metadata?.fromCache && !snap.exists) return; app.cloud = true;
    if (snap.exists) { const d = snap.data(); if (d.t > (game.localT || 0) + 2000 && d.json) { const j = JSON.parse(d.json); if (j.start) { game.adopt(j); if (ready || $('#warstwy').childElementCount) { $('#warstwy').innerHTML = ''; await restart(); } } } }
    let sent = 0, tm = 0; const send = () => { clearTimeout(tm); tm = 0; if (!s().start) return; sent = Date.now(); doc.set({ t: s().t, json: JSON.stringify(s()) }).catch(() => {}); }; game.addEventListener('save', () => { if (document.hidden || Date.now() - sent > 45000) send(); else if (!tm) tm = setTimeout(send, 45000 - (Date.now() - sent)); });
  } catch { /* zostaje zapis lokalny */ }
}
async function restart() { ready = false; await world.setKind(s().pet.kind); world.pet.setCoat(s().pet.coat); world.dress(s().on); world.setWall(WALLS[s().wall][1]); world.room = world.room || null; begin(); }
async function begin() {
  ready = true; world.own = false; app.inset(0); const pic = s().framed && thumbCanvas(s().framed, s().paint[s().framed]); if (pic) pic.then((c) => world.setPicture(c)).catch(() => {}); setAudio(s().opt); $('#hud').hidden = false; $('#hud').classList.remove('mini'); await go(s().sleeping ? 'sypialnia' : 'salon'); refresh(); if (!s().tut.start) { s().tut.start = 1; await wait(900); say('Cześć! Pogłaszcz mnie po główce', 4500); setTimeout(() => !anyOpen() && say('Dotknij „Nauka” i zdobądź monety', 5000), 6500); } else { world.pet.play('wave', 2); say(`Cześć! ${s().gift === 'czeka' ? 'Mam dla Ciebie prezent!' : 'Dobrze, że jesteś!'}`); play.meow(); }
}

(async () => {
  requestAnimationFrame(loop);
  try {
    const had = game.load(), cl = cloud(); await loadIcons(); if (!had) await Promise.race([cl, wait(window.claude?.use ? 2500 : 0)]);
    const D = [['i_gry', 'Gry', () => gamesMenu(app)], ['i_kolory', 'Kolory', () => gallery(app)], ['i_nauka', 'Nauka', () => map(app), 1], ['i_sklep', 'Sklep', () => shop(app)], ['i_szafa', 'Szafa', () => wardrobe(app)]]; $('#dok').innerHTML = D.map((d) => `<button class="${d[3] ? 'main' : ''}">${ik(d[0], d[3] ? 52 : 38)}${d[1]}</button>`).join(''); $$('#dok button').forEach((b, i) => (b.onclick = () => { initAudio(); play.tap(); if (s().sleeping) { app.wake(); say('Już wstaję!'); } D[i][2](); }));
    $('#pokoje').innerHTML = RL.map(([r, i]) => `<button data-r="${r}" aria-label="${ROOMS[r].name}">${ik(i, 36)}</button>`).join(''); $$('#pokoje button').forEach((b) => (b.onclick = () => { initAudio(); go(b.dataset.r); })); $('#monety').onclick = () => { play.tap(); shop(app, 0); }; $('#poziom').onclick = () => { play.tap(); awards(app, 1); }; $('#opcje').onclick = () => { play.tap(); parentGate(app); };
    world.wall = WALLS[s().wall][1]; world.q = s().opt.fur; await world.load(s().pet.kind, (p) => ($('#ladowanie').style.width = `${p * 100}%`)); world.quality(s().opt.fur); world.pet.setCoat(s().pet.coat); world.dress(s().on); await world.go('salon'); await wait(250); $('#start').classList.add('off'); setTimeout(() => $('#start').remove(), 700); document.addEventListener('pointerdown', initAudio, { once: true });
    if (!s().start) await welcome(app); await begin();
    for (const r of ['kuchnia', 'lazienka', 'sypialnia', 'ogrod']) await world.room3d(r, false); world.room3d('sypialnia', true);
  } catch (e) { console.error(e); $('#stan').textContent = 'Nie udało się wczytać gry. Sprawdź internet i odśwież stronę.'; }
})();
if ('serviceWorker' in navigator && !window.claude && /^https:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
