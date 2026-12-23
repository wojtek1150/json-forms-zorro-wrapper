// Treść gry: przedmioty, jedzenie, ulepszenia, odznaki, misje.
export const WEAR = [
  ['hat_bow', 'Kokardka', 40, 1], ['hat_party', 'Czapeczka urodzinowa', 50, 1], ['nk_bell', 'Obroża z dzwoneczkiem', 45, 1], ['gl_round', 'Okrągłe okulary', 60, 1],
  ['hat_beanie', 'Czapka z pomponem', 80, 2], ['nk_bow', 'Muszka', 70, 2], ['hat_cap', 'Czapka z daszkiem', 90, 2], ['nk_bandana', 'Bandana w kropki', 85, 3],
  ['gl_heart', 'Okulary serduszka', 110, 3], ['nk_scarf', 'Ciepły szalik', 120, 3], ['hat_straw', 'Słomkowy kapelusz', 130, 4], ['bk_backpack', 'Plecak odkrywcy', 160, 4],
  ['hat_flowers', 'Wianek z kwiatów', 150, 4], ['gl_nerd', 'Okulary mądrali', 140, 5], ['hat_santa', 'Czapka Mikołaja', 150, 5], ['gl_star', 'Okulary gwiazdki', 170, 6],
  ['bk_cape', 'Peleryna bohatera', 220, 6], ['hat_tophat', 'Cylinder', 210, 7], ['gl_sun', 'Ciemne okulary', 200, 7], ['nk_medal', 'Złoty medal', 260, 8],
  ['hat_wizard', 'Kapelusz czarodzieja', 280, 8], ['bk_wings', 'Skrzydła anioła', 340, 9], ['hat_crown', 'Królewska korona', 420, 10], ['bk_jetpack', 'Plecak rakietowy', 480, 11], ['hat_astro', 'Hełm astronauty', 520, 12],
].map(([id, name, price, lv]) => ({ id, name, price, lv, slot: id.slice(0, id.indexOf('_')) }));
export const BONE = { hat: 'head', gl: 'head', nk: 'chest', bk: 'chest' };
export const SLOT = { hat: 'Głowa', gl: 'Okulary', nk: 'Szyja', bk: 'Plecy' };

export const FOOD = [ // id, nazwa, cena, sytość, radość, poziom
  ['f_jablko', 'Jabłko', 4, 14, 2, 1], ['f_mleko', 'Mleko', 5, 16, 4, 1], ['f_ryba', 'Rybka', 8, 26, 6, 1], ['f_marchewka', 'Marchewka', 4, 13, 1, 1], ['f_ciastko', 'Ciastko', 6, 10, 12, 1],
  ['f_banan', 'Banan', 5, 15, 3, 2], ['f_ser', 'Ser', 7, 20, 4, 2], ['f_brokul', 'Brokuł', 5, 22, 0, 2], ['f_winogrona', 'Winogrona', 7, 16, 6, 3], ['f_arbuz', 'Arbuz', 8, 18, 8, 3],
  ['f_pizza', 'Pizza', 12, 32, 12, 4], ['f_lody', 'Lody', 10, 10, 20, 4], ['f_sushi', 'Sushi', 15, 38, 12, 5], ['f_tort', 'Tort', 20, 34, 28, 6],
].map(([id, name, price, fill, fun, lv]) => ({ id, name, price, fill, fun, lv }));

export const UPGRADES = [
  { id: 'skarbonka', icon: 'i_skarbonka', name: 'Złota skarbonka', text: (l) => `+${l * 10}% monet za zadania`, base: 60 },
  { id: 'ksiega', icon: 'i_nauka', name: 'Mądra księga', text: (l) => `+${l * 10}% doświadczenia`, base: 60 },
  { id: 'magnes', icon: 'i_magnes', name: 'Magnes na monety', text: (l) => `+${l * 15}% monet w minigrach`, base: 80 },
  { id: 'serce', icon: 'i_serce', name: 'Dodatkowe serce', text: (l) => `+${l} ${l === 1 ? 'serce' : l < 5 ? 'serca' : 'serc'} w minigrach`, base: 120, max: 3 },
  { id: 'miska', icon: 'i_miska', name: 'Wielka miska', text: (l) => `głód rośnie ${l * 10}% wolniej`, base: 70 },
  { id: 'piana', icon: 'i_kapiel', name: 'Pachnąca piana', text: (l) => `futro brudzi się ${l * 12}% wolniej`, base: 70 },
  { id: 'lozko', icon: 'i_ksiezyc', name: 'Mięciutkie łóżko', text: (l) => `sen regeneruje ${l * 25}% szybciej`, base: 70 },
  { id: 'podpowiedz', icon: 't_kaczka', name: 'Kaczka podpowiadaczka', text: (l) => `${l + 1} podpowiedzi „pół na pół” w lekcji`, base: 90, max: 4 },
];
export const upPrice = (u, l) => Math.round((u.base * Math.pow(1.7, l)) / 5) * 5;

export const COAT_LIST = [['rudy', 0, 1], ['bury', 0, 1], ['sniezny', 0, 1], ['zloty', 0, 1], ['syberyj', 0, 1], ['czarny', 120, 2], ['karmel', 150, 3], ['rudyrys', 200, 4], ['malina', 350, 6], ['mietowy', 420, 8], ['kosmos', 600, 10]];
export const WALLS = [['Domyślna', '#ffffff', 0], ['Mięta', '#a9e8d0', 60], ['Błękit', '#a8d4ff', 60], ['Róż', '#ffb9cf', 60], ['Cytryna', '#fff08a', 80], ['Lawenda', '#d3bdff', 80], ['Koral', '#ff9d86', 100], ['Limonka', '#c5ef7c', 100]];

