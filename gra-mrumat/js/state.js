// Stan gry: potrzeby, poziomy, monety, misje, zapis.
import { UPGRADES, BADGES, QUESTS, FOOD, WEAR, upPrice } from './data.js';
import { record } from './math.js';

const KEY = 'mrumat-v1', clamp = (x, a = 0, b = 100) => Math.min(b, Math.max(a, x));
export const NEEDS = { glod: 'Brzuszek', energia: 'Energia', czystosc: 'Czystość', zabawa: 'Radość' };
const DECAY = { glod: 13, energia: 8, czystosc: 7, zabawa: 15 };   // punkty na godzinę
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function fresh() {
  return { v: 1, t: Date.now(), start: null, pet: { kind: 'kotek', coat: 'rudy', name: 'Mruczek' }, grade: 1, lv: 1, xp: 0, coins: 30, needs: { glod: 62, energia: 86, czystosc: 78, zabawa: 66 }, sleeping: false,
    food: { f_jablko: 2, f_mleko: 1, f_ryba: 1 }, wear: [], on: {}, coats: ['rudy', 'bury', 'sniezny', 'zloty', 'syberyj'], up: {}, walls: ['0'], wall: 0, skills: {}, stats: {}, best: {}, badges: [], paint: {}, framed: null,
    day: null, dayStats: {}, quests: [], streak: 0, gift: null, opt: { music: true, sfx: true, voice: true, fur: 'auto', limit: 0 }, played: {}, tut: {} };
}
const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? merge(a[k], b[k]) : b[k]; return a; };

export class Game extends EventTarget {
  constructor(store) { super(); this.store = store; this.s = fresh(); this.combo = 0; }
  emit(n, d) { this.dispatchEvent(Object.assign(new Event(n), { data: d })); }
  load() { try { const j = this.store?.getItem(KEY); if (j) { this.s = merge(fresh(), JSON.parse(j)); this.localT = this.s.start ? this.s.t : 0; } } catch { /* brak pamięci w przeglądarce */ } this.catchUp(); return !!this.s.start; }
  adopt(json) { this.s = merge(fresh(), json); this.catchUp(); this.save(); this.emit('reset'); }   // zapis z chmury
  save() { this.s.t = Date.now(); try { this.store?.setItem(KEY, JSON.stringify(this.s)); } catch { /* jw. */ } this.emit('save'); }
  reset() { this.s = fresh(); this.save(); this.emit('reset'); }

  get up() { return this.s.up; }
  catchUp(now = Date.now()) {          // czas poza grą: potrzeby maleją, ale nigdy do zera
    const h = clamp((now - this.s.t) / 36e5, 0, 72); this.tick(h * 3600, 22); this.s.t = now;
    const d = today(new Date(now)); if (this.s.day !== d) this.newDay(d, now);
  }
  newDay(d, now) {
    const y = today(new Date(now - 864e5)); this.s.streak = this.s.day === y ? this.s.streak + 1 : 1; this.s.day = d; this.s.dayStats = {}; this.s.gift = 'czeka'; this.s.played = { [d]: 0 };
    let h = [...d].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const pool = [...QUESTS.keys()], out = [];
    while (out.length < 3) { h = (h * 1103515245 + 12345) >>> 0; const q = QUESTS[pool.splice((h >>> 8) % pool.length, 1)[0]]; if (!out.some((x) => x.stat === q.stat)) out.push({ stat: q.stat, goal: q.goal, done: false }); }
    this.s.quests = out; this.stat('dni', this.s.streak, true);
  }
  tick(sec, floor = 0) {
    const n = this.s.needs, h = sec / 3600, u = this.up;
    for (const k in DECAY) {
      if (k === 'energia' && this.s.sleeping) { n.energia = clamp(n.energia + sec * 1.1 * (1 + 0.25 * (u.lozko || 0))); continue; }
      const slow = 1 - (k === 'glod' ? 0.1 * (u.miska || 0) : k === 'czystosc' ? 0.12 * (u.piana || 0) : 0);
      const v = n[k] - DECAY[k] * h * slow * (this.s.sleeping ? 0.4 : 1); n[k] = floor ? Math.max(Math.min(n[k], floor), v) : clamp(v, 5);
    }
  }
  need(k, d) { this.s.needs[k] = clamp(this.s.needs[k] + d, 0); this.emit('needs'); }
  get mood() { const n = this.s.needs, v = Object.values(n); return (Math.min(...v) * 0.5 + (v.reduce((a, b) => a + b) / 4) * 0.5) / 100; }

