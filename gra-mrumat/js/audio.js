// Dźwięki syntezowane w przeglądarce: efekty, mruczenie, muzyka i czytanie zadań na głos.
let ac, master, music, sfx, on = { music: true, sfx: true, voice: true }, timer, purrG;
export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); master = ac.createDynamicsCompressor(); master.connect(ac.destination); music = ac.createGain(); sfx = ac.createGain(); music.gain.value = on.music ? 0.16 : 0; sfx.gain.value = on.sfx ? 0.5 : 0; music.connect(master); sfx.connect(master); playMusic();
}
export function setAudio(o) { Object.assign(on, o); if (!ac) return; music.gain.setTargetAtTime(on.music ? 0.16 : 0, ac.currentTime, 0.2); sfx.gain.setTargetAtTime(on.sfx ? 0.5 : 0, ac.currentTime, 0.05); if (!on.voice) window.speechSynthesis?.cancel(); }
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

const F = (n) => 440 * 2 ** ((n - 69) / 12);
function tone(f, t = 0, d = 0.15, { type = 'sine', v = 0.4, to, a = 0.006, out = sfx } = {}) {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
  g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + a); g.gain.exponentialRampToValueAtTime(0.001, s + d); o.connect(g).connect(out); o.start(s); o.stop(s + d + 0.05);
}
let nb; const noise = () => { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const n = ac.createBufferSource(); n.buffer = nb; n.loop = true; return n; };
function hiss(t = 0, d = 0.2, f = 1500, v = 0.3, to = f, q = 1) { if (!ac) return; const n = noise(), b = ac.createBiquadFilter(), g = ac.createGain(), s = ac.currentTime + t; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, s); b.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(0.001, s + d); n.connect(b).connect(g).connect(sfx); n.start(s); n.stop(s + d + 0.02); }
function meow(p = 1, d = 0.5, bend = 1.35) {   // piła przez dwa formanty: „mi-au”
  if (!ac) return; const s = ac.currentTime, o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), g = ac.createGain(); o.type = 'sawtooth'; const f = 520 * p; o.frequency.setValueAtTime(f * 0.85, s); o.frequency.linearRampToValueAtTime(f * bend, s + d * 0.35); o.frequency.exponentialRampToValueAtTime(f * 0.72, s + d); v.frequency.value = 7; vg.gain.value = 9; v.connect(vg).connect(o.frequency);
  for (const [a, b, q, k] of [[420, 1050, 5, 1], [2500, 1400, 7, 0.6], [3300, 2700, 8, 0.25]]) { const b1 = ac.createBiquadFilter(), bg = ac.createGain(); b1.type = 'bandpass'; b1.Q.value = q; b1.frequency.setValueAtTime(a, s); b1.frequency.linearRampToValueAtTime(b, s + d * 0.5); b1.frequency.linearRampToValueAtTime(a * 1.1, s + d); bg.gain.value = k; o.connect(b1).connect(bg).connect(g); }
  g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.75, s + 0.05); g.gain.setValueAtTime(0.75, s + d * 0.6); g.gain.exponentialRampToValueAtTime(0.001, s + d); g.connect(sfx); o.start(s); v.start(s); o.stop(s + d + 0.05); v.stop(s + d + 0.05);
}
export const play = {
  tap: () => tone(620, 0, 0.07, { type: 'triangle', v: 0.25, to: 820 }), pop: () => tone(300, 0, 0.12, { v: 0.4, to: 900 }), good: () => [72, 76, 79, 84].forEach((n, i) => tone(F(n), i * 0.07, 0.28, { type: 'triangle', v: 0.32 })), bad: () => { tone(F(58), 0, 0.22, { type: 'triangle', v: 0.3 }); tone(F(54), 0.13, 0.3, { type: 'triangle', v: 0.3 }); },
  coin: (i = 0) => { tone(F(83), i * 0.06, 0.08, { type: 'square', v: 0.1 }); tone(F(88), i * 0.06 + 0.06, 0.22, { type: 'square', v: 0.1 }); }, level: () => [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => { tone(F(n), i * 0.09, 0.5, { type: 'triangle', v: 0.28 }); tone(F(n + 12), i * 0.09, 0.3, { v: 0.12 }); }),
  buy: () => { tone(F(76), 0, 0.1, { type: 'triangle' }); tone(F(83), 0.09, 0.2, { type: 'triangle' }); }, crunch: () => { for (let i = 0; i < 3; i++) hiss(i * 0.17, 0.09, 1900 + i * 200, 0.4, 700, 1.5); }, splash: () => hiss(0, 0.35, 900, 0.35, 2600, 0.8), bubble: () => tone(380 + Math.random() * 500, 0, 0.09, { v: 0.16, to: 1300 }), whoosh: () => hiss(0, 0.28, 500, 0.3, 2400, 0.9), jump: () => tone(280, 0, 0.2, { type: 'triangle', v: 0.3, to: 720 }), kick: () => { tone(160, 0, 0.14, { v: 0.6, to: 60 }); hiss(0, 0.05, 1200, 0.3); }, brush: () => hiss(0, 0.12, 2600, 0.1, 3400), yawn: () => meow(0.62, 1.2, 1.2), meow: () => meow(0.95 + Math.random() * 0.2), happy: () => { meow(1.25, 0.28, 1.5); }, sad: () => meow(0.75, 0.7, 1.08), sneeze: () => { hiss(0.75, 0.22, 3000, 0.5, 1200); }, tick: () => tone(1500, 0, 0.03, { type: 'square', v: 0.07 }), giggle: () => { for (let i = 0; i < 5; i++) tone(620 + (i % 2) * 130, i * 0.1, 0.09, { type: 'triangle', v: 0.25, to: 900 }); },
};
export function purr(k) {
  if (!ac) return; if (!purrG && k > 0) { const n = noise(), b = ac.createBiquadFilter(), l = ac.createOscillator(), lg = ac.createGain(), m = ac.createGain(); purrG = ac.createGain(); purrG.gain.value = 0; b.type = 'lowpass'; b.frequency.value = 190; l.frequency.value = 24; lg.gain.value = 0.5; m.gain.value = 0.5; l.connect(lg).connect(m.gain); n.connect(b).connect(m).connect(purrG).connect(sfx); n.start(); l.start(); }
  purrG?.gain.setTargetAtTime(k * 1.6, ac.currentTime, 0.15);
}
// Muzyka: ciepła pętla akordów z losową melodią pentatoniczną
let mode = 'dom', step = 0, next = 0; const CH = { dom: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], gra: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], noc: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]] };
export const setMusic = (m) => { mode = m; };
function playMusic() {
  next = ac.currentTime + 0.1; clearInterval(timer); timer = setInterval(() => {
    if (ac.state !== 'running') { next = ac.currentTime + 0.1; return; }
    while (next < ac.currentTime + 0.35) {
      const sp = { dom: 0.3, gra: 0.19, noc: 0.46 }[mode], c = CH[mode][Math.floor(step / 8) % 4], i = step % 8, t = next - ac.currentTime, pl = (n, d, v, ty = 'sine') => tone(F(n), t, d, { type: ty, v, out: music, a: 0.01 });
      if (i === 0) { pl(c[0] - 24, sp * 7, 0.5, 'triangle'); c.forEach((n, k) => tone(F(n - 12), t + k * 0.02, sp * 7, { v: 0.16, out: music, a: 0.12 })); } if (mode === 'gra' && i === 4) pl(c[0] - 24, sp * 3, 0.4, 'triangle');
      if ((mode === 'noc' ? i % 4 === 0 : i % 2 === 0) || Math.random() < 0.28) pl(c[(i * 3 + Math.floor(step / 32)) % c.length] + 12 * (Math.random() < 0.25 ? 1 : 0), sp * 2.4, 0.26, 'sine'); if (mode === 'gra' && i % 2) pl(c[(i >> 1) % 3] + 12, sp, 0.1, 'triangle');
      step++; next += sp;
    }
  }, 90);
}
// Czytanie po polsku, tylko jeśli urządzenie ma polski głos
let voice; const find = () => { voice = window.speechSynthesis?.getVoices().find((v) => /^pl/i.test(v.lang)); }; if (window.speechSynthesis) { find(); window.speechSynthesis.addEventListener?.('voiceschanged', find); }
export const canSpeak = () => !!voice;
export function speak(t) { if (!voice || !on.voice) return; const s = window.speechSynthesis; s.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/−/g, ' minus ').replace(/×/g, ' razy ')); u.voice = voice; u.lang = voice.lang; u.rate = 0.92; u.pitch = 1.15; s.speak(u); }