export const GAMES = [
  { id: 'bieg', name: 'Leśny bieg', text: 'Biegnij przez bramy z dobrym wynikiem', icon: 'p_drzewo', lv: 1, bg: '#4fae6a' },
  { id: 'rybki', name: 'Łowienie rybek', text: 'Złap rybkę z właściwą liczbą', icon: 'f_ryba', lv: 1, bg: '#2f8fd0' },
  { id: 'pary', name: 'Pary', text: 'Połącz działanie z wynikiem', icon: 'i_klocki', lv: 2, bg: '#ef6f8f' },
  { id: 'sklepik', name: 'Sklepik', text: 'Zapłać dokładnie tyle, ile trzeba', icon: 'i_sklep', lv: 3, bg: '#e79a2f' },
  { id: 'suma', name: 'Magiczna suma', text: 'Zaznacz liczby, które dają razem cel', icon: 'i_gwiazda', lv: 4, bg: '#7a63cf' },
  { id: 'chmurki', name: 'Skoki po chmurkach', text: 'Skacz wyżej po dobrych odpowiedziach', icon: 'p_chmura', lv: 5, bg: '#4bb3dc' },
  { id: 'zegar', name: 'Zegarmistrz', text: 'Ustaw wskazówki na podaną godzinę', icon: 'i_zegar', lv: 6, bg: '#f0803c' },
];

export const BADGES = [ // id, nazwa, opis, ikona, statystyka, próg
  ['z10', 'Pierwsze kroki', 'Rozwiąż 10 zadań', 'i_nauka', 'zadania', 10], ['z50', 'Mały matematyk', 'Rozwiąż 50 zadań', 'i_nauka', 'zadania', 50], ['z200', 'Mistrz liczb', 'Rozwiąż 200 zadań', 'i_puchar', 'zadania', 200], ['z1000', 'Legenda rachunków', 'Rozwiąż 1000 zadań', 'hat_crown', 'zadania', 1000],
  ['s5', 'Na fali', '5 dobrych odpowiedzi z rzędu', 'i_energia', 'seria', 5], ['s15', 'Nie do zatrzymania', '15 dobrych odpowiedzi z rzędu', 'i_rakieta', 'seria', 15], ['s30', 'Kometa', '30 dobrych odpowiedzi z rzędu', 'i_rakieta', 'seria', 30],
  ['k10', 'Kucharz', 'Nakarm zwierzaka 10 razy', 'i_miska', 'karmienie', 10], ['k50', 'Szef kuchni', 'Nakarm zwierzaka 50 razy', 'f_tort', 'karmienie', 50], ['m5', 'Czyścioszek', 'Wykąp zwierzaka 5 razy', 'i_kapiel', 'kapiele', 5], ['g100', 'Mistrz głaskania', 'Pogłaszcz 100 razy', 'i_serce', 'glaski', 100], ['n5', 'Słodkie sny', 'Utul do snu 5 razy', 'i_ksiezyc', 'sny', 5],
  ['r5', 'Gracz', 'Zagraj w 5 minigier', 'i_gry', 'gry', 5], ['r40', 'Superbohater gier', 'Zagraj w 40 minigier', 'i_gry', 'gry', 40], ['b500', 'Leśny biegacz', 'Przebiegnij 500 metrów w jednym biegu', 'p_drzewo', 'bieg', 500], ['c1', 'Artysta', 'Pokoloruj pierwszy obrazek', 'i_kolory', 'obrazki', 1], ['c6', 'Galeria sztuki', 'Pokoloruj 6 obrazków', 'i_galeria', 'obrazki', 6],
  ['u5', 'Modniś', 'Zbierz 5 ubranek', 'i_szafa', 'ubrania', 5], ['u15', 'Wielka garderoba', 'Zbierz 15 ubranek', 'hat_wizard', 'ubrania', 15], ['d3', 'Przyjaciel', 'Graj 3 dni z rzędu', 'i_prezent', 'dni', 3], ['d7', 'Najlepszy przyjaciel', 'Graj 7 dni z rzędu', 'i_prezent', 'dni', 7], ['e10', 'Wynalazca', 'Kup 10 ulepszeń', 'i_magnes', 'ulepszenia', 10],
].map(([id, name, text, icon, stat, goal]) => ({ id, name, text, icon, stat, goal, coins: 15 + Math.min(100, Math.round(goal / 4) * 5) }));

export const QUESTS = [
  ['zadania', 10, 'Rozwiąż 10 zadań', 'i_nauka', 30], ['zadania', 20, 'Rozwiąż 20 zadań', 'i_nauka', 50], ['karmienie', 3, 'Nakarm zwierzaka 3 razy', 'i_miska', 20], ['kapiele', 1, 'Zrób kąpiel z pianą', 'i_kapiel', 20], ['gry', 2, 'Zagraj w 2 minigry', 'i_gry', 25],
  ['glaski', 10, 'Pogłaszcz futerko 10 razy', 'i_serce', 15], ['obrazki', 1, 'Pokoloruj obrazek', 'i_kolory', 35], ['pilka', 5, 'Kopnij piłkę 5 razy w ogrodzie', 't_pilka', 15], ['sny', 1, 'Utul zwierzaka do snu', 'i_ksiezyc', 20], ['bezblednie', 1, 'Zrób lekcję bez pomyłki', 'i_puchar', 45],
].map(([stat, goal, text, icon, coins]) => ({ stat, goal, text, icon, coins }));
