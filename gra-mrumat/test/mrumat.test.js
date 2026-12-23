import test from 'node:test'; import assert from 'node:assert/strict';
import { SKILLS, GRADES, makeTask, nextTask, record, quick, skillsFor, pl, levelOf, zl, SHAPES, maskHint } from '../js/math.js';
import { Game, fresh, today } from '../js/state.js'; import { WEAR, FOOD, UPGRADES, BADGES, QUESTS, GAMES, COAT_LIST } from '../js/data.js'; import fs from 'node:fs';

const N = 400, calc = (q) => { const e = q.replace(/−/g, '-').replace(/×/g, '*').replace(/:/g, '/'); assert.match(e, /^[\d\s+\-*/()]+$/); return Function(`return ${e}`)(); };
function* all() { for (const id in SKILLS) for (const [g, r] of SKILLS[id].lv.entries()) if (r) for (let l = r[0]; l <= r[1]; l++) for (let i = 0; i < N; i++) yield [id, l, makeTask(id, l, 'Rysio'), g]; }

test('każde zadanie ma poprawną odpowiedź wśród różnych opcji', () => {
  for (const [id, l, t] of all()) {
    assert.ok(t.choices.includes(t.answer), `${id}/${l}: ${t.q}`); assert.equal(new Set(t.choices).size, t.choices.length, `${id}/${l} powtórki: ${t.choices}`); assert.ok(t.choices.length >= 3 && t.choices.length <= 4);
    if (typeof t.answer === 'number') t.choices.forEach((c) => assert.ok(Number.isInteger(c) && c >= 0, `${id}/${l}: ${t.q} ${t.choices}`));
    assert.ok(t.q && t.say && t.hint?.text, id); assert.ok(!/undefined|NaN|null/.test(JSON.stringify(t.q + t.say + t.hint.text)), t.q + t.hint.text);
  }
});
test('działania liczą się zgodnie z arytmetyką', () => { for (const [id, , t] of all()) if (['dod', 'ode', 'mno', 'dzi', 'kol'].includes(id)) assert.equal(calc(t.q), t.answer, t.q); });
test('podpowiedzi zawierają tylko prawdziwe równości', () => {
  let n = 0; for (const [, , t] of all()) for (const m of t.hint.text.matchAll(/(?<![\d/]|[+×−:] )(\d+(?: [+×−:] \d+)+) = (\d+)/g)) { n++; assert.equal(calc(m[1]), +m[2], `${t.q} -> ${t.hint.text}`); } assert.ok(n > 1000);
});
test('ukryta liczba, ciągi, porównania, zakresy', () => {
  for (const [id, l, t] of all()) {
    if (id === 'brak') { const [L, R] = t.q.replace('▢', t.answer).split('='); assert.equal(calc(L), calc(R), t.q); }
    if (id === 'ciag') { const s = t.q.split(',').map((x) => (x.includes('▢') ? t.answer : +x)); const d = s[1] - s[0]; s.slice(1).forEach((x, i) => assert.equal(x - s[i], d, t.q)); assert.ok(Math.min(...s) >= 0, t.q); }
    if (id === 'por') { const [a, b] = t.q.split('▢').map(calc); assert.equal(t.answer, a < b ? '<' : a > b ? '>' : '='); }
    if (id === 'dod') assert.ok(t.answer <= [5, 10, 20, 50, 100, 1000][l - 1], `${t.q} poz. ${l}`);
    if (id === 'ode') assert.ok(t.answer >= 0);
    if (id === 'kasa') assert.equal(zl(t.visual.coins.reduce((a, b) => a + b)), t.answer);
    if (id === 'ulam' && t.visual?.pie) { const v = t.choices.map((c) => c.split('/').reduce((a, b) => a / b)); assert.equal(new Set(v.map((x) => x.toFixed(4))).size >= t.choices.length - 1, true); assert.equal(v.filter((x) => Math.abs(x - t.visual.pie[0] / t.visual.pie[1]) < 1e-6).length, 1, `dwie dobre odpowiedzi: ${t.choices} dla ${t.answer}`); }
  }
});
test('polska odmiana', () => { const f = (n) => pl(n, 'jabłko', 'jabłka', 'jabłek'); assert.deepEqual([1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 112, 104].map(f), ['jabłko', 'jabłka', 'jabłka', 'jabłek', 'jabłek', 'jabłek', 'jabłek', 'jabłek', 'jabłka', 'jabłek', 'jabłek', 'jabłka']); });
test('trudność dopasowuje się do wyników i trzyma zakres klasy', () => {
  for (let g = 0; g < GRADES.length; g++) { const st = {}; for (let i = 0; i < 300; i++) { const t = nextTask(st, g), [a, b] = SKILLS[t.skill].lv[g]; assert.ok(t.level >= a && t.level <= b); record(st, t.skill, true, g, true); } for (const id of skillsFor(g)) { const top = levelOf(st, id, g), max = SKILLS[id].lv[g][1]; if (st[id]?.all > 40) assert.equal(top, max); for (let i = 0; i < 40; i++) record(st, id, false, g); assert.equal(levelOf(st, id, g), SKILLS[id].lv[g][0]); } for (let i = 0; i < 200; i++) assert.ok(quick(st, g, 3).choices.length === 3); }
});
test('ekonomia: nagrody, poziomy, zakupy', () => {
  const g = new Game(null); g.catchUp(); const t = makeTask('dod', 2); let lv = 0; g.addEventListener('level', () => lv++); const c0 = g.s.coins; const r = g.answer(t, true); assert.ok(r.coins >= 3 && r.xp >= 8); assert.ok(g.s.coins >= c0 + 3);
  assert.equal(g.answer(t, false).coins, 0); assert.equal(g.combo, 0); for (let i = 0; i < 60; i++) g.answer(t, true); assert.ok(lv > 0 && g.s.lv === lv + 1); assert.ok(g.s.badges.includes('z50') && g.s.badges.includes('s30'));
  g.s.coins = 0; assert.equal(g.buyFood('f_ryba'), false); g.s.coins = 100; assert.ok(g.buyFood('f_ryba')); assert.equal(g.s.coins, 92); g.s.lv = 1; g.s.coins = 9999; assert.equal(g.buyWear('hat_crown'), false); assert.ok(g.buyWear('hat_bow')); assert.equal(g.buyWear('hat_bow'), false); for (let i = 0; i < 9; i++) g.buyUp('serce'); assert.equal(g.lives, 6);
});
test('potrzeby: nieobecność nie zabija zwierzaka, sen dodaje energii', () => {
  const g = new Game(null); g.s.t = Date.now() - 30 * 24 * 36e5; g.catchUp(); for (const v of Object.values(g.s.needs)) assert.ok(v >= 22 && v <= 100); g.s.sleeping = true; const e = g.s.needs.energia; g.tick(20); assert.ok(g.s.needs.energia > e + 15);
});
test('dni z rzędu, misje i prezent', () => {
  const g = new Game(null), d0 = new Date(2026, 0, 10, 12).getTime(); g.s.t = d0; g.catchUp(d0); assert.equal(g.s.streak, 1); assert.equal(new Set(g.s.quests.map((q) => q.stat)).size, 3); assert.ok(g.takeGift()); assert.equal(g.takeGift(), null); g.catchUp(d0 + 864e5); assert.equal(g.s.streak, 2); assert.ok(g.takeGift().coins > 20); g.catchUp(d0 + 4 * 864e5); assert.equal(g.s.streak, 1); assert.equal(today(new Date(d0)), '2026-01-10');
});
test('zapis i odczyt', () => { const m = {}, st = { getItem: (k) => m[k] ?? null, setItem: (k, v) => (m[k] = v) }; const g = new Game(st); g.load(); g.s.start = 1; g.s.coins = 777; g.s.food.f_tort = 2; g.save(); const h = new Game(st); assert.equal(h.load(), true); assert.equal(h.s.coins, 777); assert.equal(h.s.food.f_tort, 2); });
test('każda ikona z danych istnieje w atlasie', () => { const { names } = JSON.parse(fs.readFileSync(new URL('../assets/ikony.json', import.meta.url))); const need = [...WEAR, ...FOOD].map((x) => x.id).concat([...UPGRADES, ...BADGES, ...QUESTS].map((x) => x.icon), Object.values(SKILLS).map((x) => x.icon)); for (const n of need) assert.ok(names.includes(n), n); void GAMES; void COAT_LIST; void fresh; void SHAPES; });
test('pierwsza podpowiedź nie zdradza wyniku działania', () => { for (const [id, , t] of all()) if (['dod', 'ode', 'mno', 'dzi', 'kol', 'zad', 'brak'].includes(id)) { const m = maskHint(t); assert.ok(!new RegExp(`= ${t.answer}(?!\\d)`).test(m), `${t.q} -> ${m}`); } });
