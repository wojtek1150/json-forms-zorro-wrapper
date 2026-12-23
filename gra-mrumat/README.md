# Mrumat

Gra na telefon i do przeglądarki: puszysty kotek albo ryś 3D, którym dziecko się opiekuje, a monety i doświadczenie zdobywa, rozwiązując zadania z matematyki (od zerówki do klasy 4 i wyżej).

## Uruchomienie

Gra to statyczne pliki, bez kroku budowania. Moduły ES wymagają serwera HTTP:

```bash
cd gra-mrumat
npm start     # http://localhost:8080
npm test      # testy zadań, ekonomii i zapisu
```

Three.js 0.186.1 i krój Fredoka wczytują się z CDN. Po wystawieniu przez HTTPS grę można dodać do ekranu głównego telefonu i uruchamiać bez internetu (`sw.js`).

## Układ plików

| Ścieżka | Co zawiera |
|---|---|
| `js/math.js` | generatory zadań, podpowiedzi, dobór trudności |
| `js/state.js`, `js/data.js` | potrzeby, poziomy, monety, misje, zapis; treść sklepu i odznak |
| `js/pet.js` | futro warstwowe, oczy, mimika i animacja proceduralna |
| `js/world.js` | pokoje, kamera, światło, cząsteczki, automatyczna jakość |
| `js/lekcja.js`, `js/gry.js`, `js/games/`, `js/kolorowanki.js` | lekcje i mapa, minigry, kolorowanki |
| `js/panele.js`, `js/ui.js`, `js/main.js` | sklep, szafa, panel rodzica, elementy interfejsu, start |
| `tools/blender/` | skrypty Blendera, z których powstają wszystkie modele, pokoje i ikony |

## Odtworzenie grafiki

```bash
cd gra-mrumat/tools/blender && mkdir -p /tmp/mrumat
pip install bpy==5.2.6 numpy scipy scikit-image pillow      # Python 3.13
python pet.py kotek /tmp/mrumat && python pet.py rys /tmp/mrumat
python items.py /tmp/mrumat && python ikony.py /tmp/mrumat
python pokoje.py salon /tmp/mrumat 1 64                     # także kuchnia, lazienka, sypialnia, ogrod
python pokoje.py sypialnia /tmp/mrumat 1 64 noc             # wersja nocna, także ogrod
cd .. && npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions
node pakuj.mjs /tmp/mrumat ../assets && cp /tmp/mrumat/*.webp /tmp/mrumat/ikony.json ../assets/
```

Modele trafiają do gry jako JSON z zakodowanym GLB, bo nie każdy hosting serwuje pliki `.glb`.
