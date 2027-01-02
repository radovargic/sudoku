/* Sudoku bez hádania / Sudoku without guessing — používateľské rozhranie. */
(function () {
  'use strict';

  // Verzia aplikácie: pri vydaní zvýš spolu s ?v= v index.html a VERSION v sw.js.
  const APP_VERSION = 'v38', APP_DATE = '2027-01-02';

  const E = SudokuEngineFactory();
  const $ = (id) => document.getElementById(id);

  // ================================================================ texty (EN / SK)
  const and = (a, w) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + w + ' ' + a[a.length - 1];

  // ikona Zdieľať v iOS (štvorec so šípkou hore)
  const SHARE_ICO = '<svg class="share-ico" viewBox="0 0 20 24" aria-hidden="true"><path d="M10 2v13M5.5 6.5 10 2l4.5 4.5M6.5 10H4v12h12V10h-2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // Riadky sa označujú písmenami zdola nahor: A je najspodnejší.
  const rowName = (r, N) => String.fromCharCode(64 + N - r);

  // v aplikácii pre macOS sa otvorí v prehliadači
  const PRIVACY = (/^http/.test(location.protocol) ? '' : 'https://radovargic.github.io/sudoku/') + 'privacy.html';

  const T = {
    sk: {
      docTitle: 'Sudoku bez hádania', title2: 'bez hádania',
      subtitle: 'Každé zadanie má práve jedno riešenie a dá sa vyriešiť čistou logikou.',
      settings: 'Nastavenia hry', difficulty: 'Obtiažnosť',
      dEasy: 'Ľahké', dMedium: 'Stredné', dHard: 'Ťažké – dvojice',
      dExpert: 'Expert – trojice, X-Wing', dMaster: 'Majster – krídla a reťaze',
      names: { easy: 'Ľahké', medium: 'Stredné', hard: 'Ťažké', expert: 'Expert', master: 'Majster' },
      newGame: 'Nová hra', newGameTitle: 'Nové náhodné sudoku (N)',
      hint: 'Nápoveda', hintTitle: 'Vysvetlí ďalší logický krok, druhé stlačenie ho skryje (H)',
      more: 'Ďalšie možnosti', helpBtn: 'Návod',
      restart: 'Reštart', restartTitle: 'Vymazať všetko, čo ste doplnili',
      solve: 'Vyriešiť', solveTitle: 'Doplniť celé riešenie',
      notes: 'Poznámky', notesTitle: 'Preškrtávať kandidátov; bez nich písať vlastné čísla ceruzkou (P)',
      cand: 'Kandidáti', candTitle: 'Zobraziť všetkých možných kandidátov, druhý raz ich skryť; vaše preškrtnutia ostanú (K)',
      undo: 'Späť', undoTitle: 'Vrátiť posledný ťah (Z)', redo: 'Znova', redoTitle: 'Zopakovať vrátený ťah (Y)',
      erase: 'Zmazať', eraseTitle: 'Zmazať políčko (Backspace)',
      mark: 'Značka', markTitle: 'Žltá značka na políčko (M)', marked: 'so značkou', markCount: 'na ploche',
      stMark: 'Značka: klik políčko označí, druhý klik značku zruší.',
      cellsLeft: 'Zostáva doplniť', time: 'Čas', boardLabel: 'Hracia plocha', emptyCell: 'prázdne',
      code: 'Kód', codeTitle: 'Kód tohto zadania; kto ho zadá, dostane to isté sudoku', codeMine: 'Kód tohto zadania', copy: 'Kopírovať', copied: 'Skopírované',
      copyManual: 'Kód je označený, skopírujte ho.', codeOther: 'Zadať kód od niekoho iného', open: 'Otvoriť',
      codeNone: 'Táto hra vznikla v staršej verzii a kód nemá. Dostane ho každá nová hra.',
      codeBad: 'Tento kód neplatí. Skontrolujte, či v ňom nie je preklep.', codeSame: 'Toto zadanie práve hráte.',
      confirmCode: (n) => `Rozohraná hra (${n}) sa zahodí. Otvoriť zadanie z kódu?`,
      genTitle: 'Hľadám čo najťažšie zadanie…', prog: (p) => `Preskúmané zadania: ${p.tries}, vyhovujúce: ${p.found} z ${p.pool}`,
      confirmNew: 'Rozohraná hra sa zahodí. Začať novú?', keepPlaying: 'Hrať ďalej',
      apply: 'Použiť krok', applyTitle: 'Urobiť tento krok za mňa (Enter)', close: 'Zavrieť',
      optTitle: 'Nastavenia', optFast: 'Rýchle ovládanie (klik na políčko zapíše zvolené číslo)', optRelated: 'Zvýrazniť riadok, stĺpec a štvorec', optSame: 'Zvýrazniť rovnaké čísla',
      optErrors: 'Zvýrazniť chyby', optGuess: 'Rozpoznávať tipy (uhádnuté čísla)', optAuto: 'Po doplnení čísla vyškrtnúť kandidátov',
      optCounts: 'Počty zostávajúcich čísel na číselníku', optSure: 'Aj koľko z nich sa dá hneď určiť (napr. 2/3)',
      sureTitle: (n, m) => `Zostáva doplniť: ${m}, z toho sa dá hneď určiť: ${n}`, optTimer: 'Zobraziť čas',
      statsTitle: 'Náročnosť zadania',
      stStart: 'Vyberte políčko a doplňte číslo.',
      stFast: 'Zvoľte číslo a klikajte na políčka, alebo ho potiahnite.', stWipe: 'Mazanie: klikajte na políčka, ktoré chcete vyprázdniť.',
      stNote: 'Poznámky: čísla sa zapisujú ako kandidáti.', stCut: 'Poznámky: klik kandidáta preškrtne, druhý ho vráti.', crossed: 'preškrtnutí',
      stGuess: 'Správne, ale v tejto chvíli sa to ešte nedalo odvodiť. Bol to tip.', tip: 'tip',
      stBadGuess: 'Nesprávne, ale v tejto chvíli sa to ešte nedalo vedieť. Bol to tip.',
      stBadKnown: 'Nesprávne. Čo patrí do tohto políčka, sa už dalo odvodiť.',
      stBadRuled: 'Nesprávne. Toto číslo sa tu už dalo vylúčiť.',
      stFull: 'Mriežka je plná, ale niečo v nej nesedí.',
      stSolved: 'Riešenie je doplnené. Tlačidlom Späť sa vrátite do hry.',
      stWon: (p) => `Vyriešené za ${p.t}` + (p.hints ? `, nápovedy: ${p.hints}` : ' bez nápovedy') + (p.tips ? `, tipy: ${p.tips}` : '') + '! 🎉',
      errGen: 'Zadanie sa nepodarilo vytvoriť. Skúste to znova.',
      stats: (p) => `Zadaných čísel: <b>${p.clues}</b> · najťažšia potrebná technika má úroveň <b>${p.level}</b> · skóre náročnosti <b>${p.score}</b><br>Jeden z postupov riešenia: ${p.list}`,
      techs: {
        fullHouse: 'posledné voľné políčko', hiddenSingle: 'jediné miesto', nakedSingle: 'jediná možnosť',
        pointing: 'ukazujúca dvojica', claiming: 'uzamknutí kandidáti', nakedPair: 'odkrytá dvojica', hiddenPair: 'skrytá dvojica',
        nakedTriple: 'odkrytá trojica', hiddenTriple: 'skrytá trojica', nakedQuad: 'odkrytá štvorica', xWing: 'X-Wing',
        skyscraper: 'mrakodrap', xyWing: 'XY-Wing', xyzWing: 'XYZ-Wing', swordfish: 'Swordfish',
      },
      levelLabel: (l, t) => `Úroveň ${l}: ${t}`,
      hintNone: 'Ďalší krok sa nepodarilo nájsť.',
      hintFor: (d) => `Nápoveda pre číslo ${d}`,
      hintBoxes: (d, n) => (n === 1 ? `Číslo ${d} sa dá hneď určiť v zelenom štvorci.` : `Číslo ${d} sa dá hneď určiť v zelených štvorcoch (${n}).`) +
        ` Skúste ho nájsť sami. Ak to nestačí, kliknite na ${n === 1 ? 'zelený' : 'niektorý zelený'} štvorec: ukáže sa presné miesto aj dôvod.`,
      hintDots: ['', 'vidno to priamo v štvorci', 'treba pozrieť aj riadok, stĺpec alebo ostatné čísla políčka',
        'stačia najviac dve ľahšie vyškrtnutia', 'treba dlhšie alebo náročnejšie vyškrtávanie'],
      hintNoCand: 'Zelený štítok: kandidátov nepotrebujete', hintCand: 'Oranžový štítok: treba kandidátov a ich vyškrtávanie',
      hintNoBox: (d) => `Číslo ${d} sa zatiaľ nikam nedá s istotou doplniť. Zvoľte iné číslo, alebo voľbu zrušte (Esc) a nápoveda nájde ktorýkoľvek ďalší krok.`,
      hintDone: (d) => `Číslo ${d} je už doplnené všade. Zvoľte iné číslo.`,
      hintEarlier: 'Vychádza sa aj z toho, čo sa dalo vyškrtnúť už v predošlých ťahoch.', hintThen: 'Potom: ',
      hintLong: (n) => `… Toto číslo si vyžaduje spolu ${n} vyškrtnutí, tu sú prvé tri. Ďalej vás krok po kroku prevedie nápoveda bez zvoleného čísla.`,
      hintWrong: (n) => n === 1 ? 'Zvýraznené číslo je nesprávne. Najprv ho treba zmazať.' : `Zvýraznené čísla (${n}) sú nesprávne. Najprv ich treba zmazať.`,
      hintMissing: 'Vo zvýraznenom políčku je správne číslo preškrtnuté alebo medzi kandidátmi chýba. Treba doň kandidátov vrátiť.',
      hintFix: 'Oprava',
      hintText(s, N) {
        const inU = (u) => u < N ? `v riadku ${rowName(u, N)}` : u < 2 * N ? `v stĺpci ${u - N + 1}` : `vo štvorci ${u - 2 * N + 1}`;
        const ofU = (u) => u < N ? `riadku ${rowName(u, N)}` : u < 2 * N ? `stĺpca ${u - N + 1}` : `štvorca ${u - 2 * N + 1}`;
        const d = s.ds[0], ds = and(s.ds, 'a'), W = (u) => { const x = inU(u); return x[0].toUpperCase() + x.slice(1); };
        const n = s.src.length, slovo = ['', '', 'dve', 'tri', 'štyri'][n];
        const at = s.place && `Riadok ${rowName(Math.floor(s.place.c / N), N)}, stĺpec ${s.place.c % N + 1}: patrí sem ${s.place.d}. `;
        const riadky = s.units[0] < N ? ['riadkoch', 'stĺpcoch', 'stĺpcov'] : ['stĺpcoch', 'riadkoch', 'riadkov'];
        switch (s.tech) {
          case 'fullHouse': return at + `${W(s.units[0])} je to posledné voľné políčko.`;
          case 'hiddenSingle': return at + `${W(s.units[0])} je to jediné miesto, kde môže byť ${s.place.d}; ostatné voľné políčka ho už vylučujú.`;
          case 'nakedSingle': return at + 'Všetky ostatné čísla sú v tomto políčku vylúčené.';
          case 'pointing': return `${W(s.units[0])} môže byť ${d} len na zvýraznených miestach a tie ležia všetky ${inU(s.units[1])}. Z ostatných políčok ${ofU(s.units[1])} sa preto ${d} dá vyškrtnúť.`;
          case 'claiming': return `${W(s.units[0])} môže byť ${d} len na zvýraznených miestach a tie ležia všetky ${inU(s.units[1])}. Z ostatných políčok ${ofU(s.units[1])} sa preto ${d} dá vyškrtnúť.`;
          case 'nakedPair': case 'nakedTriple': case 'nakedQuad':
            return `${W(s.units[0])} majú ${slovo} zvýraznené políčka spolu len kandidátov ${ds}. Tieto čísla teda patria práve do nich a z políčok, ktoré ich všetky vidia, sa dajú vyškrtnúť.`;
          case 'hiddenPair': case 'hiddenTriple':
            return `${W(s.units[0])} sa čísla ${ds} zmestia už len do zvýraznených políčok (${n}). Nič iné v nich preto byť nemôže.`;
          case 'xWing': case 'swordfish':
            return `V ${s.units.length / 2 === 2 ? 'dvoch' : 'troch'} ${riadky[0]} môže byť ${d} len na zvýraznených miestach a tie ležia v rovnakom počte ${riadky[2]}. Tieto miesta teda číslo ${d} v daných ${riadky[1]} obsadia a z ich ostatných políčok sa dá vyškrtnúť.`;
          case 'skyscraper':
            return `V dvoch ${riadky[0]} sú pre ${d} len po dve miesta a jedno z nich majú ${s.units[0] < N ? 'v spoločnom stĺpci' : 'v spoločnom riadku'}, kde môže byť ${d} iba raz. Aspoň na jednom z voľných koncov preto ${d} je a políčko, ktoré vidí oba konce, ho mať nemôže.`;
          case 'xyWing': case 'xyzWing':
            return `Nech je v strednom zvýraznenom políčku čokoľvek z jeho kandidátov, ${d} vždy skončí v niektorom zo zvýraznených políčok. Políčko, ktoré vidí ${s.tech === 'xyWing' ? 'obe krídla' : 'všetky tri'}, preto ${d} mať nemôže.`;
        }
        return '';
      },
      help: `<h2>Pravidlá</h2>
        <p>Doplňte čísla 1 až 9 tak, aby sa v žiadnom riadku, stĺpci ani vyznačenom štvorci neopakovali.</p>
        <h2>Ovládanie</h2><ul>
        <li><b>Rýchle ovládanie</b> – zvoľte číslo na číselníku a klikajte na políčka. Do prázdneho sa číslo zapíše, vyplnené sa klikom vyprázdni. So zvoleným <b>Zmazať</b> sa políčka len vyprázdňujú.</li>
        <li>Klik na číslo na ploche zvolí toto číslo. Druhý klik na zvolené číslo na číselníku voľbu zruší a kliky na prázdne políčka potom nič nezapisujú, iba ich označia.</li>
        <li><b>Ťahanie</b> – číslo, <b>Značku</b> aj <b>Zmazať</b> môžete na políčko potiahnuť. Potiahnuté číslo prepíše aj číslo, ktoré ste tam doplnili. Na dotykovej obrazovke platí políčko pod neseným číslom, nie pod prstom.</li>
        <li><b>Značka</b> (žltý kláves, <b>M</b>) – priehľadná žltá vrstva nad políčkom. Nahradí aj číslo, ktoré ste doplnili; zadané čísla sa označiť nedajú. Zruší ju <b>Zmazať</b> alebo zapísanie čísla. Malé číslo na žltom klávese je počet značiek na ploche.</li>
        <li>V nastaveniach sa dá rýchle ovládanie vypnúť: najprv sa označí políčko a potom sa zvolí číslo.</li>
        <li><b>Šípky</b> – výber políčka, <b>1–9</b> – číslo, <b>Backspace</b> – zmazať. Funguje aj slovenská klávesnica bez Shiftu.</li>
        <li><b>Shift + číslo</b> alebo režim <b>Poznámky</b> (<b>P</b>) – pri zapnutých kandidátoch zvolené číslo v políčku preškrtne, druhý raz ho vráti. Bez nich si takto píšete vlastné čísla ceruzkou.</li>
        <li><b>K</b> – zobraziť alebo skryť všetkých kandidátov. Vaše preškrtnutia sú samostatná vrstva: ostanú, aj keď kandidátov vypnete a zapnete alebo doplníte a zmažete číslo. <b>Zmazať</b> na prázdnom políčku jeho preškrtnutia zruší, <b>Reštart</b> zruší všetky.</li>
        <li><b>Z</b> / <b>Y</b> – späť a znova, <b>H</b> – nápoveda, <b>Enter</b> – použiť krok nápovedy, <b>N</b> – nová hra.</li>
        <li><b>Nápoveda so zvoleným číslom</b> radí len s ním: najprv zelenou ukáže štvorce, kde sa dá hneď určiť (bodky značia náročnosť; zelený štítok = netreba kandidátov, oranžový = treba ich vyškrtávať), a po kliknutí na štvorec presné miesto aj dôvod.</li>
        <li><b>2/3</b> v rohu čísla na číselníku: zostáva doplniť tri a dve z nich sa dajú s istotou určiť už teraz, bez zapisovania iných čísel.</li>
        <li><b>Rozpoznávanie tipov</b> sa zapína v nastaveniach. <b>Fialové číslo s otáznikom</b> je potom tip: je správne, ale keď ste ho doplnili, technikami tejto obtiažnosti sa ešte odvodiť nedalo. <b>Červené s otáznikom</b> je nesprávny tip: nedalo sa ešte vedieť, že tam nepatrí. <b>Červené s bodkou</b> je chyba, ktorej sa už dalo vyhnúť.</li>
        <li><b>Kód</b> pod názvom obtiažnosti (napr. 40KA-AB93) označuje zadanie. Kto ho zadá cez tlačidlo <b>Kód</b>, dostane presne to isté sudoku.</li>
        <li><b>História</b> – dohraté hry na tomto zariadení, rebríček časov s dátumom, najlepší a priemerný čas v každej obtiažnosti. Poradie sa počíta len z hier bez nápovedy a z prvého hrania zadania. Chyby a Späť čas nevyradia, chyby sa len zapíšu k hre. História sa nikam neposiela.</li>
        <li><b>Zdieľaný rebríček</b> – v Histórii, časy hráčov z celého internetu. Pozerať si ho môže každý. Svoje najlepšie časy, najviac 10 v každej obtiažnosti, tam pridáte tlačidlom <b>Zverejniť čas</b> po prihlásení cez Google; uvidí sa len prezývka, čas a dátum. Kedykoľvek ich môžete zmazať. <a href="${PRIVACY}#sk" target="_blank" rel="noopener">Ochrana súkromia</a></li>
        <li>Každá obtiažnosť si pamätá svoju rozohranú hru.</li></ul>
        <h2>Obtiažnosti</h2><ul>
        <li><b>Ľahké, Stredné</b> – stačí hľadať jediné miesto pre číslo alebo jediné možné číslo pre políčko. Líšia sa počtom zadaných čísel: približne 40 a približne 30.</li>
        <li><b>Ťažké</b> – treba aspoň raz vyškrtnúť kandidátov cez dvojicu alebo uzamknutých kandidátov.</li>
        <li><b>Expert</b> – treba aspoň raz trojicu, štvoricu alebo X-Wing.</li>
        <li><b>Majster</b> – treba aspoň raz mrakodrap, XY-Wing, XYZ-Wing alebo Swordfish.</li></ul>`,
      installSafari: `<b>Nainštalujte si hru ako aplikáciu:</b> ťuknite na <b>⋯</b> vedľa adresy → <b>Zdieľať</b> → <b>Pridať na plochu</b>.
        <span class="install-sub">Starší iOS: ikona Zdieľať ${SHARE_ICO} v dolnej lište → Pridať na plochu.</span>`,
      installOther: `<b>Nainštalujte si hru ako aplikáciu:</b> ťuknite na Zdieľať ${SHARE_ICO} v adresnom riadku → <b>Pridať na plochu</b>.`,
      installAndroid: '<b>Nainštalujte si hru ako aplikáciu.</b> Potom funguje aj bez internetu.', install: 'Inštalovať',
      hist: 'História', histTitle: 'Dohraté hry a najlepšie časy na tomto zariadení', histHead: 'História na tomto zariadení',
      histRule: 'Do rebríčka, najlepšieho času a priemeru sa rátajú hry bez nápovedy, hrané prvý raz.',
      histDiff: 'Obtiažnosť', histGames: 'Vyriešené', histBest: 'Najlepší', histAvg: 'Priemer', histTop: 'Rebríček', histAll: 'Všetky hry',
      histNoTop: 'V rebríčku tejto obtiažnosti zatiaľ nie je žiadny čas.',
      histEmpty: 'V tejto obtiažnosti zatiaľ nie je žiadna dohratá hra.', histOld: 'staršia hra',
      histClear: 'Vymazať históriu', histSure: 'Vymazať celú históriu vo všetkých obtiažnostiach? Nedá sa to vrátiť.', histYes: 'Vymazať', histNo: 'Nechať',
      histClean: 'bez nápovedy', histHints: (n) => `nápovedy: ${n}`, histErrs: (n) => `chyby: ${n}`, histReplay: 'opakované zadanie', histShown: 'riešenie ukázané',
      wonIn: (x) => `Vyriešené za ${x}`,
      resFirst: 'Prvý čas v tejto obtiažnosti', resFirstSub: 'Ďalšie hry sa budú porovnávať s ním.',
      resBest: 'Nový najlepší čas! 🏆', resBestSub: (p) => `Doterajší najlepší: ${p.old}, zlepšenie o ${p.by}.`,
      resTie: 'Vyrovnaný najlepší čas! 🏆', resRank: (p) => `${p.rank}. najlepší čas z ${p.n}`,
      resSub: (p) => `Najlepší: ${p.best} (chýbalo ${p.by}). Priemer: ${p.avg}.`, resAvg: (p) => `Priemer: ${p.avg}.`,
      resHints: (n) => `Nápovedy: ${n}, preto sa čas neráta do poradia.`, resReplay: 'Toto zadanie ste tu už mali, preto sa čas neráta do poradia.',
      resBestIs: (p) => `Najlepší čas: ${p.best}. Priemer: ${p.avg}.`,
      onTab: 'Zdieľaný', onHead: 'Zdieľaný rebríček', onRule: 'Najlepšie časy hráčov, ktorí ich zverejnili. Každý má v obtiažnosti najviac 10 časov.',
      onLoading: 'Načítavam…', onEmpty: 'Zatiaľ tu nie je žiadny čas. Buďte prvý.', onRetry: 'Skúsiť znova', onYou: 'vy',
      onPub: 'Zverejniť čas', onPubT: (x) => `Zverejniť môj čas ${x}`, onName: 'Prezývka (najviac 20 znakov)', onSave: 'Uložiť', onCancel: 'Zrušiť', onSend: 'Zverejniť', onGoogle: 'Prihlásiť sa cez Google a zverejniť',
      onInfo: (x) => `Každý uvidí prezývku, čas ${x} a dátum. E-mail sa nezverejní.`, onRenInfo: 'Prezývka sa zmení pri všetkých vašich časoch.', onPrivacy: 'Ochrana súkromia',
      onAs: 'Hráte ako', onRename: 'Zmeniť prezývku', onOut: 'Odhlásiť', onDel: 'Zmazať moje záznamy', onDelSure: 'Zmazať všetky vaše zverejnené časy, prezývku aj účet v tejto hre? Nedá sa to vrátiť.',
      onDone: 'Čas je zverejnený.', onFull: 'Zverejnených už máte 10 lepších časov, preto zostávajú.', onDup: 'Tento čas už máte zverejnený.', onRenamed: 'Prezývka je zmenená.', onDeleted: 'Vaše záznamy a účet v hre sú zmazané.', onWork: 'Čakajte…',
      onErr: { net: 'Rebríček sa teraz nedá načítať. Skontrolujte pripojenie na internet.', denied: 'Rebríček požiadavku neprijal, hra je asi v staršej verzii. Zavrite ju a otvorte znova, v aplikácii pre Mac nainštalujte najnovšiu verziu.', config: 'Zdieľaný rebríček ešte nie je nastavený.', signin: 'Prihlásenie vypršalo, prihláste sa znova.',
        old: 'Časy a prezývka sú zmazané. Na zmazanie účtu sa treba ešte raz prihlásiť.', name: 'Zadajte prezývku, najviac 20 znakov a bez znaku @.', cancel: 'Prihlásenie ste zrušili, nič sa nezverejnilo.', other: 'Nepodarilo sa to. Skúste to neskôr.' },
      verApp: 'aplikácia', verWeb: 'web', num: (x) => x.toFixed(1).replace('.', ','), row: 'riadok', col: 'stĺpec',
    },

    en: {
      docTitle: 'Sudoku — No Guessing', title2: 'without guessing',
      subtitle: 'Every puzzle has exactly one solution and can be solved by pure logic.',
      settings: 'Game settings', difficulty: 'Difficulty',
      dEasy: 'Easy', dMedium: 'Medium', dHard: 'Hard – pairs',
      dExpert: 'Expert – triples, X-Wing', dMaster: 'Master – wings and chains',
      names: { easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert', master: 'Master' },
      newGame: 'New game', newGameTitle: 'New random sudoku (N)',
      hint: 'Hint', hintTitle: 'Explains the next logical step, press again to hide it (H)',
      more: 'More options', helpBtn: 'How to play',
      restart: 'Restart', restartTitle: 'Clear everything you filled in',
      solve: 'Solve', solveTitle: 'Fill in the whole solution',
      notes: 'Notes', notesTitle: 'Cross out candidates; without them, write your own pencil marks (P)',
      cand: 'Candidates', candTitle: 'Show all possible candidates, press again to hide them; what you crossed out is kept (K)',
      undo: 'Undo', undoTitle: 'Take back the last move (Z)', redo: 'Redo', redoTitle: 'Repeat the undone move (Y)',
      erase: 'Erase', eraseTitle: 'Clear the cell (Backspace)',
      mark: 'Mark', markTitle: 'Yellow mark on a cell (M)', marked: 'marked', markCount: 'on the board',
      stMark: 'Mark: a click marks a cell, another removes the mark.',
      cellsLeft: 'Cells left', time: 'Time', boardLabel: 'Game board', emptyCell: 'empty',
      code: 'Code', codeTitle: 'The code of this puzzle; anyone who enters it gets the same sudoku', codeMine: 'Code of this puzzle', copy: 'Copy', copied: 'Copied',
      copyManual: 'The code is selected, copy it.', codeOther: 'Enter a code from someone else', open: 'Open',
      codeNone: 'This game comes from an older version and has no code. Every new game gets one.',
      codeBad: 'This code is not valid. Please check it for typos.', codeSame: 'You are already playing this puzzle.',
      confirmCode: (n) => `Your current game (${n}) will be discarded. Open the puzzle from the code?`,
      genTitle: 'Looking for the hardest puzzle…', prog: (p) => `Puzzles examined: ${p.tries}, matching: ${p.found} of ${p.pool}`,
      confirmNew: 'Your current game will be discarded. Start a new one?', keepPlaying: 'Keep playing',
      apply: 'Apply step', applyTitle: 'Do this step for me (Enter)', close: 'Close',
      optTitle: 'Settings', optFast: 'Fast input (clicking a cell writes the chosen number)', optRelated: 'Highlight row, column and box', optSame: 'Highlight equal numbers',
      optErrors: 'Highlight mistakes', optGuess: 'Detect guessed numbers', optAuto: 'Remove candidates after placing a number',
      optCounts: 'Remaining counts on the keypad', optSure: 'Also how many can be deduced right now (e.g. 2/3)',
      sureTitle: (n, m) => `Left to place: ${m}, can be deduced right now: ${n}`, optTimer: 'Show time',
      statsTitle: 'Puzzle difficulty',
      stStart: 'Select a cell and enter a number.',
      stFast: 'Choose a number and click cells, or drag it.', stWipe: 'Erasing: click the cells you want to clear.',
      stNote: 'Notes: numbers are written as candidates.', stCut: 'Notes: a click crosses a candidate out, another brings it back.', crossed: 'crossed out',
      stGuess: 'Correct, but it could not be deduced at this point yet. It was a guess.', tip: 'guess',
      stBadGuess: 'Wrong, but there was no way to know that yet. It was a guess.',
      stBadKnown: 'Wrong. The number for this cell could already be deduced.',
      stBadRuled: 'Wrong. This number could already be ruled out here.',
      stFull: 'The grid is full, but something in it is wrong.',
      stSolved: 'The solution is filled in. Press Undo to return to your game.',
      stWon: (p) => `Solved in ${p.t}` + (p.hints ? `, hints: ${p.hints}` : ' without hints') + (p.tips ? `, guesses: ${p.tips}` : '') + '! 🎉',
      errGen: 'The puzzle could not be created. Please try again.',
      stats: (p) => `Given numbers: <b>${p.clues}</b> · hardest technique needed: level <b>${p.level}</b> · difficulty score <b>${p.score}</b><br>One way to solve it: ${p.list}`,
      techs: {
        fullHouse: 'last free cell', hiddenSingle: 'hidden single', nakedSingle: 'naked single',
        pointing: 'pointing pair', claiming: 'claiming', nakedPair: 'naked pair', hiddenPair: 'hidden pair',
        nakedTriple: 'naked triple', hiddenTriple: 'hidden triple', nakedQuad: 'naked quad', xWing: 'X-Wing',
        skyscraper: 'skyscraper', xyWing: 'XY-Wing', xyzWing: 'XYZ-Wing', swordfish: 'Swordfish',
      },
      levelLabel: (l, t) => `Level ${l}: ${t}`,
      hintNone: 'No further step could be found.',
      hintFor: (d) => `Hint for number ${d}`,
      hintBoxes: (d, n) => (n === 1 ? `Number ${d} can be deduced right now in the green box.` : `Number ${d} can be deduced right now in the green boxes (${n}).`) +
        ` Try to find it yourself. If that is not enough, click ${n === 1 ? 'the' : 'a'} green box to see the exact place and the reason.`,
      hintDots: ['', 'visible in the box itself', 'look at the row, the column or the other numbers for the cell too',
        'two easier eliminations at most', 'takes longer or harder eliminations'],
      hintNoCand: 'Green label: no candidates needed', hintCand: 'Orange label: needs candidates and eliminating them',
      hintNoBox: (d) => `Number ${d} cannot be placed anywhere with certainty yet. Choose another number, or clear the choice (Esc) and the hint will find any next step.`,
      hintDone: (d) => `Number ${d} is already placed everywhere. Choose another number.`,
      hintEarlier: 'This also relies on candidates that could be removed in earlier moves.', hintThen: 'Then: ',
      hintLong: (n) => `… This number takes ${n} eliminations in total; these are the first three. The hint without a chosen number will guide you step by step.`,
      hintWrong: (n) => n === 1 ? 'The highlighted number is wrong. Clear it first.' : `The highlighted numbers (${n}) are wrong. Clear them first.`,
      hintMissing: 'The correct number is missing from the candidates in the highlighted cell. Its candidates need to be restored.',
      hintFix: 'Correction',
      hintText(s, N) {
        const U = (u) => u < N ? `row ${rowName(u, N)}` : u < 2 * N ? `column ${u - N + 1}` : `box ${u - 2 * N + 1}`;
        const d = s.ds[0], ds = and(s.ds, 'and'), n = s.src.length;
        const word = ['', '', 'two', 'three', 'four'][n];
        const at = s.place && `Row ${rowName(Math.floor(s.place.c / N), N)}, column ${s.place.c % N + 1} is ${s.place.d}. `;
        const ln = s.units[0] < N ? ['rows', 'columns', 'column'] : ['columns', 'rows', 'row'];
        switch (s.tech) {
          case 'fullHouse': return at + `It is the last free cell in ${U(s.units[0])}.`;
          case 'hiddenSingle': return at + `It is the only place for ${s.place.d} in ${U(s.units[0])}; the other free cells already rule it out.`;
          case 'nakedSingle': return at + 'Every other number is ruled out in this cell.';
          case 'pointing': case 'claiming':
            return `In ${U(s.units[0])}, ${d} fits only in the highlighted places, and all of them lie in ${U(s.units[1])}. So ${d} can be removed from the other cells of ${U(s.units[1])}.`;
          case 'nakedPair': case 'nakedTriple': case 'nakedQuad':
            return `In ${U(s.units[0])}, the ${word} highlighted cells together have only the candidates ${ds}. Those numbers must go there, so they can be removed from cells that see all of them.`;
          case 'hiddenPair': case 'hiddenTriple':
            return `In ${U(s.units[0])}, the numbers ${ds} fit only in the ${word} highlighted cells, so nothing else can be there.`;
          case 'xWing': case 'swordfish':
            return `In ${s.units.length / 2 === 2 ? 'two' : 'three'} ${ln[0]}, ${d} fits only in the highlighted places, which lie in the same number of ${ln[1]}. They take up ${d} in those ${ln[1]}, so it can be removed from their other cells.`;
          case 'skyscraper':
            return `Two ${ln[0]} have only two places each for ${d}, and one place of each lies in a shared ${ln[2]}, which can hold only one ${d}. So at least one of the free ends is ${d}, and a cell that sees both ends cannot be.`;
          case 'xyWing': case 'xyzWing':
            return `Whichever candidate the middle highlighted cell takes, ${d} always ends up in one of the highlighted cells. A cell that sees ${s.tech === 'xyWing' ? 'both wings' : 'all three'} therefore cannot be ${d}.`;
        }
        return '';
      },
      help: `<h2>Rules</h2>
        <p>Fill in the numbers 1 to 9 so that none repeats in any row, column or outlined box.</p>
        <h2>Controls</h2><ul>
        <li><b>Fast input</b> – choose a number on the keypad and click cells. An empty cell gets the number, a filled one is cleared. With <b>Erase</b> chosen, cells are only cleared.</li>
        <li>Clicking a number on the board chooses that number. Click the chosen number on the keypad again to release it; clicks on empty cells then write nothing and only select them.</li>
        <li><b>Dragging</b> – you can drag a number, the <b>Mark</b> or <b>Erase</b> onto a cell. A dragged number also replaces a number you placed there. On a touch screen, the cell under the dragged number counts, not the one under your finger.</li>
        <li><b>Mark</b> (the yellow key, <b>M</b>) – a transparent yellow layer over a cell. It also replaces a number you placed; given numbers cannot be marked. <b>Erase</b> or writing a number removes it. The small number on the yellow key is how many marks are on the board.</li>
        <li>Fast input can be turned off in Settings: you then select a cell first and choose a number after.</li>
        <li><b>Arrow keys</b> – select a cell, <b>1–9</b> – number, <b>Backspace</b> – erase.</li>
        <li><b>Shift + number</b> or <b>Notes</b> mode (<b>P</b>) – with candidates on, crosses out the chosen number in a cell, a second time brings it back. Without them you write your own pencil marks.</li>
        <li><b>K</b> – show or hide all candidates. What you crossed out is a separate layer: it stays when you turn candidates off and on, or place and clear a number. <b>Erase</b> on an empty cell removes its crossings, <b>Restart</b> removes all.</li>
        <li><b>Z</b> / <b>Y</b> – undo and redo, <b>H</b> – hint, <b>Enter</b> – apply the hinted step, <b>N</b> – new game.</li>
        <li><b>Hint with a number chosen</b> is about that number only: it first shows in green the boxes where it can be deduced (dots mark the difficulty; a green label = no candidates needed, orange = candidates must be eliminated), and clicking a box shows the exact place and the reason.</li>
        <li><b>2/3</b> in the corner of a keypad number: three are left to place and two of them can be deduced right now, without writing any other number first.</li>
        <li><b>Guess detection</b> can be turned on in Settings. A <b>purple number with a question mark</b> is then a guess: it is correct, but when you placed it, the techniques of this difficulty could not prove it yet. <b>Red with a question mark</b> is a wrong guess: there was no way to know yet that it does not belong there. <b>Red with a dot</b> is a mistake you could already have avoided.</li>
        <li>The <b>code</b> under the difficulty name (e.g. 40KA-AB93) identifies the puzzle. Anyone who enters it with the <b>Code</b> button gets exactly the same sudoku.</li>
        <li><b>History</b> – finished games on this device, with a dated leaderboard, the best and the average time at each difficulty. Only games without hints and the first play of a puzzle are ranked. Mistakes and Undo do not disqualify a time; mistakes are just noted with the game. The history is not sent anywhere.</li>
        <li><b>Shared leaderboard</b> – in History, times of players from anywhere. Everyone can view it. Add your best times, up to 10 per difficulty, with <b>Publish time</b> after signing in with Google; only your nickname, the time and the date are shown. You can delete them at any time. <a href="${PRIVACY}" target="_blank" rel="noopener">Privacy</a></li>
        <li>Each difficulty remembers its own unfinished game.</li></ul>
        <h2>Difficulties</h2><ul>
        <li><b>Easy, Medium</b> – finding the only place for a number or the only number for a cell is enough. They differ in the count of given numbers: about 40 and about 30.</li>
        <li><b>Hard</b> – needs a pair or locked candidates at least once.</li>
        <li><b>Expert</b> – needs a triple, a quad or an X-Wing at least once.</li>
        <li><b>Master</b> – needs a skyscraper, XY-Wing, XYZ-Wing or Swordfish at least once.</li></ul>`,
      installSafari: `<b>Install as an app:</b> tap <b>⋯</b> next to the address → <b>Share</b> → <b>Add to Home Screen</b>.
        <span class="install-sub">Older iOS: the Share icon ${SHARE_ICO} in the bottom bar → Add to Home Screen.</span>`,
      installOther: `<b>Install as an app:</b> tap Share ${SHARE_ICO} in the address bar → <b>Add to Home Screen</b>.`,
      installAndroid: '<b>Install the game as an app.</b> It then works without internet too.', install: 'Install',
      hist: 'History', histTitle: 'Finished games and best times on this device', histHead: 'History on this device',
      histRule: 'The leaderboard, best and average times count games without hints, played for the first time.',
      histDiff: 'Difficulty', histGames: 'Solved', histBest: 'Best', histAvg: 'Average', histTop: 'Leaderboard', histAll: 'All games',
      histNoTop: 'No times on the leaderboard at this difficulty yet.',
      histEmpty: 'No finished games at this difficulty yet.', histOld: 'earlier game',
      histClear: 'Clear history', histSure: 'Clear the whole history for all difficulties? This cannot be undone.', histYes: 'Clear', histNo: 'Keep',
      histClean: 'no hints', histHints: (n) => `hints: ${n}`, histErrs: (n) => `mistakes: ${n}`, histReplay: 'repeated puzzle', histShown: 'solution shown',
      wonIn: (x) => `Solved in ${x}`,
      resFirst: 'First time at this difficulty', resFirstSub: 'Your next games will be compared with it.',
      resBest: 'New best time! 🏆', resBestSub: (p) => `Previous best: ${p.old}, faster by ${p.by}.`,
      resTie: 'Best time equalled! 🏆', resRank: (p) => `Time no. ${p.rank} of ${p.n}`,
      resSub: (p) => `Best: ${p.best} (${p.by} faster). Average: ${p.avg}.`, resAvg: (p) => `Average: ${p.avg}.`,
      resHints: (n) => `Hints: ${n}, so this time is not ranked.`, resReplay: 'You have had this puzzle here before, so this time is not ranked.',
      resBestIs: (p) => `Best time: ${p.best}. Average: ${p.avg}.`,
      onTab: 'Shared', onHead: 'Shared leaderboard', onRule: 'Best times of players who published them. Each player has at most 10 per difficulty.',
      onLoading: 'Loading…', onEmpty: 'No times here yet. Be the first.', onRetry: 'Try again', onYou: 'you',
      onPub: 'Publish time', onPubT: (x) => `Publish my time ${x}`, onName: 'Nickname (up to 20 characters)', onSave: 'Save', onCancel: 'Cancel', onSend: 'Publish', onGoogle: 'Sign in with Google and publish',
      onInfo: (x) => `Everyone will see your nickname, the time ${x} and the date. Your e-mail is not published.`, onRenInfo: 'The nickname will change on all your times.', onPrivacy: 'Privacy',
      onAs: 'Playing as', onRename: 'Change nickname', onOut: 'Sign out', onDel: 'Delete my records', onDelSure: 'Delete all your published times, your nickname and your account in this game? This cannot be undone.',
      onDone: 'Your time is published.', onFull: 'You already have 10 better published times, so they stay.', onDup: 'This time is already published.', onRenamed: 'Your nickname is changed.', onDeleted: 'Your records and your account in the game are deleted.', onWork: 'Please wait…',
      onErr: { net: 'The leaderboard cannot be loaded now. Check your internet connection.', denied: 'The leaderboard did not accept this; your game is probably an older version. Close it and open it again, or install the latest version of the Mac app.', config: 'The shared leaderboard is not set up yet.', signin: 'Your sign-in has expired, please sign in again.',
        old: 'Your times and nickname are deleted. To delete the account as well, please sign in once more.', name: 'Enter a nickname, up to 20 characters and without the @ sign.', cancel: 'You cancelled the sign-in, nothing was published.', other: 'It did not work. Please try again later.' },
      verApp: 'app', verWeb: 'web', num: (x) => x.toFixed(1), row: 'row', col: 'column',
    },
  };

  let lang = 'en';
  const L = () => T[lang];
  const IS_STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

  // ================================================================ inštalácia do mobilu
  // iOS nemá tlačidlo „Inštalovať“, preto sa ukáže návod; na Androide sa použije výzva prehliadača.
  const UA = navigator.userAgent;
  // iPadOS sa hlási ako Mac; odlíši ho dotyková obrazovka (Mac žiadnu nemá).
  const IS_IOS = !/Android/.test(UA) &&
    (/iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1));
  const IOS_OTHER_BROWSER = /CriOS|FxiOS|EdgiOS/.test(UA);
  const IN_FRAME = window.self !== window.top;   // vložená stránka sa nainštalovať nedá
  let installEvent = null;

  function renderInstallTip() {
    const show = (IS_IOS || installEvent) && !IS_STANDALONE && !IN_FRAME && !store.get('install-dismissed');
    $('installTip').hidden = !show;
    $('installBtn').hidden = !installEvent;
    if (show) $('installText').innerHTML = L()[installEvent ? 'installAndroid' : IOS_OTHER_BROWSER ? 'installOther' : 'installSafari'];
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    if (!/Android/.test(UA)) return;             // na počítači stačí ikona v adresnom riadku
    e.preventDefault();
    installEvent = e;
    renderInstallTip();
  });
  window.addEventListener('appinstalled', () => { installEvent = null; renderInstallTip(); });

  // ================================================================ úložisko
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem('sdk-' + k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('sdk-' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  };

  // ================================================================ stav hry
  const OPTS = { Fast: true, Guess: false, Sure: true, Related: true, Same: true, Errors: true, Auto: true, Counts: true, Timer: true };
  const S = {
    diff: 'easy',
    phase: 'idle',            // idle | generating | playing | won | solved
    G: null,                  // zadanie z generátora
    val: [], notes: [],
    cut: [],                  // kandidáti, ktorých hráč (alebo krok nápovedy) preškrtol; samostatná vrstva, prežije vypnutie kandidátov
    mark: [],                 // 1 = žltá značka, priehľadná vrstva nad políčkom bez čísla
    guess: [],                // 1 = tip: pri doplnení sa číslo ešte nedalo odvodiť (správne) ani vylúčiť (nesprávne)
    known: null,              // kandidáti, ktorých sa dalo doteraz logicky vyškrtnúť
    cand: false,              // zapnuté tlačidlo Kandidáti
    sel: -1, mode: 'num',     // num | note
    digit: 0,                 // číslo zvolené na číselníku (vyznačené na ploche)
    brush: '',                // rýchle ovládanie: zvolené „Zmazať“ (wipe) alebo „Značka“ (mark)
    undo: [], redo: [], elapsed: 0, hints: 0, moved: false,
    errs: 0,                  // nesprávne doplnené čísla; null = hra z verzie, ktorá ich nerátala
    run: '', replay: false,   // označenie hry v histórii; replay = zadanie, ktoré tu už raz bolo dohraté
    hint: null, hintPos: '', status: null, cells: [], gen: 0,
  };
  const geo = () => E.geom(S.G.N);
  const slot = () => 'game-' + S.diff;
  const fmt = (ms) => {
    const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0');
  };

  function save() {
    if (!S.G || S.phase === 'generating') return;
    store.set(slot(), {
      G: S.G, phase: S.phase, val: S.val, notes: S.notes, cut: S.cut, layer: 1, mark: S.mark, cand: S.cand, guess: S.guess, known: S.known,
      elapsed: S.elapsed, hints: S.hints, moved: S.moved, errs: S.errs, run: S.run, replay: S.replay,
    });
  }

  function resume() {
    const s = store.get(slot());
    if (!s || !s.G) return false;
    begin(s.G, s);
    return true;
  }

  // ================================================================ história na tomto zariadení
  // Záznam: run, d = obtiažnosť, s + g = zadanie (seed, GEN), t = sekundy, h = nápovedy, e = chyby, r = opakované zadanie, x = ukázané riešenie, at = kedy.
  const HIST_MAX = 2000;
  const newRun = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pastGames = () => { const h = store.get('history'); return Array.isArray(h) ? h : []; };
  const counted = (e) => !e.x && !e.h && !e.r;       // len tieto hry tvoria poradie, najlepší čas a priemer
  const byTime = (a, b) => a.t - b.t || a.at - b.at;
  const ranked = (h, d) => h.filter((e) => e.d === d && counted(e)).sort(byTime);
  const average = (l) => Math.round(l.reduce((a, e) => a + e.t, 0) / l.length);
  const fmtS = (sec) => fmt(sec * 1000);

  function record(shown) {
    const h = pastGames().filter((e) => e.run !== S.run);   // po ukázanom riešení a Späť sa dá hra ešte dohrať
    h.push({ run: S.run, d: S.diff, s: S.G.seed, g: S.G.gen || 0, t: Math.floor(S.elapsed / 1000), h: S.hints, e: S.errs, r: S.replay ? 1 : 0, x: shown ? 1 : 0, at: Date.now() });
    while (h.length > HIST_MAX) {                          // najstaršie preč, najlepšie časy zostanú
      const best = new Set(Object.keys(E.DIFF).map((d) => ranked(h, d)[0]));
      h.splice(h.findIndex((e) => !best.has(e)), 1);
    }
    store.set('history', h);
  }
  // Prvé spustenie s históriou: prevezme hry, ktoré sú v uložených pozíciách už dohraté.
  function importOld() {
    if (store.get('history')) return;
    const h = [];
    for (const d of Object.keys(E.DIFF)) {
      const o = store.get('game-' + d);
      if (!o || !o.G || (o.phase !== 'won' && o.phase !== 'solved')) continue;
      o.run = newRun();
      store.set('game-' + d, o);
      h.push({ run: o.run, d, s: o.G.seed, g: o.G.gen || 0, t: Math.floor((o.elapsed || 0) / 1000), h: o.hints || 0, e: null, r: 0, x: o.phase === 'solved' ? 1 : 0, at: 0 });
    }
    store.set('history', h);
  }

  // Ako hra dopadla oproti ostatným v tej istej obtiažnosti: [nadpis, podrobnosti]
  function resultText(e) {
    const t = L(), list = ranked(pastGames(), e.d), rest = list.filter((x) => x.run !== e.run);
    const best = rest[0], avg = list.length ? fmtS(average(list)) : '';
    if (!counted(e)) return [e.r ? t.resReplay : t.resHints(e.h), best ? t.resBestIs({ best: fmtS(best.t), avg }) : ''];
    if (!best) return [t.resFirst, t.resFirstSub];
    if (e.t < best.t) return [t.resBest, t.resBestSub({ old: fmtS(best.t), by: fmtS(best.t - e.t) })];
    if (e.t === best.t) return [t.resTie, t.resAvg({ avg })];
    return [t.resRank({ rank: 1 + rest.filter((x) => x.t < e.t).length, n: list.length }), t.resSub({ best: fmtS(best.t), by: fmtS(e.t - best.t), avg })];
  }
  function renderWin() {
    const e = pastGames().find((x) => x.run === S.run);
    if (!e) return false;
    const [head, sub] = resultText(e);
    $('winTime').textContent = L().wonIn(fmtS(e.t));
    $('winHead').textContent = head;
    $('winHead').className = 'win-head' + (counted(e) ? '' : ' plain');
    $('winSub').textContent = sub;
    $('winPub').hidden = !publishable(e.d).some((x) => x.run === e.run);
    return true;
  }
  let winTimer = 0;
  function showWin() {                                     // až po animácii výhry
    const run = S.run;
    clearTimeout(winTimer);
    winTimer = setTimeout(() => {
      if (S.phase !== 'won' || S.run !== run || dialogOpen() || !renderWin()) return;
      $('winBox').hidden = false;
      $('winClose').focus({ preventScroll: true });
    }, 1100);
  }

  let histDiff = 'easy', histSort = 'top', histFrom = null;
  function openHistory(shared) {
    histFrom = document.activeElement;
    histDiff = S.diff;
    histSort = shared === true ? 'net' : histSort === 'net' ? 'top' : histSort;   // zdieľaný rebríček sa otvorí len na požiadanie
    $('winBox').hidden = $('confirm').hidden = $('codeBox').hidden = true;
    $('histBox').hidden = false;
    askClear(false);
    openNet('');
    renderHistory();
    if (histSort === 'net') loadNet();
    $('histClose').focus();
  }
  function closeHistory() {
    $('histBox').hidden = true;
    if (histFrom && histFrom.offsetParent) histFrom.focus({ preventScroll: true });
  }
  function askClear(open) {
    $('histAsk').hidden = !open;
    $('histBtns').hidden = open;
    if (open) $('histNo').focus();
  }
  function renderHistory() {
    const t = L(), h = pastGames(), order = ranked(h, histDiff), net = histSort === 'net';
    $('histHead').textContent = net ? t.onHead : t.histHead;
    $('histRule').textContent = net ? t.onRule : t.histRule;
    $('histTable').hidden = net;
    $('netDiffs').hidden = $('netBox').hidden = !net;
    $('histSort').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sort === histSort));
    $('histClear').hidden = net || !h.length;
    if (net) { renderNet(); return; }
    $('histTable').innerHTML = `<tr><th>${t.histDiff}</th><th>${t.histGames}</th><th>${t.histBest}</th><th>${t.histAvg}</th></tr>` + Object.keys(E.DIFF).map((d) => {
      const l = ranked(h, d), on = d === histDiff;
      return `<tr class="${on ? 'on' : ''}" data-diff="${d}"><td><button type="button" aria-pressed="${on}">${t.names[d]}</button></td><td>${h.filter((e) => e.d === d && !e.x).length}</td><td>${l.length ? fmtS(l[0].t) : '–'}</td><td>${l.length ? fmtS(average(l)) : '–'}</td></tr>`;
    }).join('');
    const top = histSort === 'top', mine = top ? order : h.filter((e) => e.d === histDiff).reverse().sort((a, b) => b.at - a.at);
    const day = new Intl.DateTimeFormat(lang === 'sk' ? 'sk-SK' : 'en-GB', { day: 'numeric', month: lang === 'sk' ? 'numeric' : 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    $('histList').innerHTML = mine.map((e) => {
      const rank = counted(e) ? 1 + order.filter((x) => x.t < e.t).length : 0;
      const notes = [e.x ? t.histShown : e.h ? t.histHints(e.h) : t.histClean, e.r ? t.histReplay : '', e.e ? t.histErrs(e.e) : ''].filter(Boolean).join(' · ');
      return `<li class="${rank === 1 ? 'best' : ''}${e.run === S.run ? ' now' : ''}"><span class="h-rank">${rank ? ['', '🥇', '🥈', '🥉'][rank] || rank + '.' : '–'}</span><b>${e.x ? '–' : fmtS(e.t)}</b><span class="h-info">${e.at ? day.format(e.at) : t.histOld}<small>${notes}</small></span></li>`;
    }).join('') || `<li class="none">${top ? t.histNoTop : t.histEmpty}</li>`;
  }

  // ================================================================ zdieľaný rebríček (online.js)
  const Net = SudokuOnline;
  const netState = { diff: '', list: null, own: [], err: '', msg: '', form: '', run: '', busy: false, seq: 0 };   // form: '' | pub | name | del
  // Hry, ktoré sa dajú zverejniť: najlepšie časy na zariadení, najviac toľko, koľko ich hráč môže mať online.
  const publishable = (d) => Net.canSign ? ranked(pastGames(), d).filter((e) => Net.canPublish(d, e.t)).slice(0, Net.MINE) : [];
  const gameOf = (run) => pastGames().find((e) => e.run === run);

  async function loadNet() {
    const d = histDiff, seq = ++netState.seq;
    Object.assign(netState, { diff: d, list: null, own: [], err: '' });
    renderNet();
    try {
      const l = await Net.top(d), m = Net.me();
      let own = m ? l.filter((x) => x.uid === m.uid) : [];
      if (m && l.length >= Net.LIMIT) own = await Net.own(d).catch(() => own);      // moje časy môžu byť až za koncom výpisu
      if (seq === netState.seq) Object.assign(netState, { list: l, own });
    }
    catch (e) { console.warn(e); if (seq === netState.seq) netState.err = e.code || 'other'; }
    if (seq === netState.seq) renderNet();
  }
  function openNet(form, run) {
    netState.form = form;
    netState.run = run || '';
    netState.msg = '';
    if (form !== 'pub' && form !== 'name') return;
    const m = Net.me();
    $('netName').value = m ? m.name : '';
    if (m && !m.name) Net.savedName().then((n) => { if (n && !$('netName').value) $('netName').value = n; }).catch(() => {});
  }
  // najlepší čas zo zariadenia, ktorý ešte nie je zverejnený a dostal by sa medzi moje najlepšie
  const nextNet = () => netState.list ? publishable(histDiff).find((e) => Net.fits(netState.own, e)) : null;
  function renderNet() {
    if (histSort !== 'net' || $('histBox').hidden) return;
    const t = L(), m = Net.me(), f = netState.form;
    const next = nextNet(), e = f === 'pub' ? gameOf(netState.run) : next, isMine = (x) => !!m && x.uid === m.uid;
    $('netDiffs').innerHTML = Object.keys(E.DIFF).map((d) => `<button type="button" class="btn" data-diff="${d}" aria-pressed="${d === histDiff}">${t.names[d]}</button>`).join('');
    const ul = $('histList');
    ul.innerHTML = '';
    const line = (text) => { const li = document.createElement('li'); li.className = 'none'; li.textContent = text; ul.appendChild(li); return li; };
    if (netState.err) {
      const b = document.createElement('button');
      b.className = 'btn'; b.textContent = t.onRetry; b.onclick = loadNet;
      line(t.onErr[netState.err] || t.onErr.other).appendChild(b);
    } else if (!netState.list) line(t.onLoading);
    else if (!netState.list.length) line(t.onEmpty);
    else {
      const day = new Intl.DateTimeFormat(lang === 'sk' ? 'sk-SK' : 'en-GB', { day: 'numeric', month: lang === 'sk' ? 'numeric' : 'short', year: 'numeric' });
      for (const x of netState.list) {
        const rank = 1 + netState.list.filter((y) => y.t < x.t).length, li = document.createElement('li');
        li.className = (rank === 1 ? 'best' : '') + (isMine(x) ? ' now' : '');
        li.innerHTML = `<span class="h-rank">${['', '🥇', '🥈', '🥉'][rank] || rank + '.'}</span><b>${fmtS(x.t)}</b><span class="h-info"><span class="h-name"></span><small>${day.format(x.at)}</small></span>`;
        li.querySelector('.h-name').textContent = x.n + (isMine(x) ? ` (${t.onYou})` : '');      // cudzí text, nikdy nie ako HTML
        ul.appendChild(li);
      }
    }
    // zverejnenie a účet
    $('netPrivacy').href = PRIVACY + (lang === 'sk' ? '#sk' : '');
    $('netMsg').textContent = netState.busy ? t.onWork : netState.msg;
    $('netPub').hidden = !!f || !next;
    if (e) $('netPub').textContent = t.onPubT(fmtS(e.t));
    $('netForm').hidden = f !== 'pub' && f !== 'name';
    $('netInfo').textContent = f === 'name' ? t.onRenInfo : e ? t.onInfo(fmtS(e.t)) : '';
    $('netSend').textContent = f === 'name' ? t.onSave : m ? t.onSend : t.onGoogle;
    $('netMe').hidden = !m || !!f;
    $('netWho').textContent = m && m.name ? `${t.onAs} ${m.name}` : '';
    $('netDelAsk').hidden = f !== 'del';
    $('netBox').querySelectorAll('button, input').forEach((b) => { b.disabled = netState.busy; });
  }
  // Spoločný priebeh: zablokuje tlačidlá, chybu ukáže slovami.
  async function netRun(fn) {
    if (netState.busy) return;
    netState.busy = true; netState.msg = '';
    renderNet();
    let msg;
    try { msg = await fn(); } catch (e) { console.warn(e); msg = L().onErr[e.code] || L().onErr.other; }
    netState.busy = false;
    netState.msg = msg || '';
    renderNet();
  }
  // job: { act: 'pub' | 'name' | 'del', run, name }; access = práve získané prihlásenie z Googlu
  const netJob = (job, access) => netRun(async () => {
    const t = L();
    if (access) await Net.exchange(access, job.name);
    else if (!Net.me() && !(await Net.signIn({ ...job, lang, diff: histDiff }))) return t.onErr.cancel;
    if (job.act === 'del') {
      try { await Net.removeAll(); } catch (e) {
        if (e.code === 'old') { Net.signOut(); netState.form = 'del'; }   // ďalšie potvrdenie prihlási znova a účet zmaže
        loadNet();
        throw e;
      }
      netState.form = '';
      loadNet();
      return t.onDeleted;
    }
    const e = job.act === 'pub' ? gameOf(job.run) : null;
    const res = await Net.publish(job.name, e);
    netState.form = '';
    loadNet();
    return job.act === 'name' ? t.onRenamed : res === 'full' ? t.onFull : res === 'dup' ? t.onDup : t.onDone;
  });
  function sendNet() {
    const name = Net.cleanName($('netName').value);
    if (!Net.nameOk(name)) { netState.msg = L().onErr.name; renderNet(); $('netName').focus(); return; }
    netJob({ act: netState.form, run: netState.run, name });
  }
  function publishFromWin() {
    const run = S.run;
    openHistory(true);
    openNet('pub', run);
    renderNet();
    $('netName').focus();
  }
  // Po návrate z Googlu dokončí, čo hráč začal.
  function finishReturn(r) {
    openHistory(true);
    if (r.job.diff !== histDiff && E.DIFF[r.job.diff]) { histDiff = r.job.diff; renderHistory(); loadNet(); }
    if (r.access) netJob(r.job, r.access);
    else { netState.msg = L().onErr.cancel; renderNet(); }
  }

  // ================================================================ generovanie (Web Worker z Blobu)
  let worker = null, workerFailed = false, pending = null, ovTimer = 0;

  function getWorker() {
    if (worker || workerFailed) return worker;
    try {
      const src = 'const E = (' + SudokuEngineFactory.toString() + ')();\nE.workerMain(self);\n';
      worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      worker.onmessage = (e) => onGen(e.data);
      worker.onerror = () => { workerFailed = true; worker = null; if (pending) generate(pending); };
    } catch (e) { workerFailed = true; worker = null; }
    return worker;
  }

  function generate(p) {
    pending = p;
    const w = getWorker();
    if (w) { w.postMessage(p); return; }
    const gen = new E.Generator(p.diff, p.seed);   // bez Workera po kúskoch v hlavnom vlákne
    (function tick() {
      if (pending !== p) return;
      const st = gen.step(40);
      st.id = p.id;
      onGen(st);
      if (!st.done) setTimeout(tick, 0);
    })();
  }

  function onGen(st) {
    if (!pending || st.id !== pending.id) return;
    $('progBar').style.width = Math.max(8, 100 * st.found / st.pool) + '%';
    $('progText').textContent = L().prog(st);
    if (st.done) { pending = null; begin(st.result, null); }
  }

  // fresh = nové zadanie; seed len pri otvorení podľa kódu, inak náhodný
  function start(fresh, seed = (Math.random() * 2 ** 32) >>> 0) {
    clearTimeout(ovTimer);
    pending = null;
    clearTimeout(winTimer);
    $('overlay').hidden = $('confirm').hidden = $('codeBox').hidden = $('winBox').hidden = true;
    store.set('settings', { diff: S.diff });
    if (!fresh && resume()) return;
    S.phase = 'generating';
    S.hint = null; renderHint();
    $('progBar').style.width = '8%';
    ovTimer = setTimeout(() => { $('overlay').hidden = S.phase !== 'generating'; }, 150);
    generate({ id: ++S.gen, diff: S.diff, seed });
  }

  function begin(G, saved, again) {
    clearTimeout(ovTimer);
    clearTimeout(winTimer);
    $('overlay').hidden = $('winBox').hidden = true;
    const zero = () => new Array(G.puzzle.length).fill(0);
    Object.assign(S, {
      G, sel: -1, digit: 0, brush: '', undo: [], redo: [], hint: null, phase: 'playing',
      val: G.puzzle.slice(), notes: zero(), cut: zero(), mark: zero(), guess: zero(), known: null, cand: false, elapsed: 0, hints: 0, moved: false,
      errs: 0, run: newRun(),
      replay: !!again || pastGames().some((e) => e.d === G.diff && e.s === G.seed && e.g === G.gen),
    });
    if (saved) for (const k of ['phase', 'val', 'notes', 'elapsed', 'hints', 'moved']) S[k] = saved[k];
    if (saved) { S.errs = saved.errs === undefined ? null : saved.errs; S.replay = !!saved.replay; if (saved.run) S.run = saved.run; }
    if (saved && saved.mark) S.mark = saved.mark.map((x, i) => S.val[i] ? 0 : x);   // vo v33 mohla byť aj na čísle
    if (saved && saved.guess) { S.guess = saved.guess; S.known = saved.known; }
    // hry uložené pred v6 stav tlačidla nemajú: zapnuté, ak sú kandidáti všade
    if (saved) S.cand = saved.cand !== undefined ? saved.cand : S.val.every((v, i) => v || S.notes[i]);
    // pred v30 sa do cut zapisovali aj ručné poznámky bez kandidátov, tie preškrtnutia nie sú
    if (saved && saved.cut && (saved.layer || S.cand)) S.cut = saved.cut;
    else if (S.cand) deriveCut();
    S.status = S.phase === 'won' ? { key: 'stWon', cls: 'win', p: { t: S.elapsed, hints: S.hints, tips: tipCount() } }
      : S.phase === 'solved' ? { key: 'stSolved' } : modeStatus();
    build();
    renderAll();
    save();
  }

  let onYes = null;
  function ask(text, yes, fn) {
    $('confirmText').textContent = text;
    $('confirmYes').textContent = yes;
    onYes = fn;
    $('confirm').hidden = false;
    $('confirmYes').focus();
  }
  function askNew() {
    if (S.phase === 'playing' && S.moved) ask(L().confirmNew, L().newGame, () => start(true));
    else start(true);
  }

  // ================================================================ kód zadania
  // Hra z verzie bez kódov ho dostane, len ak generátor pre jej číslo naozaj dá to isté zadanie.
  // (Skúša sa len na úrovni 1, kde to trvá pár milisekúnd.)
  function gameCode() {
    const G = S.G;
    if (!G) return '';
    if (G.gen === undefined) G.gen = G.level === 1 && String(E.generateSync(G.diff, G.seed).puzzle) === String(G.puzzle) ? E.GEN : 0;
    return G.gen === E.GEN ? E.codeOf(G.diff, G.seed) : '';
  }
  const dialogOpen = () => ['confirm', 'codeBox', 'winBox', 'histBox'].some((id) => !$(id).hidden);

  function openCodeBox() {
    if (S.phase === 'generating') return;
    const code = gameCode();
    $('confirm').hidden = $('winBox').hidden = true;
    $('codeBox').hidden = false;
    $('codeOut').textContent = code;
    $('codeRow').hidden = !code;
    $('codeInput').value = '';
    $('codeMsg').textContent = code ? '' : L().codeNone;
    $(code ? 'codeCopy' : 'codeInput').focus();
  }

  async function copyCode() {
    const t = L();
    let ok = false;
    try { await navigator.clipboard.writeText($('codeOut').textContent); ok = true; } catch (e) {
      getSelection().selectAllChildren($('codeOut'));    // vo vloženej stránke môže byť schránka zakázaná
      try { ok = document.execCommand('copy'); } catch (e2) { /* ostane označený */ }
    }
    $('codeMsg').textContent = ok ? t.copied : t.copyManual;
  }

  function openCode() {
    const t = L(), c = E.parseCode($('codeInput').value);
    if (!c) { $('codeMsg').textContent = t.codeBad; $('codeInput').focus(); return; }
    const here = c.diff === S.diff, old = here ? S : store.get('game-' + c.diff);
    const same = old && old.G && old.G.seed === c.seed && old.G.gen === E.GEN;
    if (same && here) { $('codeMsg').textContent = t.codeSame; return; }
    $('codeBox').hidden = true;
    $('codeInput').blur();
    const go = () => {
      if (!here) { save(); S.phase = 'generating'; S.diff = c.diff; $('diff').value = c.diff; }
      start(!same, c.seed);                              // rozohrané zadanie s týmto kódom sa len otvorí
    };
    if (!same && old && old.phase === 'playing' && old.moved) ask(t.confirmCode(t.names[c.diff]), t.open, go);
    else go();
  }

  // ================================================================ vykreslenie
  const MARK_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11l-4 4v3l-2 3h6l1-1 4-4 M9 11l5 5 7-8-5-5z"/></svg>';

  function build() {
    const g = geo(), b = $('board');
    document.documentElement.style.setProperty('--n', g.N);
    fit();
    b.innerHTML = '';
    S.cells = [];
    for (let i = 0; i < g.C; i++) {
      const d = document.createElement('div');
      d.dataset.i = i;
      d.setAttribute('role', 'gridcell');
      b.appendChild(d);
      S.cells.push(d);
    }
    $('rowNames').innerHTML = Array.from({ length: g.N }, (_, r) => `<span>${rowName(r, g.N)}</span>`).join('');
    const pad = $('pad');
    pad.innerHTML = '';
    for (let d = 1; d <= g.N; d++) {
      const k = document.createElement('button');
      k.className = 'key';
      k.dataset.d = d;
      pad.appendChild(k);
    }
    const m = document.createElement('button');
    m.id = 'markBtn';
    m.className = 'key mark';
    m.innerHTML = MARK_ICO + '<small></small>';
    pad.appendChild(m);
  }

  // Telefón na výšku a na šírku; rovnaké podmienky má style.css.
  const PHONE = matchMedia('(max-width: 559px)'), LAND = matchMedia('(min-width: 560px) and (max-height: 500px)');
  // Viditeľná výška pri zobrazených lištách prehliadača, aby plocha pri posúvaní nemenila veľkosť.
  const probe = document.createElement('div');
  probe.className = 'probe';
  document.body.appendChild(probe);
  const viewH = () => probe.offsetHeight || window.innerHeight;

  // Na telefóne je jazyk a verzia v ponuke ⋯, aby hore nezaberali miesto.
  function placeMenu() {
    const home = PHONE.matches || LAND.matches ? $('more') : $('top');
    if ($('topRight').parentNode !== home) home.appendChild($('topRight'));
    openMenu(false);
  }
  function openMenu(open) {
    $('more').classList.toggle('open', open);
    $('moreBtn').setAttribute('aria-expanded', open);
  }
  // Na telefóne nápoveda prekryje číselník, plocha nad ňou (alebo vedľa nej) zostane celá viditeľná.
  let hintBack = -1;   // kam sa stránka vráti po zavretí nápovedy
  function revealHint() {
    if (!S.hint) return;
    if (!PHONE.matches && !LAND.matches) { $('hintBox').scrollIntoView({ block: 'nearest' }); return; }
    const need = PHONE.matches ? 200 : 0;
    let r = $('board').getBoundingClientRect();
    if (r.top < 0 || r.bottom > viewH() - need) {
      if (hintBack < 0) hintBack = window.scrollY;
      window.scrollBy(0, r.top - 4);
    }
    r = $('board').getBoundingClientRect();
    const st = document.documentElement.style;
    st.setProperty('--sheet-top', (PHONE.matches ? Math.round(r.bottom) + 6 : 0) + 'px');
    st.setProperty('--sheet-left', (PHONE.matches ? 0 : Math.round(r.right) + 8) + 'px');
    $('hintText').scrollTop = 0;
  }

  // Veľkosť políčka na telefóne: celá hra aj s číselníkom a nástrojmi na jednu obrazovku.
  function fitPhone(N) {
    const app = getComputedStyle(document.querySelector('.app')), px = (k) => parseFloat(app[k]) || 0;
    const w = document.documentElement.clientWidth - px('paddingLeft') - px('paddingRight') - 14;
    const bar = document.querySelector('.bar').offsetHeight + 6, ctl = document.querySelector('.controls').offsetHeight + 6;
    const st = document.documentElement.style;
    let room, high = 0;
    st.setProperty('--extra', '0px');
    if (LAND.matches) room = Math.min(viewH() - px('paddingTop') - bar - 6, w * .56);
    else {
      high = viewH() - px('paddingTop') - ctl - bar - document.querySelector('.side').offsetHeight - 6 - 28;
      room = Math.min(w, Math.max(w * .8, high));
    }
    st.setProperty('--cell', Math.max(24, Math.min(58, Math.floor((room - 10 - N) / N))) + 'px');
    st.setProperty('--extra', Math.max(0, Math.min(14, Math.floor((high - room) / 2))) + 'px');   // na vyššom telefóne väčšie klávesy
  }

  function fit() {
    if (!S.G) return;
    if (PHONE.matches || LAND.matches) { fitPhone(S.G.N); revealHint(); return; }
    const N = S.G.N, narrow = window.innerWidth <= 760;
    const w = document.documentElement.clientWidth - 28 - (narrow ? 14 + 15 : 26 + 40);   // vrátane miesta na písmená riadkov
    // na počítači sa plocha s číselníkom a nástrojmi zmestí na výšku okna
    const h = narrow ? Infinity : Math.max(400, window.innerHeight - 220);
    const size = Math.floor((Math.min(w, h) - 10 - N) / N);
    document.documentElement.style.setProperty('--cell', Math.max(26, Math.min(58, size)) + 'px');
  }

  // Číslo, ktoré je práve vyznačené na ploche a na číselníku (0 = žiadne).
  const active = () => S.hint ? S.hint.d || 0 : (OPTS.Same && S.sel >= 0 && S.val[S.sel]) || S.digit;

  // Dlhé odvodenie by nikto nečítal: nad štyri vyškrtnutia sa ukážu len prvé tri.
  const shownPre = (h) => !h.pre ? [] : h.pre.length > 4 ? h.pre.slice(0, 3) : h.pre;

  function renderBoard() {
    if (!S.G) return;
    const t = L(), g = geo(), h = S.hint;
    const step = h && h.kind === 'step' ? h.step : null;
    const steps = step ? [...shownPre(h), step] : [];
    const showCand = steps.some((s) => s.elim.length) ? h.cand : null;   // nápoveda ukáže kandidátov, aj keď si ich hráč nepíše
    const src = {}, del = {};
    for (const s of steps) {
      for (const x of s.src) src[x.c] |= x.m;
      for (const x of s.elim) del[x.c] |= x.m;
    }
    const green = h && h.kind === 'boxes' ? h.boxes.map((b) => b.box) : [];
    const pill = {};                                              // bodky náročnosti patria hore do stredu štvorca
    if (green.length) for (const b of h.boxes) pill[g.units[2 * g.N + b.box][1]] = b.effort;
    const units = new Set(step ? [].concat(...step.units.map((u) => g.units[u])) : []);
    const act = active(), all = S.cand ? E.candidates(g, S.val) : null;
    S.cells.forEach((el, i) => {
      const v = S.val[i], given = !!S.G.puzzle[i], r = g.row[i], c = g.col[i];
      const cls = ['cell'];
      if (c && c % g.BW === 0) cls.push('bl');
      if (r && r % g.BH === 0) cls.push('bt');
      if (given) cls.push('given');
      const bad = v && !given && OPTS.Errors && v !== S.G.solution[i];
      if (bad) cls.push('bad');
      // bez zvýrazňovania chýb by farba tipu prezradila, že číslo je správne; vtedy sa ukáže až na konci
      const tip = v && S.guess[i] && OPTS.Guess && (OPTS.Errors || S.phase !== 'playing');
      if (tip) cls.push('tip');
      if (h) {
        if (units.has(i)) cls.push('unit');
        if (green.includes(g.box[i])) cls.push('hint-box');
        if (v && v === act) cls.push('same');
        if (step && step.place ? step.place.c === i : h.cells ? h.cells.includes(i) : false) cls.push('hint-target');
        else if (i in src) cls.push('hint-src');
      } else {
        if (v && v === act) cls.push('same');
        else if (OPTS.Related && S.sel >= 0 && (i === S.sel || g.sees(i, S.sel))) cls.push('rel');
        if (i === S.sel) cls.push('sel');
      }
      el.className = cls.join(' ');
      const m = v ? 0 : showCand ? showCand[i] : S.notes[i];
      const x = v || !all ? 0 : S.cut[i] & ~m & (OPTS.Auto ? all[i] : -1);   // preškrtnuté zostáva vidieť
      if (v) el.innerHTML = `<span class="val">${v}</span>`;
      else if (m | x) {
        let html = '<div class="notes">';
        for (let d = 1; d <= g.N; d++) {
          const b = E.bit(d);
          const k = x & b ? 'ncut' : !(m & b) ? '' : del[i] & b ? 'ndel' : src[i] & b ? 'nsrc' : d === act ? 'nsame' : '';
          html += `<span class="${k}">${(m | x) & b ? d : ''}</span>`;
        }
        el.innerHTML = html + '</div>';
      } else el.innerHTML = '';
      if (S.mark[i]) el.insertAdjacentHTML('afterbegin', '<i class="mk"></i>');   // pod číslicami, aby zostali čitateľné
      if (pill[i]) el.insertAdjacentHTML('beforeend', pillHtml(pill[i]));
      el.setAttribute('aria-selected', i === S.sel);
      el.setAttribute('aria-label', `${t.row} ${rowName(r, g.N)}, ${t.col} ${c + 1}: ${v ? v + (tip ? ' (' + t.tip + ')' : '') : (m | x ? t.cand + ' ' + E.digits(m).join(' ') + (x ? ', ' + t.crossed + ' ' + E.digits(x).join(' ') : '') : t.emptyCell)}${S.mark[i] ? ', ' + t.marked : ''}`);
    });
  }

  // Čo sa dá z plochy odvodiť práve teraz, technikami tejto obtiažnosti (nesprávne čísla sa neberú do úvahy).
  function knowNow() {
    const G = S.G;
    return E.knowledge(G.N, S.val.map((v, k) => v === G.solution[k] ? v : 0), S.known, G.level);
  }
  // Pre každé číslo počet prázdnych políčok, do ktorých sa dá hneď s istotou doplniť.
  let sureMemo = { key: '', n: [] };
  function sureCounts() {
    const G = S.G, key = G.seed + G.diff + '|' + S.val + '|' + (S.known ? S.known.full + '|' + S.known.lazy : '');
    if (sureMemo.key !== key) {
      const know = knowNow(), n = new Array(G.N + 1).fill(0);
      S.val.forEach((v, i) => { if (!v && E.certain(G.N, know, i, G.solution[i])) n[G.solution[i]]++; });
      sureMemo = { key, n };
    }
    return sureMemo.n;
  }

  function renderPad() {
    if (!S.G) return;
    const N = S.G.N, t = L(), sure = OPTS.Counts && OPTS.Sure && S.phase === 'playing' ? sureCounts() : null;
    $('pad').className = 'pad' + (S.mode === 'note' ? ' note' : '');
    for (const k of $('pad').querySelectorAll('[data-d]')) {
      const d = +k.dataset.d, left = Math.max(0, N - S.val.filter((v) => v === d).length);
      const now = sure && left ? Math.min(sure[d], left) : -1;
      k.innerHTML = d + (OPTS.Counts ? `<small>${now >= 0 ? now + '/' : ''}${left}</small>` : '');
      k.title = now >= 0 ? t.sureTitle(now, left) : '';
      k.setAttribute('aria-label', d);
      k.classList.toggle('on', d === active());
      k.setAttribute('aria-pressed', d === active());
      k.classList.toggle('done', OPTS.Counts && !left);
    }
    $('noteBtn').setAttribute('aria-pressed', S.mode === 'note');
    $('candBtn').setAttribute('aria-pressed', candOn());
    $('eraseBtn').setAttribute('aria-pressed', S.brush === 'wipe');
    const m = $('markBtn'), marks = S.mark.filter(Boolean).length;   // počet značiek na ploche
    m.querySelector('small').textContent = marks;
    m.title = t.markTitle + ' · ' + t.markCount + ': ' + marks;
    m.setAttribute('aria-label', `${t.mark}, ${t.markCount}: ${marks}`);
    m.setAttribute('aria-pressed', S.brush === 'mark');
    m.classList.toggle('on', S.brush === 'mark');
    $('undoBtn').disabled = !S.undo.length;
    $('redoBtn').disabled = !S.redo.length;
  }

  function renderBar() {
    if (!S.G) return;
    const t = L();
    $('cellsLeft').textContent = String(S.val.filter((v) => !v).length).padStart(2, '0');
    $('time').textContent = OPTS.Timer ? fmt(S.elapsed) : '–:––';
    $('gameName').textContent = t.names[S.diff];
    $('codeTag').textContent = gameCode();
  }

  function renderStatus() {
    const t = L(), s = S.status, el = $('status');
    if (!s) { el.innerHTML = '&nbsp;'; return; }
    el.textContent = typeof t[s.key] === 'function' ? t[s.key]({ ...s.p, t: fmt(s.p.t) }) : t[s.key];
    el.className = 'status' + (s.cls ? ' ' + s.cls : '');
  }

  const dots = (n) => '●'.repeat(n) + '○'.repeat(4 - n);
  // Zelený štítok: stačia čísla na ploche. Oranžový: treba vyškrtávať kandidátov.
  const pillHtml = (n) => `<span class="pill${n > 2 ? ' elim' : ''}" aria-hidden="true">${dots(n)}</span>`;
  const dotsLegend = (boxes) => {
    const t = L(), has = [...new Set(boxes.map((b) => b.effort))].sort();
    const part = (title, list) => list.length ? `<b>${title}</b>` + list.map((n) => `<span class="leg">${pillHtml(n)}<span>${t.hintDots[n]}</span></span>`).join('') : '';
    return part(t.hintNoCand, has.filter((n) => n < 3)) + part(t.hintCand, has.filter((n) => n > 2));
  };

  function renderHint() {
    const h = S.hint, t = L();
    $('hintBox').hidden = !h;
    $('hintBtn').setAttribute('aria-pressed', !!h);   // modré, kým je nápoveda otvorená
    if (!h) {
      if (hintBack >= 0) window.scrollTo(0, hintBack);
      hintBack = -1;
      return;
    }
    $('hintApply').hidden = h.kind === 'none' || h.kind === 'boxes';
    if (h.kind === 'boxes') {
      $('hintLvl').textContent = t.hintFor(h.d);
      $('hintText').textContent = h.boxes.length ? t.hintBoxes(h.d, h.boxes.length)
        : S.val.filter((v) => v === h.d).length >= S.G.N ? t.hintDone(h.d) : t.hintNoBox(h.d);
      if (h.boxes.length) $('hintText').insertAdjacentHTML('beforeend', dotsLegend(h.boxes));
    } else if (h.kind === 'step') {
      const pre = h.pre || [], all = [...pre, h.step], text = t.hintText(h.step, S.G.N);
      $('hintLvl').textContent = t.levelLabel(Math.max(...all.map((s) => s.level)), [...new Set(all.map((s) => t.techs[s.tech]))].join(', '));
      $('hintText').textContent = (h.earlier ? [t.hintEarlier] : [])
        .concat(shownPre(h).map((s, k) => `${k + 1}. ${t.hintText(s, S.G.N)}`),
          pre.length > shownPre(h).length ? t.hintLong(pre.length) : [], pre.length ? t.hintThen + text : text).join('\n');
    } else {
      $('hintLvl').textContent = h.kind === 'none' ? '' : t.hintFix;
      $('hintText').textContent = h.kind === 'none' ? t.hintNone : h.kind === 'wrong' ? t.hintWrong(h.cells.length) : t.hintMissing;
    }
  }

  function renderInfo() {
    const t = L();
    if (S.G) {
      $('statsText').innerHTML = t.stats({
        clues: S.G.clues, level: S.G.level, score: t.num(S.G.score),
        list: E.TECHS.filter((k) => S.G.counts[k]).map((k) => `${t.techs[k]} ${S.G.counts[k]}×`).join(' · '),
      });
    }
  }

  function renderAll() {
    $('diff').value = S.diff;
    renderBoard(); renderPad(); renderBar(); renderStatus(); renderHint(); renderInfo();
  }

  function applyLanguage() {
    const t = L();
    document.documentElement.lang = lang;
    document.title = t.docTitle;
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t[el.dataset.i18n]; });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t[el.dataset.i18nHtml]; });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t[el.dataset.i18nTitle]; });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t[el.dataset.i18nAria]); });
    $('board').setAttribute('aria-label', t.boardLabel);
    document.querySelectorAll('.lang-btn').forEach((b) => b.classList.toggle('active', b.dataset.lang === lang));
    $('appVersion').textContent = `${APP_VERSION} · ${APP_DATE} · ${IS_STANDALONE ? t.verApp : t.verWeb}`;
    renderInstallTip();
    renderAll();
    if (!$('winBox').hidden) renderWin();
    if (!$('histBox').hidden) renderHistory();
  }

  // ================================================================ ťahy
  const snap = () => ({ val: S.val.slice(), notes: S.notes.slice(), cut: S.cut.slice(), mark: S.mark.slice(), guess: S.guess.slice(), known: S.known, cand: S.cand, phase: S.phase });

  // Tipy sa zaznamenávajú aj pri vypnutej voľbe, aby po jej zapnutí bolo vidieť aj tie skoršie.
  const tipCount = () => OPTS.Guess ? S.guess.filter((x, i) => x && S.val[i]).length : 0;

  let verdict = '';           // hodnotenie práve doplneného čísla (kľúč hlášky), prázdne = niet čo hlásiť

  // Vykoná zmenu ako jeden vratný ťah.
  function move(fn) {
    if (S.phase !== 'playing') return;
    const before = snap();
    verdict = '';
    fn();
    if (['val', 'notes', 'cut', 'mark'].every((k) => S[k].every((x, i) => x === before[k][i])) && S.cand === before.cand) { select(S.sel); return; }
    S.undo.push(before);
    S.redo = [];
    S.moved = true;
    after();
    if (S.phase === 'playing' && OPTS.Guess && OPTS.Errors && verdict && !S.val.every(Boolean)) { S.status = { key: verdict, cls: verdict === 'stGuess' ? 'tip' : 'lose' }; renderStatus(); }
  }

  function after() {
    S.hint = null;
    const full = S.val.every(Boolean), ok = full && S.val.every((v, i) => v === S.G.solution[i]);
    if (S.phase === 'playing') {
      if (ok) win();
      else S.status = full ? { key: 'stFull', cls: 'lose' } : modeStatus();
    }
    renderAll();
    if (S.phase === 'won') { celebrate(); showWin(); }
    save();
  }
  const modeStatus = () => ({ key: S.brush === 'wipe' ? 'stWipe' : S.brush === 'mark' ? 'stMark' : S.mode === 'note' ? (S.cand ? 'stCut' : 'stNote') : OPTS.Fast ? 'stFast' : 'stStart' });

  function win() {
    S.phase = 'won';
    S.sel = -1; S.digit = 0; S.brush = '';
    S.undo = []; S.redo = [];
    S.status = { key: 'stWon', cls: 'win', p: { t: S.elapsed, hints: S.hints, tips: tipCount() } };
    record(false);
  }

  function celebrate() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const g = geo();
    S.cells.forEach((el, i) => { el.style.animationDelay = (g.row[i] + g.col[i]) * 40 + 'ms'; el.classList.add('win'); });
  }

  function put(i, d, byHint) {
    clearValue(i);
    const G = S.G;
    S.known = knowNow();
    const right = G.solution[i], sure = E.certain(G.N, S.known, i, right);
    if (!byHint) {
      if (d === right) verdict = sure ? '' : 'stGuess';
      else if (sure) verdict = 'stBadKnown';
      else {
        // vylúčené = vyškrtnuté z kandidátov, alebo má d isté miesto inde v tom istom riadku, stĺpci či štvorci
        const out = !(S.known.full[i] & S.known.lazy[i] & E.bit(d)) ||
          [...geo().peers[i]].some((p) => G.solution[p] === d && (S.val[p] === d || E.certain(G.N, S.known, p, d)));
        verdict = out ? 'stBadRuled' : 'stBadGuess';
      }
    }
    S.guess[i] = verdict === 'stGuess' || verdict === 'stBadGuess' ? 1 : 0;
    if (d !== right && S.errs !== null) S.errs++;
    S.val[i] = d;
    S.notes[i] = 0;
    if (OPTS.Auto) for (const p of geo().peers[i]) S.notes[p] &= ~E.bit(d);
  }

  // Čo v prázdnych políčkach chýba oproti všetkým možným kandidátom, to hráč vyškrtol.
  function deriveCut() {
    const all = E.candidates(geo(), S.val);
    S.val.forEach((v, i) => { if (!v) S.cut[i] = (S.cut[i] & ~all[i]) | (all[i] & ~S.notes[i]); });
  }

  // Pri zapnutých kandidátoch ich po zmazaní čísla d vráti do políčka a d do jeho riadka, stĺpca a štvorca.
  function restoreCandidates(i, d) {
    const all = E.candidates(geo(), S.val);
    S.notes[i] = all[i] & ~S.cut[i];
    for (const p of geo().peers[i]) if (!S.val[p]) S.notes[p] |= all[p] & E.bit(d) & ~S.cut[p];
  }

  function clearValue(i) {
    const d = S.val[i];
    if (S.val[i] && S.val[i] === S.G.solution[i]) S.known = null;   // vyškrtnutia mohli stáť na tomto čísle
    S.val[i] = 0;
    S.guess[i] = 0;
    S.mark[i] = 0;                   // zápis čísla značku prekryje
    if (d && S.cand) restoreCandidates(i, d);
  }

  function enter(d, forceNote, i = S.sel) {
    if (i < 0 || S.phase !== 'playing' || d > S.G.N) return;
    if (S.G.puzzle[i]) return;
    if (S.mode === 'note' || forceNote) {
      const b = E.bit(d);
      if (S.val[i]) return;
      if (!S.cand) move(() => { S.notes[i] ^= b; });                      // vlastné čísla ceruzkou
      else if ((S.notes[i] | S.cut[i]) & b) move(() => {                  // vrstva nad kandidátmi: preškrtnúť alebo vrátiť
        if (S.notes[i] & b) { S.notes[i] &= ~b; S.cut[i] |= b; } else { S.cut[i] &= ~b; S.notes[i] |= b & (OPTS.Auto ? E.candidates(geo(), S.val)[i] : -1); }
      });
    } else move(() => { if (S.val[i] === d) clearValue(i); else put(i, d); });
  }

  // Maže sa zhora: najprv značka, potom číslo alebo preškrtnutia.
  function erase(i = S.sel) {
    if (i < 0 || S.G.puzzle[i]) return;
    move(() => { if (S.mark[i]) S.mark[i] = 0; else if (S.val[i]) clearValue(i); else if (S.cand) { S.cut[i] = 0; S.notes[i] = E.candidates(geo(), S.val)[i]; } else S.notes[i] = 0; });
  }

  // Značka nahradí číslo, ktoré hráč doplnil; zadané čísla sa označiť nedajú.
  function setMark(i, x) {
    if (S.G.puzzle[i]) return;
    move(() => { if (S.val[i]) clearValue(i); S.mark[i] = x; });
  }

  // Kandidáti sú zapnutí, kým ich hráč nevypne.
  const candOn = () => S.cand && !S.val.every(Boolean);

  function fillCandidates() {
    const on = !candOn();
    move(() => {
      S.notes = on ? E.candidates(geo(), S.val).map((m, i) => m & ~S.cut[i]) : S.notes.map(() => 0);
      S.cand = on;
    });
  }

  function travel(from, to) {
    if (!from.length || S.phase === 'generating' || S.phase === 'won') return;
    to.push(snap());
    Object.assign(S, from.pop());
    if (S.phase === 'solved') S.status = { key: 'stSolved' };
    after();
  }

  function setMode(m) {
    S.mode = S.mode === m ? 'num' : m;
    if (S.phase === 'playing') S.status = modeStatus();
    renderPad(); renderStatus();
  }

  function restart() {
    if (S.phase === 'won' || S.phase === 'solved') {
      const G = S.G;
      begin(G, null, true);              // tie isté čísla druhý raz: čas sa neráta do poradia
      return;
    }
    move(() => { S.val = S.G.puzzle.slice(); S.notes = S.notes.map(() => 0); S.cut = S.cut.map(() => 0); S.mark = S.mark.map(() => 0); S.guess = S.guess.map(() => 0); S.known = null; S.cand = false; });
  }

  function solve() {
    if (S.phase !== 'playing') return;
    S.undo.push(snap());
    S.redo = [];
    S.guess = S.guess.map((x, i) => S.val[i] === S.G.solution[i] ? x : 0);
    S.val = S.G.solution.slice();
    S.mark = S.mark.map(() => 0);
    S.phase = 'solved';
    S.hints++;                       // ukázané riešenie sa vo výsledku ráta ako nápoveda
    S.status = { key: 'stSolved' };
    record(true);
    after();
  }

  // ---------------------------------------------------------------- nápoveda
  function showHint() {
    if (S.phase !== 'playing') return;
    if (S.hint) { closeHint(); return; }   // druhé stlačenie nápovedu skryje
    const d = S.brush ? 0 : active();
    S.hint = E.hint(S.G.N, S.val, S.G.solution, S.notes) || { kind: 'none' };
    if (d && S.hint.kind !== 'wrong') S.hint = { kind: 'boxes', d, boxes: sureBoxes(d) };   // so zvoleným číslom sa radí len s ním
    // znovu otvorená nápoveda v tej istej pozícii sa neráta dvakrát
    const pos = S.G.seed + '|' + S.val + '|' + S.notes;
    if (S.hint.kind !== 'none' && !(S.hint.boxes && !S.hint.boxes.length)) {
      if (pos !== S.hintPos) S.hints++;
      S.hintPos = pos;
    }
    S.digit = S.hint.d || 0; S.brush = '';
    if (S.hint.d) S.sel = -1;
    refreshMode();
    if (S.hint.kind === 'step' && S.hint.step.place) S.sel = S.hint.step.place.c;
    renderBoard(); renderPad(); renderHint(); save();
    revealHint();
  }
  // Štvorce, v ktorých sa dá d hneď určiť, aj s políčkom (rovnaký výpočet ako počty na číselníku).
  function sureBoxes(d) {
    const G = S.G, know = knowNow(), out = [];
    S.val.forEach((v, c) => {
      if (v || G.solution[c] !== d || !E.certain(G.N, know, c, d)) return;
      const x = E.explain(G.N, S.val, G.solution, S.notes, know, G.level, c, d);
      if (x) out.push({ box: geo().box[c], c, x, effort: E.effort(G.N, x) });
    });
    return out;
  }
  // Druhý stupeň: presné miesto v štvorci a prečo práve tam.
  function openBox(b) {
    S.hint = { kind: 'step', d: S.hint.d, ...b.x };
    S.sel = b.c;
    renderBoard(); renderPad(); renderHint();
    revealHint();
  }
  function closeHint() {
    if (S.hint) select(-1);   // zruší aj označenie políčka, ktoré nápoveda vybrala
  }
  function applyHint() {
    const h = S.hint;
    if (!h || h.kind === 'none' || h.kind === 'boxes') return;
    move(() => {
      if (h.kind === 'wrong') for (const c of h.cells) clearValue(c);
      else if (h.kind === 'missing') { const all = E.candidates(geo(), S.val); for (const c of h.cells) { S.notes[c] = all[c]; S.cut[c] = 0; } }
      else if (h.step.place) put(h.step.place.c, h.step.place.d, true);
      else { S.cand = true; S.notes = h.cand.map((m, i) => m & ~S.cut[i]); for (const e of h.step.elim) S.notes[e.c] &= ~e.m; deriveCut(); }
    });
  }

  // ================================================================ vstup
  function select(i) {
    S.sel = i;
    if (i >= 0 && S.val[i]) { S.digit = OPTS.Fast ? S.val[i] : 0; S.brush = ''; }   // vyznačí sa číslo z políčka
    S.hint = null;
    renderBoard(); renderPad(); renderHint();
  }
  $('board').addEventListener('click', (e) => {
    const t = e.target.closest('.cell');
    if (!t || S.phase === 'generating') return;
    clickCell(+t.dataset.i);
  });
  $('pad').addEventListener('click', (e) => { const k = e.target.closest('.key'); if (k) pressKey(k); });
  const pressKey = (k) => k.id === 'eraseBtn' ? pressErase() : k.id === 'markBtn' ? pressMark() : press(+k.dataset.d);

  function clickCell(i) {
    const v = S.val[i], own = S.phase === 'playing' && !S.G.puzzle[i];
    if (S.hint && S.hint.d) {                    // nápoveda pre jedno číslo
      const h = S.hint, b = h.kind === 'boxes' && h.boxes.find((x) => x.box === geo().box[i]);
      if (b) { openBox(b); return; }
      const hit = h.kind === 'step' && h.step.place.c === i;
      select(-1);
      if (hit && S.mode === 'num') enter(h.d, false, i);     // klik na ukázané miesto číslo rovno zapíše
      return;
    }
    if (OPTS.Fast && !S.hint) {
      if (S.phase === 'playing' && S.brush === 'mark' && !own) return;   // zadané číslo sa označiť nedá, voľba Značky zostáva
      if (own && (S.brush || S.digit)) {
        select(-1);
        if (S.brush === 'mark') setMark(i, S.mark[i] ? 0 : 1);
        else if (S.brush) erase(i);
        else if (v && S.mode === 'num') move(() => clearValue(i));
        else enter(S.digit, false, i);
        return;
      }
      if (v) {                                   // klik na číslo na ploche ho zvolí
        S.digit = S.digit === v ? 0 : v;
        S.brush = '';
        refreshMode();
        select(-1);
        return;
      }
    }
    select(i === S.sel && !S.hint ? -1 : i);     // druhý klik označenie zruší
  }
  function refreshMode() { if (S.phase === 'playing') S.status = modeStatus(); renderStatus(); }

  // Číselník: do označeného prázdneho políčka číslo zapíše, inak ho zvolí (a vyznačí na ploche).
  function press(d) {
    if (!S.G || S.phase === 'generating' || d > S.G.N) return;
    const i = S.sel;
    S.brush = '';
    if (S.phase === 'playing' && i >= 0 && !S.val[i]) {
      S.digit = d;
      if (OPTS.Fast && S.mode === 'num') S.sel = -1;
      enter(d, false, i);
      return;
    }
    S.digit = active() === d ? 0 : d;            // druhé kliknutie voľbu zruší
    refreshMode();
    select(-1);
  }
  // Zmazať: vyprázdni označené políčko; v rýchlom ovládaní sa inak zapne mazanie klikaním.
  function pressErase() {
    const i = S.sel;
    if (!OPTS.Fast || (i >= 0 && !S.G.puzzle[i] && (S.mark[i] || S.val[i] || S.notes[i]))) { erase(); return; }
    if (S.phase !== 'playing') return;
    toggleBrush('wipe');
  }
  // Značka: označí vybrané políčko; v rýchlom ovládaní sa inak zapne značkovanie klikaním.
  function pressMark() {
    if (S.phase !== 'playing') return;
    const i = S.sel;
    if (i >= 0) setMark(i, S.mark[i] ? 0 : 1);
    else if (OPTS.Fast) toggleBrush('mark');
  }
  function toggleBrush(b) {
    S.brush = S.brush === b ? '' : b;
    S.digit = 0;
    refreshMode();
    select(-1);
  }

  // ---------------------------------------------------------------- ťahanie z číselníka na plochu
  // Zdroj je číslo, Značka alebo Zmazať. Voľba na číselníku sa ťahaním nemení.
  let drag = null, swallow = false;
  const DRAG_SRC = '#pad .key, #eraseBtn';

  function canDrop(k, i) {
    return !S.G.puzzle[i] && (!k.dataset.d || S.mode === 'num' || !S.val[i]);
  }
  function drop(k, i) {
    const d = +k.dataset.d;
    S.sel = -1;
    if (k.id === 'markBtn') setMark(i, 1);
    else if (k.id === 'eraseBtn') erase(i);
    else if (S.mode === 'note' || S.val[i] !== d) enter(d, false, i);    // rovnaké číslo nechá tak
    else select(-1);
  }
  function endDrag() {
    if (!drag) return;
    if (drag.ghost) drag.ghost.remove();
    if (drag.over >= 0 && S.cells[drag.over]) S.cells[drag.over].classList.remove('drop');
    document.body.classList.remove('dragging');
    drag = null;
  }
  function moveDrag(e) {
    const g = drag;
    if (!g.ghost) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 8) return;
      g.ghost = document.createElement('div');
      g.ghost.className = 'ghost' + (g.key.id === 'markBtn' ? ' mark' : '');
      g.ghost.innerHTML = g.key.id === 'eraseBtn' ? g.key.querySelector('svg').outerHTML : g.key.id === 'markBtn' ? '' : g.key.dataset.d;
      document.body.appendChild(g.ghost);
      document.body.classList.add('dragging');
    }
    // Pod prstom by cieľ nebolo vidieť: prvok sa nesie nad ním a platí políčko pod prvkom. Pri dolnom okraji obrazovky odstup klesá na nulu.
    const up = e.pointerType === 'touch' ? Math.max(0, Math.min(46, window.innerHeight - e.clientY)) : 0;
    const x = e.clientX, y = e.clientY - up;
    g.ghost.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    const el = document.elementFromPoint(x, y), cell = el && el.closest('.board .cell');
    const over = cell && canDrop(g.key, +cell.dataset.i) ? +cell.dataset.i : -1;
    if (over !== g.over) {
      if (g.over >= 0) S.cells[g.over].classList.remove('drop');
      if (over >= 0) S.cells[over].classList.add('drop');
      g.over = over;
    }
  }
  document.querySelector('.side').addEventListener('pointerdown', (e) => {
    const key = e.target.closest(DRAG_SRC);
    if (!key || drag || e.button || !e.isPrimary || S.phase !== 'playing' || dialogOpen()) return;
    drag = { key, id: e.pointerId, x: e.clientX, y: e.clientY, ghost: null, over: -1 };
    try { key.setPointerCapture(e.pointerId); } catch (err) { /* ukazovateľ už neexistuje */ }
  });
  window.addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id) moveDrag(e); });
  window.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.ghost) moveDrag(e);
    const { key, ghost, over } = drag;
    endDrag();
    if (!ghost) return;                          // obyčajný klik vybaví udalosť click
    swallow = true;
    setTimeout(() => { swallow = false; }, 50);
    const r = key.getBoundingClientRect();
    if (over >= 0 && S.phase === 'playing') drop(key, over);
    else if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) pressKey(key);   // prst sa len pošmykol
  });
  window.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) endDrag(); });
  window.addEventListener('blur', endDrag);
  // po pustení ťahaného prvku príde ešte click na klávese, ktorý by ju stlačil
  window.addEventListener('click', (e) => { if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); } }, true);
  // Klávesnica navyše prepíše aj číslo, ktoré hráč doplnil.
  function typeDigit(d, note) {
    if (S.phase === 'playing' && S.sel >= 0 && !S.G.puzzle[S.sel]) { if (!note) { S.digit = d; S.brush = ''; } enter(d, note); }
    else if (!note) press(d);
  }

  const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, select, textarea') || !S.G) return;
    if (dialogOpen()) {
      if (e.key === 'Escape') { if (!$('histBox').hidden) closeHistory(); $('confirm').hidden = $('codeBox').hidden = $('winBox').hidden = true; }
      else if (e.key.toLowerCase() === 'n' && !$('winBox').hidden && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); askNew(); }
      return;
    }
    const k = e.key.toLowerCase();
    if (e.metaKey || e.ctrlKey) {
      if (k === 'z') { e.preventDefault(); if (e.shiftKey) travel(S.redo, S.undo); else travel(S.undo, S.redo); }
      else if (k === 'y') { e.preventDefault(); travel(S.redo, S.undo); }
      return;
    }
    if (e.altKey || S.phase === 'generating') return;
    // e.code: číselný rad funguje aj na slovenskej klávesnici (+ľščťžýáí)
    const dig = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
    if (dig) { e.preventDefault(); if (+dig[1]) typeDigit(+dig[1], e.shiftKey); else pressErase(); return; }
    if (ARROWS[e.key]) {
      e.preventDefault();
      const N = S.G.N, [dr, dc] = ARROWS[e.key];
      if (S.sel < 0) select(0);
      else select((Math.floor(S.sel / N) + dr + N) % N * N + (S.sel % N + dc + N) % N);
      return;
    }
    if (e.key === 'Enter') { if (S.hint && !e.target.closest('button')) { e.preventDefault(); applyHint(); } return; }
    const act = {
      backspace: pressErase, delete: pressErase, p: () => setMode('note'), m: pressMark, k: fillCandidates,
      h: showHint, n: askNew, z: () => travel(S.undo, S.redo), y: () => travel(S.redo, S.undo),
      escape: () => { if (drag) endDrag(); else if (S.hint) closeHint(); else { S.digit = 0; S.brush = ''; refreshMode(); select(-1); } },
    }[k];
    if (act) { e.preventDefault(); act(); }
  });

  const on = (id, fn) => $(id).addEventListener('click', fn);
  on('installBtn', () => { const e = installEvent; installEvent = null; renderInstallTip(); if (e) e.prompt(); });
  on('installClose', () => { store.set('install-dismissed', 1); renderInstallTip(); });
  on('newGame', askNew);
  on('confirmYes', () => { $('confirm').hidden = true; onYes(); });
  on('codeBtn', () => { if ($('codeBox').hidden) openCodeBox(); else $('codeBox').hidden = true; });
  on('codeTag', openCodeBox);
  on('histBtn', () => openHistory());
  on('winHist', () => openHistory());
  on('winPub', publishFromWin);
  on('netPub', () => { const e = nextNet(); if (!e) return; openNet('pub', e.run); renderNet(); $('netName').focus(); });
  on('netRename', () => { openNet('name'); renderNet(); $('netName').focus(); });
  on('netCancel', () => { openNet(''); renderNet(); });
  $('netForm').addEventListener('submit', (e) => { e.preventDefault(); sendNet(); });
  on('netOut', () => { Net.signOut(); netState.msg = ''; renderNet(); });
  $('netName').addEventListener('input', () => { if (netState.msg) { netState.msg = ''; renderNet(); } });
  on('netDel', () => { openNet('del'); renderNet(); $('netDelNo').focus(); });
  on('netDelNo', () => { openNet(''); renderNet(); });
  on('netDelYes', () => netJob({ act: 'del', name: '' }));
  on('winNew', askNew);
  on('winClose', () => { $('winBox').hidden = true; });
  on('histClose', closeHistory);
  on('histClear', () => askClear(true));
  on('histNo', () => { askClear(false); $('histClose').focus(); });
  on('histYes', () => { store.set('history', []); askClear(false); renderHistory(); $('histClose').focus(); });
  $('histBox').addEventListener('click', (e) => {
    if (e.target === $('histBox')) { closeHistory(); return; }
    const row = e.target.closest('[data-diff]'), sort = e.target.closest('[data-sort]');
    if (!row && !sort || netState.busy) return;
    if (row) histDiff = row.dataset.diff;
    if (sort) histSort = sort.dataset.sort;
    openNet('');
    askClear(false);
    renderHistory();
    if (histSort === 'net') loadNet();
    $('histBody').scrollTop = 0;
    if (row) $(histSort === 'net' ? 'netDiffs' : 'histTable').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  });
  on('codeCopy', copyCode);
  on('codeClose', () => { $('codeBox').hidden = true; });
  $('codeForm').addEventListener('submit', (e) => { e.preventDefault(); openCode(); });
  $('codeInput').addEventListener('keydown', (e) => { if (e.key === 'Escape') $('codeBox').hidden = true; });
  on('confirmNo', () => { $('confirm').hidden = true; });
  on('hintBtn', showHint);
  on('hintApply', applyHint);
  on('hintClose', closeHint);
  on('restartBtn', restart);
  on('solveBtn', solve);
  on('noteBtn', () => setMode('note'));
  on('candBtn', fillCandidates);
  on('eraseBtn', pressErase);
  on('undoBtn', () => travel(S.undo, S.redo));
  on('redoBtn', () => travel(S.redo, S.undo));

  // Uloží rozohranú hru a prejde na inú obtiažnosť.
  function switchTo(diff) {
    if (S.phase !== 'generating') save();
    S.phase = 'generating';
    S.diff = diff;
    start(false);
  }
  $('diff').addEventListener('change', (e) => { e.target.blur(); switchTo(e.target.value); });

  for (const k of Object.keys(OPTS)) {
    $('opt' + k).addEventListener('change', (e) => {
      OPTS[k] = e.target.checked;
      e.target.blur();
      store.set('options', { ...OPTS, ver: 2 });
      if (k === 'Fast') { S.digit = 0; S.brush = ''; S.sel = -1; refreshMode(); }
      if (k === 'Guess') {                       // hláška o tipe a počet tipov po dohraní
        if (S.phase === 'won') S.status.p.tips = tipCount();
        else if (S.phase === 'playing') S.status = modeStatus();
        renderStatus();
      }
      renderBoard(); renderPad(); renderBar();
    });
  }
  document.querySelectorAll('.lang-btn').forEach((b) => b.addEventListener('click', () => {
    lang = b.dataset.lang;
    store.set('lang', lang);
    if (location.search) history.replaceState(null, '', location.pathname);
    applyLanguage();
  }));
  window.addEventListener('resize', fit);
  for (const m of [PHONE, LAND]) m.addEventListener('change', () => { placeMenu(); fit(); });
  on('moreBtn', () => openMenu(!$('more').classList.contains('open')));
  document.addEventListener('click', (e) => { if (!e.target.closest('#moreBtn, .lang')) openMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') openMenu(false); });
  on('optsBtn', () => { $('opts').open = true; $('opts').scrollIntoView(); });
  on('helpBtn', () => $('help').scrollIntoView());
  placeMenu();

  // čas beží, len keď je hra viditeľná
  let last = performance.now();
  setInterval(() => {
    const now = performance.now(), dt = now - last;
    last = now;
    if (S.phase !== 'playing' || document.hidden || dialogOpen()) return;
    const s0 = Math.floor(S.elapsed / 1000);
    S.elapsed += Math.min(dt, 1000);
    const s1 = Math.floor(S.elapsed / 1000);
    if (s1 !== s0) { renderBar(); if (s1 % 10 === 0) save(); }
  }, 250);
  window.addEventListener('pagehide', save);

  // ================================================================ štart
  const { ver, ...opts } = store.get('options') || {};
  if (!ver) delete opts.Guess;                   // do v31 bolo rozpoznávanie tipov zapnuté samo, nie voľbou hráča
  Object.assign(OPTS, opts);
  for (const k of Object.keys(OPTS)) if ($('opt' + k)) $('opt' + k).checked = OPTS[k];
  const l = store.get('lang');
  if (T[l]) lang = l;
  const urlLang = new URLSearchParams(location.search).get('lang');   // odkaz ?lang=sk
  if (T[urlLang]) lang = urlLang;
  const cfg = store.get('settings') || {};
  if (E.DIFF[cfg.diff]) S.diff = cfg.diff;
  importOld();
  const back = Net.takeReturn();                  // návrat z prihlásenia cez Google
  if (back && T[back.job.lang]) store.set('lang', lang = back.job.lang);
  applyLanguage();
  S.phase = 'generating';
  start(false);
  if (back) finishReturn(back);

  window.__sdk = { S, E, enter, select };   // na ladenie z konzoly
})();
