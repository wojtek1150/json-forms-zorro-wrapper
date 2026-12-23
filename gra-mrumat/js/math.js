// Zadania matematyczne: generatory, podpowiedzi i dobór trudności. Bez zależności od przeglądarki.
export const GRADES = ['Zerówka (5–6 lat)', 'Klasa 1', 'Klasa 2', 'Klasa 3', 'Klasa 4 i wyżej'];

export const pl = (n, one, few, many) => { n = Math.abs(n); const d = n % 10, h = n % 100; return n === 1 ? one : d >= 2 && d <= 4 && !(h >= 12 && h <= 14) ? few : many; };

let rnd = Math.random;
export const setRandom = (f) => { rnd = f; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Błędne odpowiedzi podobne do prawdziwych pomyłek dzieci (±1, ±10, zamiana działania).
export function choices(ans, extra = [], n = 4, min = 0) {
  const s = new Set([ans]);
  for (const x of shuffle(extra)) if (s.size < n && Number.isInteger(x) && x >= min) s.add(x);
  const near = shuffle([1, -1, 2, -2, 3, ans >= 12 ? 10 : 4, ans >= 12 ? -10 : -3, 5]);
  for (const d of near) if (s.size < n && ans + d >= min) s.add(ans + d);
  for (let k = 1; s.size < n; k++) s.add(ans + k + 3);
  return shuffle([...s]);
}
const num = (skill, q, answer, o = {}) => ({ skill, kind: 'choice', q, answer, choices: choices(answer, o.wrong), ...o });

const RANGE = [5, 10, 20, 50, 100, 1000];
function add(l) {
  const m = RANGE[Math.min(l, 6) - 1]; let a, b;
  if (l <= 3) { const s = ri(l === 1 ? 2 : Math.ceil(m * 0.4), m); a = ri(1, s - 1); b = s - a; }
  else if (l === 4) { a = ri(11, 39); b = ri(2, 50 - a); } else if (l === 5) { a = ri(15, 80); b = ri(5, 100 - a); } else { a = ri(110, 700); b = ri(25, 1000 - a); }
  return num('dod', `${a} + ${b}`, a + b, { wrong: [a + b + 10, a + b - 10, Math.abs(a - b)], say: `${a} dodać ${b}`, hint: hintAdd(a, b) });
}
function hintAdd(a, b) {
  if (a + b <= 20) {
    const [x, y] = a >= b ? [a, b] : [b, a];
    if (x < 10 && x + y > 10) { const k = 10 - x; return { dots: [x, y, '+'], text: `Dopełnij do 10: ${x} + ${k} = 10. Zostało jeszcze ${y - k}, więc 10 + ${y - k} = ${x + y}.` }; }
    return { dots: [a, b, '+'], text: y <= 3 ? `Zacznij od ${x} i policz dalej: ${Array.from({ length: y }, (_, i) => x + i + 1).join(', ')}.` : 'Policz wszystkie kropki razem.' };
  }
  const t = b - (b % 10), u = b % 10;
  if (b < 100 && t && u) return { text: `Rozbij ${b} na ${t} i ${u}. Najpierw ${a} + ${t} = ${a + t}, potem ${a + t} + ${u} = ${a + b}.` };
  if (b >= 100) { const h = b - (b % 100), r = b % 100; return { text: r ? `Najpierw setki: ${a} + ${h} = ${a + h}. Potem ${a + h} + ${r} = ${a + b}.` : `Dodaj same setki: ${a} + ${b} = ${a + b}.` }; }
  const up = (10 - (a % 10)) % 10;
  return u && up && u > up ? { text: `Dojdź do pełnej dziesiątki: ${a} + ${up} = ${a + up}. Potem dodaj resztę: ${a + up} + ${u - up} = ${a + b}.` } : { text: `Dodaj jedności do jedności, a dziesiątki do dziesiątek: ${a} + ${b} = ${a + b}.` };
}
function sub(l) {
  const m = RANGE[Math.min(l, 6) - 1]; let a, b;
  if (l <= 3) { a = ri(l === 1 ? 2 : Math.ceil(m * 0.5), m); b = ri(1, a - (l === 1 ? 0 : 1)); } else { a = ri(Math.ceil(m * 0.4), m); b = ri(Math.ceil(m * 0.05), a - 2); }
  return num('ode', `${a} − ${b}`, a - b, { wrong: [a + b, a - b + 10, a - b - 10], say: `${a} odjąć ${b}`, hint: hintSub(a, b) });
}
function hintSub(a, b) {
  if (a <= 20) {
    const u = a % 10;
    if (a > 10 && u && b > u && b < 10) return { dots: [a, b, '−'], text: `Zejdź do 10: ${a} − ${u} = 10. Zostało ${b - u} do odjęcia: 10 − ${b - u} = ${a - b}.` };
    return { dots: [a, b, '−'], text: `Zasłoń ${b} ${pl(b, 'kropkę', 'kropki', 'kropek')} i policz, ile zostało.` };
  }
  const t = b - (b % 10), u = b % 10, k = a % 10;
  if (b >= 100) { const h = b - (b % 100), r = b % 100; return { text: r ? `Najpierw setki: ${a} − ${h} = ${a - h}. Potem ${a - h} − ${r} = ${a - b}.` : `Odejmij same setki: ${a} − ${b} = ${a - b}.` }; }
  if (t && u) return { text: `Odejmuj po kawałku: ${a} − ${t} = ${a - t}, a potem ${a - t} − ${u} = ${a - b}.` };
  if (t) return { text: `Odejmij same dziesiątki, jedności się nie zmieniają: ${a} − ${b} = ${a - b}.` };
  return { text: k && u > k ? `Zejdź do pełnej dziesiątki: ${a} − ${k} = ${a - k}. Potem ${a - k} − ${u - k} = ${a - b}.` : `Odejmij same jedności, dziesiątki zostają: ${a} − ${b} = ${a - b}.` };
}
const TAB = [[2, 5, 10], [2, 3, 4, 5, 10], [3, 4, 6, 7, 8, 9], [6, 7, 8, 9, 11, 12], [12, 13, 14, 15, 16, 20, 25]];
function mul(l) {
  const a = pick(TAB[l - 1]), b = l === 5 ? ri(3, 9) : ri(2, 10), [x, y] = rnd() < 0.5 ? [a, b] : [b, a];
  const half = 2 * Math.floor(a / 2);
  const text = b <= 5 ? `To ${b} razy po ${a}: ${Array.from({ length: b }, () => a).join(' + ')} = ${a * b}.` : b === 10 ? 'Mnożenie przez 10 to dopisanie zera na końcu.' : b === 9 ? `Policz 10 razy ${a}, czyli ${10 * a}, i odejmij jedno ${a}: ${9 * a}.` : `Zacznij od 5 razy ${a} = ${5 * a}. Dodaj jeszcze ${b - 5} razy ${a} = ${(b - 5) * a}. Razem ${a * b}.`;
  void half;
  return num('mno', `${x} × ${y}`, a * b, { wrong: [a * (b + 1), a * (b - 1), (a + 1) * b, a + b], say: `${x} razy ${y}`, hint: { grid: a * b <= 60 ? [Math.min(a, b), Math.max(a, b)] : null, text } });
}
function div(l) {
  const a = pick(TAB[l - 1]), b = ri(2, l === 5 ? 9 : 10);
  return num('dzi', `${a * b} : ${a}`, b, { wrong: [b + 1, b - 1, a], say: `${a * b} podzielić na ${a}`, hint: { grid: a * b <= 60 ? [a, b] : null, text: `Pomyśl: ile razy ${a} mieści się w ${a * b}? ${a} × ${b} = ${a * b}, więc wynik to ${b}.` } });
}
function count(l) {
  const n = ri(l === 1 ? 1 : l * 2, [5, 10, 15, 20, 20][l - 1]), it = pick(['f_jablko', 'f_ryba', 'f_marchewka', 'i_gwiazda', 'f_ciastko', 't_kaczka', 'f_arbuz', 't_pilka']);
  return num('licz', 'Ile widzisz?', n, { visual: { items: it, n }, say: 'Ile widzisz?', hint: { text: 'Dotykaj każdego obrazka po kolei i licz na głos.' } });
}
function cmp(l) {
  const m = [10, 20, 50, 100, 1000][l - 1]; let a = ri(1, m), b = rnd() < 0.18 ? a : ri(1, m), L = `${a}`, R = `${b}`;
  if (l >= 3 && rnd() < 0.5) { const x = ri(1, a); L = `${x} + ${a - x}`; }
  const answer = a < b ? '<' : a > b ? '>' : '=';
  return { skill: 'por', kind: 'choice', q: `${L} ▢ ${R}`, answer, choices: ['<', '=', '>'], say: 'Jaki znak pasuje?', title: 'Jaki znak pasuje?', hint: { text: `Dzióbek otwiera się w stronę większej liczby. ${a === b ? 'Tu obie strony są równe.' : `Większa jest liczba ${Math.max(a, b)}.`}` } };
}
function missing(l) {
  if (l <= 3 || rnd() < 0.5) {
    const m = [10, 20, 50, 100, 100][l - 1], s = ri(Math.ceil(m / 3), m), a = ri(1, s - 1), minus = rnd() < 0.4;
    return minus ? num('brak', `${s} − ▢ = ${s - a}`, a, { title: 'Jaka liczba się schowała?', say: 'Jaka liczba się schowała?', hint: { text: `Od ${s - a} do ${s} brakuje ${a}. Policz w górę.` } }) : num('brak', `${a} + ▢ = ${s}`, s - a, { title: 'Jaka liczba się schowała?', say: 'Jaka liczba się schowała?', hint: { text: `Policz, ile trzeba dodać do ${a}, żeby było ${s}: ${s} − ${a} = ${s - a}.` } });
  }
  const a = ri(3, 9), b = ri(3, 9); return num('brak', `${a} × ▢ = ${a * b}`, b, { title: 'Jaka liczba się schowała?', say: 'Jaka liczba się schowała?', hint: { text: `Podziel: ${a * b} : ${a} = ${b}.` } });
}
function seq(l) {
  const step = pick([[1, 2], [2, 5, 10], [3, 4, 5, 10], [6, 7, 8, 9, 25], [11, 12, 15, 25, 50]][l - 1]), down = l >= 2 && rnd() < 0.35, s0 = down ? step * 5 + ri(0, 9) : ri(l === 1 ? 0 : 1, step + 6);
  const s = Array.from({ length: 5 }, (_, i) => s0 + (down ? -1 : 1) * step * i), k = l === 1 ? 4 : ri(2, 4), ans = s[k];
  return num('ciag', s.map((x, i) => (i === k ? '▢' : x)).join(',  '), ans, { title: 'Jaka liczba pasuje?', say: 'Jaka liczba pasuje?', wrong: [ans + step, ans - step], hint: { text: `Za każdym razem liczba ${down ? 'maleje' : 'rośnie'} o ${step}.` } });
}
export const hhmm = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
function clock(l) {
  const mins = [[0], [0, 30], [0, 15, 30, 45], [5, 10, 20, 25, 35, 40, 50, 55], [5, 10, 15, 20, 25, 35, 40, 50, 55]][l - 1], h = ri(1, 12), m = pick(mins), ans = hhmm(h, m), s = new Set([ans]);
  if (m) s.add(hhmm(m / 5, (h % 12) * 5)); while (s.size < 4) s.add(hhmm(((h + ri(-2, 2) + 11) % 12) + 1, pick(mins.length > 1 ? mins : [0, 30])));
  const where = m === 0 ? 'Duża wskazówka na 12 oznacza pełną godzinę.' : m === 30 ? 'Duża wskazówka na 6 oznacza wpół, czyli 30 minut.' : `Duża wskazówka na ${m / 5} oznacza ${m} minut, bo 5 × ${m / 5} = ${m}.`;
  return { skill: 'zegar', kind: 'choice', q: 'Która godzina?', answer: ans, choices: shuffle([...s]), visual: { clock: [h, m] }, say: 'Która godzina?', hint: { text: `${where} Mała wskazówka pokazuje godzinę ${h}.` } };
}
const COINS = [500, 200, 100, 50, 20, 10, 5, 2, 1];
export const zl = (g) => (g % 100 === 0 ? `${g / 100} zł` : g < 100 ? `${g} gr` : `${Math.floor(g / 100)} zł ${g % 100} gr`);
function money(l) {
  const set = l <= 2 ? [500, 200, 100] : l === 3 ? [50, 20, 10] : COINS.slice(0, 6), n = ri(2, l === 1 ? 3 : l + 1), c = Array.from({ length: n }, () => pick(set)).sort((a, b) => b - a), ans = c.reduce((a, b) => a + b), st = l <= 2 ? 100 : 10, s = new Set([ans]);
  for (const d of shuffle([1, -1, 2, -2, 5, 3, 4])) if (s.size < 4 && ans + d * st > 0) s.add(ans + d * st);
  let run = 0; return { skill: 'kasa', kind: 'choice', q: 'Ile to pieniędzy?', answer: zl(ans), choices: shuffle([...s]).map(zl), visual: { coins: c }, say: 'Ile to pieniędzy?', hint: { text: `Dodawaj od największej monety: ${c.map((x) => zl((run += x))).join(', ')}.` } };
}
const THINGS = [['f_jablko', 'jabłko', 'jabłka', 'jabłek'], ['f_ryba', 'rybkę', 'rybki', 'rybek'], ['f_ciastko', 'ciastko', 'ciastka', 'ciastek'], ['f_marchewka', 'marchewkę', 'marchewki', 'marchewek'], ['i_gwiazda', 'gwiazdkę', 'gwiazdki', 'gwiazdek'], ['t_pilka', 'piłkę', 'piłki', 'piłek'], ['p_balon', 'balon', 'balony', 'balonów'], ['i_klocki', 'klocek', 'klocki', 'klocków']];
function story(l, name = 'Kotek') {
  const [ic, one, few, many] = pick(THINGS), it = (n) => `${n} ${pl(n, one, few, many)}`, M = [10, 20, 50, 100, 100][l - 1], v = { icon: ic };
  const t = pick(l === 1 ? ['+', '-'] : l === 2 ? ['+', '-', 'o'] : ['+', '-', 'o', 'x', ':'].concat(l >= 4 ? ['zł', 'zł'] : []));
  const mk = (q, ans, h, wrong = []) => num('zad', q, ans, { story: true, say: q, visual: v, wrong, hint: { text: h } });
  if (t === '+') { const a = ri(2, M - 3), b = ri(1, M - a); return mk(`${name} ma ${it(a)}. Dostaje jeszcze ${it(b)}. Ile ${many} ma teraz?`, a + b, `Dostaje, czyli dodajemy: ${a} + ${b} = ${a + b}.`, [Math.abs(a - b)]); }
  if (t === '-') { const a = ri(3, M), b = ri(1, a - 1); return mk(`${name} ma ${it(a)}. Oddaje przyjaciołom ${it(b)}. Ile ${many} zostaje?`, a - b, `Oddaje, czyli odejmujemy: ${a} − ${b} = ${a - b}.`, [a + b]); }
  if (t === 'o') { const a = ri(3, M - 4), b = ri(2, Math.max(2, Math.min(M - a, 12))); return mk(`${name} ma ${it(a)}, a myszka Pola o ${b} więcej. Ile ${many} ma Pola?`, a + b, `O ${b} więcej to znaczy ${a} + ${b} = ${a + b}.`, [a - b, b]); }
  if (t === 'x') { const a = ri(2, l + 3), b = ri(2, 9); return mk(`${name} ma ${a} ${pl(a, 'pudełko', 'pudełka', 'pudełek')}. W każdym jest po ${it(b)}. Ile ${many} jest razem?`, a * b, `${a} razy po ${b}: ${a} × ${b} = ${a * b}.`, [a + b, a * b + b]); }
  if (t === ':') { const b = ri(2, l + 2), c = ri(2, 9); return mk(`${name} dzieli ${it(b * c)} po równo między ${b} przyjaciół. Ile ${many} dostaje każdy?`, c, `Po równo, czyli dzielimy: ${b * c} : ${b} = ${c}.`, [b, b * c - b]); }
  const b = ri(3, 18), c = ri(2, 12), a = b + c + ri(1, 40); return mk(`${name} ma ${a} zł. Kupuje lody za ${b} zł i sok za ${c} zł. Ile złotych zostaje?`, a - b - c, `Najpierw zakupy: ${b} + ${c} = ${b + c}. Potem reszta: ${a} − ${b + c} = ${a - b - c}.`, [a - b, a - c, b + c]);
}
export const SHAPES = { trójkąt: 3, kwadrat: 4, prostokąt: 4, koło: 0, pięciokąt: 5, sześciokąt: 6, romb: 4 };
function shape(l) {
  if (l === 1 || rnd() < 0.4) { const all = Object.keys(SHAPES).slice(0, l === 1 ? 4 : 7), a = pick(all); return { skill: 'ksz', kind: 'choice', q: 'Co to za figura?', answer: a, choices: shuffle([a, ...shuffle(all.filter((x) => x !== a)).slice(0, 3)]), visual: { shape: a }, say: 'Co to za figura?', hint: { text: SHAPES[a] ? `Policz boki tej figury. Ma ich ${SHAPES[a]}.` : 'Ta figura nie ma żadnych boków ani rogów.' } }; }
  if (l <= 3) { const a = pick(Object.keys(SHAPES).filter((x) => SHAPES[x])); return num('ksz', 'Ile boków ma ta figura?', SHAPES[a], { visual: { shape: a }, say: 'Ile boków ma ta figura?', hint: { text: 'Przesuwaj palcem po brzegu i licz proste odcinki.' } }); }
  const w = ri(2, 12), h = ri(2, 9), area = l === 5 && rnd() < 0.5;
  return area ? num('ksz', 'Jakie pole ma prostokąt? (cm²)', w * h, { visual: { rect: [w, h] }, wrong: [2 * (w + h), w + h], say: 'Jakie pole ma prostokąt?', hint: { text: `Pole to długość razy szerokość: ${w} × ${h} = ${w * h}.` } }) : num('ksz', 'Jaki obwód ma prostokąt? (cm)', 2 * (w + h), { visual: { rect: [w, h] }, wrong: [w + h, w * h], say: 'Jaki obwód ma prostokąt?', hint: { text: `Dodaj wszystkie boki: ${w} + ${h} + ${w} + ${h} = ${2 * (w + h)}.` } });
}
function frac(l) {
  const d = pick([[2, 4], [2, 3, 4], [3, 4, 5, 6], [4, 5, 6, 8], [5, 6, 8, 10]][l - 1]), n = ri(1, d - 1);
  if (l >= 3 && rnd() < 0.5) { const k = ri(2, 6), N = d * k; return num('ulam', `Ile to ${n}/${d} z liczby ${N}?`, n * k, { story: true, wrong: [k, N - n * k, n * k + 1], say: `Ile to ${n} ${d}-ych z liczby ${N}?`, hint: { text: `Podziel ${N} na ${d} równych części: ${N} : ${d} = ${k}. Weź ${n} ${pl(n, 'część', 'części', 'części')}: ${n * k}.` } }); }
  const ans = `${n}/${d}`, s = new Set([ans, `${d - n}/${d}`]); for (const [a, b] of shuffle([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [5, 6], [1, 8], [3, 8], [n, d + 1]])) if (s.size < 4 && a < b && a / b !== n / d && a / b !== (d - n) / d) s.add(`${a}/${b}`);
  return { skill: 'ulam', kind: 'choice', q: 'Jaka część pizzy została?', answer: ans, choices: shuffle([...s]), visual: { pie: [n, d] }, say: 'Jaka część pizzy została?', hint: { text: `Pizza ma ${d} równych części, a zostało ${n}. To ${n}/${d}.` } };
}
function order(l) {
  const a = ri(2, 12), b = ri(2, l + 3), c = ri(2, 9), t = pick(l <= 2 ? [0, 1] : [0, 1, 2]);
  if (t === 0) return num('kol', `${a} + ${b} × ${c}`, a + b * c, { wrong: [(a + b) * c, a + b + c], say: `${a} dodać ${b} razy ${c}`, hint: { text: `Najpierw mnożenie: ${b} × ${c} = ${b * c}. Potem ${a} + ${b * c} = ${a + b * c}.` } });
  if (t === 1) { const x = b * c + a; return num('kol', `${x} − ${b} × ${c}`, a, { wrong: [(x - b) * c, x - b - c], say: `${x} odjąć ${b} razy ${c}`, hint: { text: `Najpierw mnożenie: ${b} × ${c} = ${b * c}. Potem ${x} − ${b * c} = ${a}.` } }); }
  return num('kol', `(${a} + ${b}) × ${c}`, (a + b) * c, { wrong: [a + b * c, a * c + b], say: `nawias ${a} dodać ${b}, razy ${c}`, hint: { text: `Najpierw nawias: ${a} + ${b} = ${a + b}. Potem ${a + b} × ${c} = ${(a + b) * c}.` } });
}

// min/max: zakres poziomów trudności dla kolejnych klas (0–4); null = jeszcze nie w tej klasie
export const SKILLS = {
  licz: { name: 'Liczenie', gen: count, lv: [[1, 4], [3, 5], null, null, null], icon: 'f_jablko' },
  dod: { name: 'Dodawanie', gen: add, lv: [[1, 2], [2, 3], [3, 5], [4, 6], [5, 6]], icon: 'i_nauka' },
  ode: { name: 'Odejmowanie', gen: sub, lv: [[1, 2], [2, 3], [3, 5], [4, 6], [5, 6]], icon: 'f_ciastko' },
  por: { name: 'Porównywanie', gen: cmp, lv: [[1, 1], [1, 3], [3, 4], [4, 5], null], icon: 'f_ryba' },
  ksz: { name: 'Figury', gen: shape, lv: [[1, 1], [1, 2], [2, 3], [3, 4], [4, 5]], icon: 'i_gwiazda' },
  brak: { name: 'Ukryta liczba', gen: missing, lv: [null, [1, 2], [2, 4], [3, 5], [4, 5]], icon: 'hat_tophat' },
  ciag: { name: 'Ciągi liczb', gen: seq, lv: [null, [1, 2], [2, 3], [3, 4], [4, 5]], icon: 'i_klocki' },
  zegar: { name: 'Zegar', gen: clock, lv: [null, [1, 2], [2, 3], [3, 4], [4, 5]], icon: 'i_zegar' },
  kasa: { name: 'Pieniądze', gen: money, lv: [null, [1, 2], [2, 3], [3, 4], [4, 5]], icon: 't_moneta' },
  zad: { name: 'Zadania z treścią', gen: story, lv: [null, [1, 2], [2, 3], [3, 4], [4, 5]], icon: 'i_misje' },
  mno: { name: 'Mnożenie', gen: mul, lv: [null, null, [1, 2], [2, 4], [3, 5]], icon: 'f_winogrona' },
  dzi: { name: 'Dzielenie', gen: div, lv: [null, null, [1, 1], [2, 4], [3, 5]], icon: 'f_pizza' },
  ulam: { name: 'Ułamki', gen: frac, lv: [null, null, null, [1, 3], [2, 5]], icon: 'f_tort' },
  kol: { name: 'Kolejność działań', gen: order, lv: [null, null, null, [1, 2], [2, 5]], icon: 'i_rakieta' },
};
export const skillsFor = (grade) => Object.keys(SKILLS).filter((k) => SKILLS[k].lv[grade]);
const range = (id, grade) => SKILLS[id].lv[grade] || SKILLS[id].lv.find(Boolean);
export const levelOf = (st, id, grade) => { const [a, b] = range(id, grade); return Math.min(b, Math.max(a, st?.[id]?.lv ?? a)); };

// Pierwsza podpowiedź pokazuje sposób, ale zasłania sam wynik.
export function maskHint(t) { const a = String(t.answer).replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'), re = new RegExp(`(?<![\\d/:])${a}(?![\\d/:])`, 'g'), eq = t.hint.text.replace(new RegExp(`= ${a}(?![\\d/:])`, 'g'), '= ?'); if (/^[<=>]$/.test(t.answer) || t.skill === 'licz') return t.hint.text; if (eq !== t.hint.text) return eq; const m = [...t.hint.text.matchAll(re)].pop(); return m ? t.hint.text.slice(0, m.index) + '?' + t.hint.text.slice(m.index + m[0].length) : t.hint.text; }
export function makeTask(id, level, name) { const t = SKILLS[id].gen(level, name); t.level = level; return t; }
let last = '';
export function nextTask(st, grade, { only, name } = {}) {   // częściej wybiera to, co idzie słabiej
  const ids = only ? [only] : skillsFor(grade).filter((x) => x !== last), w = ids.map((k) => { const s = st?.[k]; return s && s.all > 3 ? 0.6 + 2.2 * (1 - s.ok / s.all) : 1.4; });
  let r = rnd() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < ids.length - 1) i++;
  const id = (last = ids[i]), [a, b] = range(id, grade), lv = Math.min(b, Math.max(a, Math.floor(levelOf(st, id, grade) + rnd() * 0.6)));
  return makeTask(id, lv, name);
}
export function record(st, id, good, grade, fast = false) {
  const s = (st[id] ??= { lv: range(id, grade)[0], ok: 0, all: 0 }), [a, b] = range(id, grade);
  s.all++; if (good) s.ok++; s.lv = Math.min(b + 0.4, Math.max(a, levelOf(st, id, grade) + (good ? (fast ? 0.16 : 0.1) : -0.22))); return s;
}
// krótkie działania do minigier
export function quick(st, grade, n = 4) { const ids = grade === 0 ? ['dod', 'ode'] : grade === 1 ? ['dod', 'ode', 'dod'] : ['dod', 'ode', 'mno', ...(grade > 2 ? ['mno', 'dzi'] : [])]; const id = pick(ids), t = makeTask(id, Math.floor(levelOf(st, id, grade))); t.choices = choices(t.answer, t.wrong, n); return t; }
