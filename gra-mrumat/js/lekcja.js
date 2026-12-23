// Lekcje: karta zadania, podpowiedzi obrazkowe, mapa wyprawy i trening.
import { $, $$, h, ik, esc, wait, layer, sheet, modal, flyCoins, confetti, coin } from './ui.js';
import { SKILLS, skillsFor, nextTask, levelOf, zl, SHAPES, pl, maskHint } from './math.js';
import { play, speak, canSpeak, setMusic } from './audio.js';
import { FOOD } from './data.js';

const COL = [['#f0476c', '#bd2a4c'], ['#3f97e8', '#2670b5'], ['#ef8a2e', '#ba6415'], ['#8a63d2', '#6545a3']];
const pol = (cx, cy, r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
export function clockSvg(hh, mm, size = 190, drag = false) {
  const n = Array.from({ length: 12 }, (_, i) => { const [x, y] = pol(100, 100, 72, ((i + 1) * Math.PI) / 6); return `<text x="${x}" y="${y}" font-size="19" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="#2b2438">${i + 1}</text>`; }).join(''), t = Array.from({ length: 60 }, (_, i) => { const [x, y] = pol(100, 100, 88, (i * Math.PI) / 30), [u, v] = pol(100, 100, i % 5 ? 85 : 82, (i * Math.PI) / 30); return `<path d="M${x} ${y}L${u} ${v}" stroke="#2b2438" stroke-width="${i % 5 ? 1 : 3}"/>`; }).join('');
  return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" style="touch-action:none" class="clock"><circle cx="100" cy="100" r="98" fill="#ef8a2e"/><circle cx="100" cy="100" r="90" fill="#fffdf8"/>${t}${n}<g class="hh" transform="rotate(${(hh % 12) * 30 + mm / 2} 100 100)"><path d="M100 108V58" stroke="#f0476c" stroke-width="11" stroke-linecap="round"/>${drag ? '<path d="M100 100V46" stroke="transparent" stroke-width="40"/>' : ''}</g><g class="mh" transform="rotate(${mm * 6} 100 100)"><path d="M100 110V32" stroke="#12797a" stroke-width="7" stroke-linecap="round"/>${drag ? '<circle cx="100" cy="32" r="11" fill="#12797a"/><path d="M100 60V14" stroke="transparent" stroke-width="44"/>' : ''}</g><circle cx="100" cy="100" r="8" fill="#2b2438"/></svg>`;
}
const MON = { 500: ['5', 'zł', '#f4d06b', '#d5dbe2', 66], 200: ['2', 'zł', '#dfe5ea', '#e8b93e', 58], 100: ['1', 'zł', '#e6ebf0', '#cdd5dc', 60], 50: ['50', 'gr', '#e3e8ed', '#cbd3da', 52], 20: ['20', 'gr', '#e3e8ed', '#cbd3da', 48], 10: ['10', 'gr', '#e3e8ed', '#cbd3da', 44], 5: ['5', 'gr', '#e9b45f', '#cf923a', 48], 2: ['2', 'gr', '#e9b45f', '#cf923a', 44], 1: ['1', 'gr', '#e9b45f', '#cf923a', 40], 1000: ['10 zł', '#a5674a'], 2000: ['20 zł', '#6a5fa8'], 5000: ['50 zł', '#3b7fa8'] };
export const money = (v, k = 1, tag = 'span', attr = '') => { const m = MON[v]; return v >= 1000 ? `<${tag} class="note" style="--in:${m[1]}" ${attr}>${m[0]}</${tag}>` : `<${tag} class="coin" style="--in:${m[2]};--out:${m[3]};--w:${m[4] * k}px" ${attr}><span>${m[0]}<small>${m[1]}</small></span></${tag}>`; };
function shapeSvg(n) { const s = SHAPES[n], f = 'fill="#3f97e8" stroke="#2670b5" stroke-width="5" stroke-linejoin="round"', p = (k, r = 62, a0 = 0) => Array.from({ length: k }, (_, i) => pol(80, 72, r, a0 + (i * 2 * Math.PI) / k).join()).join(' '); const g = n === 'koło' ? `<circle cx="80" cy="70" r="58" ${f}/>` : n === 'kwadrat' ? `<rect x="28" y="18" width="104" height="104" ${f}/>` : n === 'prostokąt' ? `<rect x="8" y="34" width="144" height="74" ${f}/>` : n === 'romb' ? `<path d="M80 8L128 70L80 132L32 70Z" ${f}/>` : `<polygon points="${p(s, 66, s === 6 ? Math.PI / 6 : 0)}" ${f}/>`; return `<svg viewBox="0 0 160 142" height="138">${g}</svg>`; }
function pieSvg(n, d) { let o = ''; for (let i = 0; i < d; i++) { const a = (i * 2 * Math.PI) / d, b = ((i + 1) * 2 * Math.PI) / d, [x, y] = pol(80, 80, 70, a), [u, v] = pol(80, 80, 70, b), m = (a + b) / 2, on = i < n; const [dx, dy] = pol(0, 0, 4, m), big = b - a > Math.PI ? 1 : 0; o += `<g transform="translate(${dx} ${dy})"><path d="M80 80L${x} ${y}A70 70 0 ${big} 1 ${u} ${v}Z" fill="${on ? '#d98b45' : '#eef0ee'}" ${on ? '' : 'stroke="#c9d2cf" stroke-width="2" stroke-dasharray="5 5"'}/>`; if (on) { const [e, f] = pol(80, 80, 60, a), [g, q] = pol(80, 80, 60, b); o += `<path d="M80 80L${e} ${f}A60 60 0 ${big} 1 ${g} ${q}Z" fill="#ffd35c"/>`; for (const [r, k] of d > 5 ? [[42, 0]] : [[42, -0.22], [28, 0.25]]) { const [cx, cy] = pol(80, 80, r, m + k * (b - a)); o += `<circle cx="${cx}" cy="${cy}" r="8" fill="#ef4b57"/>`; } } o += '</g>'; } return `<svg viewBox="0 0 160 160" height="156">${o}</svg>`; }
function visual(v) {
  if (!v) return ''; if (v.items) return `<div class="items ${v.n > 10 ? 'many' : ''}">${`<button aria-label="przedmiot">${ik(v.items, v.n > 10 ? 40 : 50)}</button>`.repeat(v.n)}</div>`; if (v.clock) return clockSvg(...v.clock, 176); if (v.coins) return `<div class="coins">${v.coins.map((c) => money(c)).join('')}</div>`; if (v.shape) return shapeSvg(v.shape); if (v.pie) return pieSvg(...v.pie);
  if (v.rect) { const [w, q] = v.rect, k = Math.min(170 / w, 82 / q), W = w * k, H = q * k; return `<svg viewBox="0 0 ${W + 70} ${H + 34}" width="${W + 70}" height="${H + 34}"><rect x="5" y="5" width="${W}" height="${H}" rx="3" fill="#bfe0ff" stroke="#2670b5" stroke-width="4"/><text x="${5 + W / 2}" y="${H + 25}" text-anchor="middle" font-size="18" font-weight="700">${w} cm</text><text x="${W + 15}" y="${H / 2 + 11}" font-size="18" font-weight="700">${q} cm</text></svg>`; } if (v.icon) return ik(v.icon, 58); return '';
}
function hintHtml(t, full) {
  const g = t.hint; let o = '';
  if (g.dots) { const [a, b, op] = g.dots, tot = op === '+' ? a + b : a; if (tot <= 20) { const c = Array.from({ length: Math.max(10, Math.ceil(tot / 10) * 10) }, (_, i) => (op === '+' ? (i < a ? 'a' : i < a + b ? 'b' : 'n') : i < a - b ? 'a' : i < a ? 'x' : 'n')); o = `<div class="dots">${Array.from({ length: c.length / 10 }, (_, k) => `<div class="ten">${c.slice(k * 10, k * 10 + 10).map((x) => `<i class="${x}" ${x === 'n' ? 'style="background:#efe3c2"' : ''}></i>`).join('')}</div>`).join('')}</div>`; } }
  if (g.grid) o = `<div class="gr" style="grid-template-columns:repeat(${g.grid[1]},15px)">${'<i></i>'.repeat(g.grid[0] * g.grid[1])}</div>`;
  return `<div class="hint">${o}${esc(full ? g.text : maskHint(t))}</div>`;
}
const qHtml = (t) => { const big = String(t.q).replace('▢', '<mark>?</mark>'), cls = t.story ? 'txt' : t.q.length > 12 ? 'mid' : ''; return `${t.title ? `<div class="t">${t.title}</div>` : ''}${t.story ? visual(t.visual) : ''}<h2 class="${cls}">${t.story ? esc(t.q) : big}</h2>${t.story ? '' : visual(t.visual)}`; };

export function lesson(app, { only, n = 8, title = 'Trening', node = null, tasks } = {}) {
  const { game, world } = app, pet = world.pet; let i = 0, wrong = 0, coins = 0, xp = 0, half = 1 + (game.up.podpowiedz || 0), t, tries, t0, fin = false, hinted; const kind = game.s.pet.name;
  const L = layer('<section class="task" role="dialog" aria-label="Zadanie"></section>', () => { app.inset(0); setMusic(game.s.sleeping ? 'noc' : 'dom'); pet.look.set(0, 0); window.speechSynthesis?.cancel(); app.refresh(); if (!fin) app.say('Wracamy do zabawy!'); }), box = $('.task', L.el);
  L.el.style.pointerEvents = 'none'; box.style.pointerEvents = 'auto'; setMusic('gra'); app.wake();
  const fit = () => requestAnimationFrame(() => app.inset(box.offsetHeight)); addEventListener('resize', fit); const ro = new ResizeObserver(fit); ro.observe(box);
  function show() {
    t = tasks ? tasks[i] : nextTask(game.s.skills, game.s.grade, { only, name: kind }); tries = 0; hinted = false; t0 = performance.now(); const sm = t.choices.some((c) => String(c).length > 5);
    box.innerHTML = `<header><button class="x" aria-label="Przerwij lekcję"></button><i class="bar"><u style="width:${(i / n) * 100}%"></u></i>${canSpeak() ? `<button class="btn small white" id="mow" aria-label="Przeczytaj na głos"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 010 7M19 6a9 9 0 010 12"/></svg></button>` : ''}</header><div class="q">${qHtml(t)}</div><div class="ans ${t.choices.length === 3 ? 'three' : ''}">${t.choices.map((c, k) => `<button class="${sm ? 't' : ''}" style="--c:${COL[k][0]};--d:${COL[k][1]}">${esc(c)}</button>`).join('')}</div><div id="pod"></div><div class="tools"><button class="btn small white" id="hint">${ik('i_nauka', 28)}Podpowiedz</button><button class="btn small white" id="half" ${half && t.choices.length > 3 ? '' : 'disabled'}>${ik('t_kaczka', 28)}Pół na pół (${half})</button></div>`;
    $('.x', box).onclick = () => { play.tap(); L.close(); }; $$('.ans button', box).forEach((b, k) => (b.onclick = () => pick(b, t.choices[k]))); $('#mow', box)?.addEventListener('click', () => speak(t.say)); if (game.s.grade === 0 || t.story) speak(t.say);
    $('#hint', box).onclick = () => { play.tap(); hinted = true; help(); }; $('#half', box).onclick = () => { half--; hinted = true; play.pop(); const w = $$('.ans button', box).filter((b, k) => t.choices[k] !== t.answer && !b.classList.contains('bad')); w.sort(() => Math.random() - 0.5).slice(0, 2).forEach((b) => b.classList.add('gone')); $('#half', box).disabled = true; $('#half', box).lastChild.textContent = `Pół na pół (${half})`; };
    $$('.items button', box).forEach((b) => (b.onclick = () => { b.classList.toggle('on'); play.tap(); })); pet.look.set(0, -0.55); if (Math.random() < 0.3) pet.play('think', 1.8);
  }
  const help = (full) => { if (full || !$('.hint', box)) { $('#pod', box).innerHTML = hintHtml(t, full); $('.hint', box).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
  async function pick(b, c) {
    if (b.disabled) return; const all = $$('.ans button', box);
    if (c === t.answer) {
      all.forEach((x) => (x.disabled = true)); b.classList.add('good'); play.good(); const mk = $('mark', box); if (mk) { mk.className = 'ok'; mk.textContent = t.answer; } const r = b.getBoundingClientRect();
      if (tries === 0) { const g = game.answer(t, true, { fast: performance.now() - t0 < 6000, hinted }); coins += g.coins; xp += g.xp; flyCoins(g.coins, [r.left + r.width / 2, r.top]); if (g.combo >= 3) { const e = h(`<div class="combo">Seria ${g.combo}!</div>`); document.body.append(e); setTimeout(() => e.remove(), 1100); } pet.play(['jump', 'clap', 'yes', 'spin', 'wave'][Math.floor(Math.random() * 5)], 1.2, { n: 1 }); world.burst('star', world.headPos(), 9, { s: 0.26 }); } else { pet.play('yes', 1); }
      await wait(tries ? 700 : 1050); if (!L.el.isConnected) return; i++; i < n ? show() : end();
    } else {
      b.disabled = true; b.classList.add('bad'); play.bad(); if (!tries) { wrong++; game.answer(t, false); } tries++; pet.play('no', 1.1); help(tries >= 2);
      if (tries >= 2) { all.forEach((x, k) => { if (t.choices[k] !== t.answer) { x.disabled = true; x.classList.add('gone'); } }); app.say('Dotknij dobrej odpowiedzi'); }
    }
  }
  function end() {
    fin = true; ro.disconnect(); removeEventListener('resize', fit); const st = wrong === 0 ? 3 : wrong <= 2 ? 2 : 1; let extra = 0; if (!wrong) { extra = game.addCoins(8 + n); game.stat('bezblednie'); } let first = false; if (node != null) { first = !game.s.map?.[node]; (game.s.map ??= {})[node] = Math.max(game.s.map[node] || 0, st); } game.stat('lekcje'); game.save(); L.close();
    setTimeout(() => { confetti(wrong ? 40 : 90); play.level(); pet.play('dance', 4.5); }, 60);
    const M = modal(`<h2>${['', 'Dobra robota!', 'Świetnie!', 'Perfekcyjnie!'][st]}</h2><div class="stars">${[1, 2, 3].map((k) => `<span class="${k > st ? 'off' : ''}">${ik('i_gwiazda', 74).replace('style="', `style="animation-delay:${k * 0.18}s;`)}</span>`).join('')}</div><p>${wrong ? `Dobrych za pierwszym razem: ${n - wrong} z ${n}.` : 'Ani jednej pomyłki!'}</p><div class="got"><span>${ik('t_moneta', 38)}${coins + extra}</span><span>${ik('i_energia', 38)}${xp} XP</span></div><button class="btn full honey" id="dalej">${node != null ? 'Wracam na mapę' : 'Jeszcze jedna lekcja'}</button><button class="btn full white" data-x>Do domu</button>`);
    $('#dalej', M.el).onclick = () => { play.tap(); M.close(); node != null ? map(app, 0) : lesson(app, { only, n, title }); }; if (first) app.nodeReward(node);
  }
  app.lekcja = { get t() { return t; } }; void title; show(); fit();
}

// Mapa: co 5. pole to skrzynia z wyzwaniem i większą nagrodą
const nodeSkill = (g, k) => { const s = skillsFor(g); return s[(k * 5 + Math.floor(k / s.length)) % s.length]; };
export function map(app, tab = 0) {
  const { game } = app, s = game.s; const L = sheet({ title: 'Nauka', tabs: ['Wyprawa', 'Trening'], onTab: draw });
  function draw(i) { i ? train() : trail(); }
  function trail() {
    const done = s.map || {}; let cur = 0; while (done[cur]) cur++; const N = cur + 9, dy = 118, H = N * dy + 60, X = (k) => 50 + Math.sin(k * 1.05) * 29, pt = (k) => [X(k), H - 70 - k * dy]; let d = ''; for (let k = 0; k < N; k++) { const [x, y] = pt(k); d += k ? `Q${pt(k - 1)[0]} ${y + dy / 2} ${x} ${y}` : `M${x} ${y}`; }
    L.body.innerHTML = `<div class="map" style="height:${H}px"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="#cfe3df" stroke-width="16" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>${Array.from({ length: N }, (_, k) => { const [x, y] = pt(k), box = k % 5 === 4, sk = SKILLS[nodeSkill(s.grade, k)], st = done[k] || 0; return `<button class="node ${box ? 'box_' : ''} ${k > cur ? 'lock' : k === cur ? 'now' : ''}" data-k="${k}" style="left:${x}%;top:${y}px" aria-label="${box ? 'Wyzwanie' : sk.name}, pole ${k + 1}">${ik(box ? 'i_prezent' : sk.icon, 50)}<b>${k + 1}</b>${st ? `<small>${ik('i_gwiazda', 21).repeat(st)}</small>` : ''}</button>`; }).join('')}</div>`;
    $$('.node', L.body).forEach((b) => (b.onclick = () => { const k = +b.dataset.k; play.tap(); if (k > cur) { b.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 250); return; } const box = k % 5 === 4, id = nodeSkill(s.grade, k), M = modal(`${ik(box ? 'i_prezent' : SKILLS[id].icon, 92)}<h2>${box ? 'Wyzwanie' : SKILLS[id].name}</h2><p>${box ? '10 różnych zadań i skrzynia z nagrodą.' : `${8} zadań. Zdobądź trzy gwiazdki!`}</p><button class="btn full honey" id="go">Zaczynamy</button><button class="btn full white" data-x>Wróć</button>`); $('#go', M.el).onclick = () => { M.close(); L.close(); lesson(app, box ? { n: 10, node: k } : { only: id, n: 8, node: k }); }; }));
    requestAnimationFrame(() => { L.body.scrollTop = pt(cur)[1] - L.body.clientHeight * 0.6; });
  }
  function train() {
    L.body.innerHTML = `<button class="btn honey full" id="mix" style="margin-bottom:16px;min-height:70px">${ik('i_klocki', 44)}Mieszanka 10 zadań</button><div class="grid">${skillsFor(s.grade).map((id) => { const [a, b] = SKILLS[id].lv[s.grade], st = s.skills[id], q = st ? Math.min(3, Math.floor(((levelOf(s.skills, id, s.grade) - a + 0.001) / Math.max(1, b - a)) * 2) + (st.all > 9 && st.ok / st.all > 0.8 ? 1 : 0)) : 0; return `<button class="item" data-id="${id}">${ik(SKILLS[id].icon, 62)}<span>${SKILLS[id].name}</span><span class="pips">${[1, 2, 3].map((x) => `<i class="${x <= q ? 'on' : ''}"></i>`).join('')}</span></button>`; }).join('')}</div>`;
    $('#mix', L.body).onclick = () => { play.tap(); L.close(); lesson(app, { n: 10 }); }; $$('.item', L.body).forEach((b) => (b.onclick = () => { play.tap(); L.close(); lesson(app, { only: b.dataset.id, n: 8 }); }));
  }
  draw(tab);
}
export function nodeReward(app, node) { // pierwsze przejście pola
  const { game } = app; if (node % 5 !== 4) { game.addCoins(10); return; } const c = game.addCoins(40 + Math.min(60, node * 2)), f = FOOD[(node * 7) % FOOD.length]; game.s.food[f.id] = (game.s.food[f.id] || 0) + 2;
  setTimeout(() => { play.level(); modal(`${ik('i_prezent', 120)}<h2>Skrzynia otwarta!</h2><div class="got"><span>${ik('t_moneta', 40)}${c}</span><span>${ik(f.id, 48)}× 2</span></div><button class="btn full honey" data-x>Biorę!</button>`); }, 700); void coin; void zl; void pl;
}