  xpNeed(l = this.s.lv) { return 50 + (l - 1) * 30; }
  addXp(x) {
    x = Math.round(x * (1 + 0.1 * (this.up.ksiega || 0))); this.s.xp += x; let up = 0;
    while (this.s.xp >= this.xpNeed()) { this.s.xp -= this.xpNeed(); this.s.lv++; up++; }
    if (up) { const c = 20 + this.s.lv * 5; this.s.coins += c; this.emit('level', { lv: this.s.lv, coins: c }); } this.emit('xp', x); return x;
  }
  addCoins(c) { c = Math.max(0, Math.round(c)); this.s.coins += c; this.emit('coins', c); return c; }
  pay(c) { if (this.s.coins < c) return false; this.s.coins -= c; this.emit('coins', -c); return true; }

  stat(k, v = 1, max = false) {
    const st = this.s.stats, ds = this.s.dayStats; st[k] = max ? Math.max(st[k] || 0, v) : (st[k] || 0) + v; ds[k] = max ? Math.max(ds[k] || 0, v) : (ds[k] || 0) + v;
    for (const b of BADGES) if (b.stat === k && st[k] >= b.goal && !this.s.badges.includes(b.id)) { this.s.badges.push(b.id); this.addCoins(b.coins); this.emit('badge', b); }
    for (const q of this.s.quests) if (q.stat === k && !q.done && (ds[k] || 0) >= q.goal) { q.done = true; const d = QUESTS.find((x) => x.stat === q.stat && x.goal === q.goal); this.addCoins(d.coins); this.emit('quest', d); }
  }
  // Nagroda za zadanie: podstawa rośnie z trudnością, serią i ulepszeniami. Zwraca przyznane monety i XP.
  answer(task, good, { fast = false, where = 'lekcja', hinted = false } = {}) {
    record(this.s.skills, task.skill, good, this.s.grade, fast); this.emit('answer', good);
    if (!good) { this.combo = 0; return { coins: 0, xp: this.addXp(1) }; }
    this.combo++; this.stat('zadania'); this.stat('seria', this.combo, true);
    const game = where !== 'lekcja', bonus = Math.min(5, Math.floor(this.combo / 3));
    let coins = (game ? 1 : 3) + (game ? 0 : Math.floor((task.level || 1) / 2)) + bonus * (game ? 0.5 : 1); if (hinted) coins *= 0.5;
    coins = this.addCoins(Math.max(1, coins * (1 + 0.1 * (this.up.skarbonka || 0)) * (game ? 1 + 0.15 * (this.up.magnes || 0) : 1)));
    return { coins, xp: this.addXp((game ? 4 : 8) + (task.level || 1) + bonus), combo: this.combo };
  }
  gameCoins(c) { return this.addCoins(c * (1 + 0.15 * (this.up.magnes || 0))); }

  buyFood(id) { const f = FOOD.find((x) => x.id === id); if (this.s.lv < f.lv || !this.pay(f.price)) return false; this.s.food[id] = (this.s.food[id] || 0) + 1; return true; }
  eat(id) { if (!this.s.food[id] || this.s.needs.glod >= 98) return false; const f = FOOD.find((x) => x.id === id); this.s.food[id]--; this.need('glod', f.fill); this.need('zabawa', f.fun); this.stat('karmienie'); this.addXp(2); return true; }
  buyWear(id) { const w = WEAR.find((x) => x.id === id); if (this.s.wear.includes(id) || this.s.lv < w.lv || !this.pay(w.price)) return false; this.s.wear.push(id); this.stat('ubrania', this.s.wear.length, true); return true; }
  buyUp(id) { const u = UPGRADES.find((x) => x.id === id), l = this.up[id] || 0; if (l >= (u.max || 5) || !this.pay(upPrice(u, l))) return false; this.up[id] = l + 1; this.stat('ulepszenia'); return true; }
  get lives() { return 3 + (this.up.serce || 0); }
  takeGift() { if (this.s.gift !== 'czeka') return null; this.s.gift = 'odebrany'; const d = Math.min(7, this.s.streak), c = 10 + d * 10, f = FOOD[(d * 3 + this.s.lv) % 9]; this.s.food[f.id] = (this.s.food[f.id] || 0) + 1; this.addCoins(c); return { coins: c, food: f, day: this.s.streak }; }
}
