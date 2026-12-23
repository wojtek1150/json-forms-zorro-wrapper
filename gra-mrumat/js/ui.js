// Wspólne elementy interfejsu: ikony, arkusze, okna, powiadomienia, latające monety.
import { play } from './audio.js';
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let atlas = { cols: 9, rows: 8, names: [] };
export async function loadIcons() { atlas = await (await fetch('assets/ikony.json')).json(); document.documentElement.style.setProperty('--cols', atlas.cols); document.documentElement.style.setProperty('--rows', atlas.rows); $$('[data-ik]').forEach((e) => e.replaceWith(h(ik(e.dataset.ik, e.dataset.s)))); }
export const ik = (n, s = 48) => { const i = Math.max(0, atlas.names.indexOf(n)), x = ((i % atlas.cols) / (atlas.cols - 1)) * 100, y = (Math.floor(i / atlas.cols) / (atlas.rows - 1)) * 100; return `<i class="ik" style="--s:${s}px;background-position:${x.toFixed(3)}% ${y.toFixed(3)}%"></i>`; };
export const coin = (n, s = 22) => `<span class="reward">${ik('t_moneta', s)}${n}</span>`;
export const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

const stack = []; export const anyOpen = () => stack.length > 0;
let hooks = {}; export const onLayers = (o) => (hooks = o);
function push(el, onClose) { $('#warstwy').append(el); const L = { el, close() { const i = stack.indexOf(L); if (i < 0) return; stack.splice(i, 1); el.remove(); onClose?.(); hooks.change?.(stack.length); } }; stack.push(L); hooks.change?.(stack.length); return L; }
export function sheet({ title, body = '', size = 'tall', tabs, onTab, onClose, extra = '' }) {
  const el = h(`<div class="layer"><section class="sheet ${size}" role="dialog" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2>${extra}<button class="x" aria-label="Zamknij"></button></header>${tabs ? `<div class="tabs" role="tablist">${tabs.map((t, i) => `<button role="tab" aria-selected="${!i}">${t}</button>`).join('')}</div>` : ''}<div class="scroll">${body}</div></section></div>`);
  const L = push(el, onClose); L.body = $('.scroll', el); $('.x', el).onclick = () => { play.tap(); L.close(); }; el.addEventListener('pointerdown', (e) => { if (e.target === el && size !== 'half') L.close(); });
  if (size === 'half') el.style.pointerEvents = 'none', ($('.sheet', el).style.pointerEvents = 'auto');
  if (tabs) $$('[role=tab]', el).forEach((b, i, all) => (b.onclick = () => { play.tap(); all.forEach((x) => x.setAttribute('aria-selected', x === b)); L.body.scrollTop = 0; onTab(i, L); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); })); return L;
}
export function modal(html, { onClose, lock } = {}) { const el = h(`<div class="layer dim"><section class="box" role="dialog">${html}</section></div>`), L = push(el, onClose); L.body = $('.box', el); if (!lock) el.addEventListener('pointerdown', (e) => e.target === el && L.close()); $$('[data-x]', el).forEach((b) => b.addEventListener('click', () => { play.tap(); L.close(); })); return L; }
export function layer(html, onClose) { return push(h(`<div class="layer">${html}</div>`), onClose); }
export const ask = (title, text, yes, cls = 'berry') => new Promise((r) => { let v = false; const L = modal(`<h2>${esc(title)}</h2><p>${esc(text)}</p><button class="btn full ${cls}" id="tak">${esc(yes)}</button><button class="btn full white" data-x>Anuluj</button>`, { onClose: () => r(v) }); $('#tak', L.el).onclick = () => { v = true; L.close(); }; });
const q = []; let busy = false;
export async function toast(icon, title, text = '') { q.push([icon, title, text]); if (busy) return; busy = true; while (q.length) { while (hooks.hold?.()) await wait(400); const [i, a, b] = q.shift(), t = h(`<div class="toast" role="status">${ik(i, 46)}<span>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</span></div>`); document.body.append(t); await wait(2300); t.remove(); } busy = false; }
export function flyCoins(n, from) {
  const to = $('#monety')?.getBoundingClientRect(), lot = $('#lot'); if (!n) return; const [x, y] = from || [innerWidth / 2, innerHeight * 0.4], tx = to?.width ? to.left + 20 : innerWidth - 90, ty = to?.width ? to.top + 10 : 24;
  if (still()) return; for (let i = 0; i < Math.min(n, 9); i++) { const e = h(ik('t_moneta', 34)); lot.append(e); const a = Math.random() * 6.28, r = 30 + Math.random() * 60, mx = x + Math.cos(a) * r, my = y + Math.sin(a) * r; e.animate([{ transform: `translate(${x - 17}px,${y - 17}px) scale(.3)` }, { transform: `translate(${mx - 17}px,${my - 17}px) scale(1.1)`, offset: 0.35, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: `translate(${tx - 6}px,${ty - 4}px) scale(.7)` }], { duration: 720 + i * 50, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => { e.remove(); if (i < 4) play.coin(); $('#monety')?.classList.remove('hop'); void $('#monety')?.offsetWidth; $('#monety')?.classList.add('hop'); }; }
}
export function confetti(n = 60) { if (still()) return; const lot = $('#lot'), C = ['#f0476c', '#ffbf3c', '#3f97e8', '#4bb463', '#8a63d2', '#fff']; for (let i = 0; i < n; i++) { const e = document.createElement('b'); e.style.background = C[i % 6]; lot.append(e); const x = Math.random() * innerWidth, d = (Math.random() - 0.5) * 220; e.animate([{ transform: `translate(${innerWidth / 2 + (x - innerWidth / 2) * 0.3}px,${innerHeight * 0.45}px) rotate(0)`, opacity: 1 }, { transform: `translate(${x}px,${innerHeight * (0.05 + Math.random() * 0.25)}px) rotate(${d * 2}deg)`, offset: 0.3, easing: 'cubic-bezier(.4,0,.8,.6)' }, { transform: `translate(${x + d}px,${innerHeight + 30}px) rotate(${d * 7}deg)`, opacity: 0.9 }], { duration: 1900 + Math.random() * 1300, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => e.remove(); } }
