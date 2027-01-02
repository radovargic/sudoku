# Sudoku bez hádania

Hrať online: **https://radovargic.github.io/sudoku/**

Statická hra (HTML + CSS + JS, bez buildu a závislostí) v štýle Mínolovky bez hádania.
Stačí otvoriť `index.html` v prehliadači.
Rozhranie je v angličtine (predvolené) a v slovenčine, prepína sa vpravo hore, na telefóne v ponuke ⋯.

## Aplikácia na iPhone / Android (PWA)

1. **iPhone:** otvor hru v **Safari**, ťukni na **⋯** vedľa adresy → **Zdieľať** → **Pridať na plochu** (na staršom iOS je ikona Zdieľať v dolnej lište).
2. **Android:** v Chrome ťukni na **Inštalovať** v pruhu nad hrou, alebo menu ⋮ → **Inštalovať aplikáciu**.

Po prvom otvorení funguje aj **offline**.
Aktualizácia sa stiahne na pozadí a prejaví sa pri ďalšom spustení; verzia je vpravo hore pod prepínačom jazyka, na telefóne v ponuke ⋯.

Na telefóne sa celá hra zmestí na jednu obrazovku (na výšku aj na šírku) a nápoveda sa otvorí ako karta cez číselník.
Podmienky pre telefón sú na dvoch miestach: `PHONE` a `LAND` v `app.js` a dve `@media` na konci `style.css`.

## Aplikácia pre macOS

Natívne okno (Swift + WKWebView) s tou istou aplikáciou, bez internetu, pre macOS 12 a novší (Apple Silicon aj Intel).
Hotové DMG je v [Releases](../../releases/latest); postup pri prvom spustení je v ňom v `PRECITAJ_MA.txt`.
Zostavenie: `macos/build_dmg.sh` (nastavenia v `macos/app.conf`, potrebuje Xcode Command Line Tools).

## Súbory

- `solver.js` – riešič, generátor, nápoveda a kód Workera (jedna funkcia `SudokuEngineFactory`).
- `app.js` – rozhranie hry.
- `index.html`, `style.css` – stránka a vzhľad.
- `manifest.webmanifest`, `sw.js`, `icons/` – inštalácia ako aplikácia (PWA) a offline režim.
- `test.js` – testy: `node test.js [počet_seedov] [obtiažnosť …]`.

Pri vydaní zvýš `?v=` v `index.html`, `APP_VERSION`/`APP_DATE` v `app.js` a `VERSION` (a zoznam `ASSETS`) v `sw.js`.

## Obtiažnosti

| Obtiažnosť | Úroveň | Čo zadanie potrebuje |
|---|---|---|
| Ľahké, Stredné | 1 | jediné miesto, jediná možnosť (40 / 30 zadaných čísel) |
| Ťažké | 2 | uzamknutí kandidáti, dvojice |
| Expert | 3 | trojice, štvorica, X-Wing |
| Majster | 4 | mrakodrap, XY-Wing, XYZ-Wing, Swordfish |

Generátor odoberá čísla stredovo súmerne, kým sa zadanie dá vyriešiť dovolenými technikami.
Prijme ho, len ak najvyššiu úroveň naozaj potrebuje; od úrovne 2 vyberá najťažšie z troch.

## Tip alebo úvaha

Rozpoznávanie tipov je predvolene vypnuté, zapína sa v nastaveniach.
Správne číslo, ktoré sa pri doplnení ešte nedalo odvodiť technikami danej obtiažnosti, sa zobrazí fialovo s otáznikom.
Riešič (`knowledge`, `certain`) vyškrtá kandidátov bez dopĺňania ďalších čísel a overí, či je číslo v políčku isté.
Nesprávne číslo má otáznik, ak sa ešte nedalo vylúčiť (nesprávny tip), inak bodku.

## Kandidáti a poznámky

Kandidáti (`S.notes` pri zapnutom `S.cand`) sa vždy počítajú z plochy, preškrtnutia hráča a nápovedy sú samostatná vrstva `S.cut`.
Vypnutie a zapnutie kandidátov vrstvu nemení; zruší ju až Reštart, alebo pre jedno políčko Zmazať.
Pri vypnutých kandidátoch sú v `S.notes` vlastné čísla ceruzkou.

## Značka a ťahanie

Žltá značka je vrstva `S.mark` nad políčkom bez čísla: doplnené číslo nahradí, na zadané sa dať nedá.
Zruší ju Zmazať alebo zápis čísla; kandidáti pod ňou ostanú.
Čísla, Značka a Zmazať sa dajú z číselníka potiahnuť na políčko (udalosti `pointer*` v `app.js`).
Pri dotyku sa prvok nesie nad prstom a platí políčko pod ním.

## História na tomto zariadení

Dohraté hry sú len v prehliadači (`localStorage`, kľúč `sdk-history`), nikam sa neposielajú; web, aplikácia na ploche telefónu a aplikácia pre macOS majú každá svoju.
Do rebríčka, najlepšieho času a priemeru sa rátajú len hry bez nápovedy a bez ukázaného riešenia, a len prvé hranie zadania (`counted` v `app.js`).
Reštart počas hry čas nenuluje. Chyby a Späť čas nevyradia, počet chýb sa zapíše k hre.
Uchováva sa najviac 2000 hier, najlepšie časy sa nemažú.

## Kód zadania

Kód ako `40KA-AB93` obsahuje obtiažnosť, číslo pre generátor a kontrolný znak (`codeOf`, `parseCode`).
Rovnaký kód dá všade to isté zadanie, kým sa nezmení generátor.
Po zmene generátora, obtiažností alebo techník treba zvýšiť `GEN` v `solver.js`; upozorní na to test.
