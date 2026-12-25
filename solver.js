/* Sudoku bez hádania — riešič, generátor, nápoveda a kód Workera.
   Všetko je v jednej funkcii, aby sa z nej dal cez Blob vytvoriť Worker aj pri file://. */
function SudokuEngineFactory() {
  'use strict';

  // ---------------------------------------------------------------- geometria
  const geoms = {};
  function geom(N) {
    if (geoms[N]) return geoms[N];
    const BH = 3, BW = 3, C = N * N;
    const row = [], col = [], box = [], units = [];
    for (let u = 0; u < 3 * N; u++) units.push([]);
    for (let i = 0; i < C; i++) {
      const r = Math.floor(i / N), c = i % N;
      const b = Math.floor(r / BH) * (N / BW) + Math.floor(c / BW);
      row.push(r); col.push(c); box.push(b);
      units[r].push(i); units[N + c].push(i); units[2 * N + b].push(i);   // riadky, stĺpce, štvorce
    }
    const sees = (a, b) => a !== b && (row[a] === row[b] || col[a] === col[b] || box[a] === box[b]);
    const peers = [];
    for (let i = 0; i < C; i++) {
      peers.push([]);
      for (let j = 0; j < C; j++) if (sees(i, j)) peers[i].push(j);
    }
    return (geoms[N] = { N, BH, BW, C, row, col, box, units, peers, sees, full: (1 << N) - 1 });
  }

  // ---------------------------------------------------------------- pomocné
  const bit = (d) => 1 << (d - 1);
  function count(m) { let n = 0; while (m) { m &= m - 1; n++; } return n; }
  function digits(m) { const r = []; for (let d = 1; m; d++, m >>= 1) if (m & 1) r.push(d); return r; }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // zavolá fn pre každú k-prvkovú kombináciu; skončí, keď fn vráti hodnotu
  function combos(arr, k, fn) {
    const pick = [];
    function rec(from) {
      if (pick.length === k) return fn(pick) || null;
      for (let i = from; i <= arr.length - (k - pick.length); i++) {
        pick.push(arr[i]);
        const r = rec(i + 1);
        pick.pop();
        if (r) return r;
      }
      return null;
    }
    return rec(0);
  }

  function candidates(g, val) {
    const cand = new Array(g.C).fill(0);
    for (let i = 0; i < g.C; i++) {
      if (val[i]) continue;
      let m = g.full;
      for (const p of g.peers[i]) if (val[p]) m &= ~bit(val[p]);
      cand[i] = m;
    }
    return cand;
  }

  // ---------------------------------------------------------------- techniky
  // Krok: { tech, level, place: {c, d} | null, elim: [{c, m}], src: [{c, m}], units: [], ds: [] }
  // m je maska číslic; src sú políčka, z ktorých úvaha vychádza.
  const LEVEL = {
    fullHouse: 1, hiddenSingle: 1, nakedSingle: 1,
    pointing: 2, claiming: 2, nakedPair: 2, hiddenPair: 2,
    nakedTriple: 3, hiddenTriple: 3, nakedQuad: 3, xWing: 3,
    skyscraper: 4, xyWing: 4, xyzWing: 4, swordfish: 4,
  };
  const WEIGHT = {
    fullHouse: 0.1, hiddenSingle: 0.3, nakedSingle: 0.6,
    pointing: 2, claiming: 2.2, nakedPair: 2.5, hiddenPair: 3.2,
    nakedTriple: 4, hiddenTriple: 5, nakedQuad: 5.5, xWing: 5,
    skyscraper: 6.5, xyWing: 7, xyzWing: 8, swordfish: 8,
  };
  const TECHS = Object.keys(LEVEL);

  function mk(tech, o) {
    return Object.assign({ tech, level: LEVEL[tech], place: null, elim: [], src: [], units: [], ds: [] }, o);
  }
  const elims = (cand, cells, m) => cells.filter((c) => cand[c] & m).map((c) => ({ c, m: cand[c] & m }));

  // d má v oblasti u jediné miesto c; src sú políčka s číslom d, ktoré blokujú zvyšok oblasti
  function hiddenAt(g, val, u, c, d) {
    const block = new Set();
    for (const x of g.units[u]) {
      if (val[x] || x === c) continue;
      const p = g.peers[x].find((y) => val[y] === d);
      if (p !== undefined) block.add(p);
    }
    return mk('hiddenSingle', { place: { c, d }, units: [u], src: [...block].map((x) => ({ c: x, m: 0 })) });
  }

  function findSingles(g, val, cand) {
    const N = g.N;
    for (let u = 0; u < 3 * N; u++) {
      let e = -1, n = 0;
      for (const c of g.units[u]) if (!val[c]) { e = c; n++; }
      if (n === 1 && cand[e]) return mk('fullHouse', { place: { c: e, d: digits(cand[e])[0] }, units: [u] });
    }
    // najprv štvorce, tie sa hľadajú očami najľahšie
    for (let k = 0; k < 3 * N; k++) {
      const u = (k + 2 * N) % (3 * N);
      let once = 0, twice = 0;
      for (const c of g.units[u]) { twice |= once & cand[c]; once |= cand[c]; }
      const only = once & ~twice;
      if (only) {
        const d = digits(only)[0];
        const c = g.units[u].find((x) => cand[x] & bit(d));
        return hiddenAt(g, val, u, c, d);
      }
    }
    for (let c = 0; c < g.C; c++) {
      if (cand[c] && !(cand[c] & (cand[c] - 1))) return mk('nakedSingle', { place: { c, d: digits(cand[c])[0] } });
    }
    return null;
  }

  function findLocked(g, val, cand) {
    const N = g.N;
    for (const pointing of [true, false]) {
      for (let k = 0; k < (pointing ? N : 2 * N); k++) {
        const u = pointing ? 2 * N + k : k;
        for (let d = 1; d <= N; d++) {
          const cs = g.units[u].filter((c) => cand[c] & bit(d));
          if (cs.length < 2) continue;
          const others = pointing
            ? [g.row[cs[0]], N + g.col[cs[0]]] : [2 * N + g.box[cs[0]]];
          for (const v of others) {
            if (!cs.every((c) => g.units[v].includes(c))) continue;
            const el = elims(cand, g.units[v].filter((c) => !cs.includes(c)), bit(d));
            if (el.length) {
              return mk(pointing ? 'pointing' : 'claiming',
                { elim: el, src: cs.map((c) => ({ c, m: bit(d) })), units: [u, v], ds: [d] });
            }
          }
        }
      }
    }
    return null;
  }

  // Skupiny sa skladajú len z nevyriešených políčok a číslic (aspoň 2 možnosti); jednotlivé rieši findSingles.
  function findNaked(g, val, cand, k, tech) {
    for (let u = 0; u < 3 * g.N; u++) {
      const free = g.units[u].filter((c) => cand[c]);
      if (free.length <= k) continue;
      const r = combos(free.filter((c) => count(cand[c]) >= 2 && count(cand[c]) <= k), k, (cs) => {
        let m = 0;
        for (const c of cs) m |= cand[c];
        if (count(m) !== k) return null;
        // všetky políčka, ktoré vidia celú skupinu (dvojica môže ležať v riadku aj v štvorci)
        const all = [];
        for (let c = 0; c < g.C; c++) if (cand[c] && cs.every((x) => g.sees(x, c))) all.push(c);
        const el = elims(cand, all, m);
        return el.length ? mk(tech, { elim: el, src: cs.map((c) => ({ c, m: cand[c] })), units: [u], ds: digits(m) }) : null;
      });
      if (r) return r;
    }
    return null;
  }

  function findHidden(g, val, cand, k, tech) {
    for (let u = 0; u < 3 * g.N; u++) {
      const free = g.units[u].filter((c) => cand[c]);
      if (free.length <= k) continue;
      const ds = [];
      for (let d = 1; d <= g.N; d++) {
        const n = free.filter((c) => cand[c] & bit(d)).length;
        if (n >= 2 && n <= k) ds.push(d);
      }
      const r = combos(ds, k, (pick) => {
        const m = pick.reduce((a, d) => a | bit(d), 0);
        const cs = free.filter((c) => cand[c] & m);
        if (cs.length !== k) return null;
        const el = elims(cand, cs, g.full & ~m);
        return el.length ? mk(tech, { elim: el, src: cs.map((c) => ({ c, m: cand[c] & m })), units: [u], ds: pick.slice() }) : null;
      });
      if (r) return r;
    }
    return null;
  }

  function findFish(g, val, cand, k, tech) {
    const N = g.N;
    for (let d = 1; d <= N; d++) {
      for (const base of [0, N]) {
        const cross = base ? g.row : g.col, crossBase = base ? 0 : N;
        const lines = [];
        for (let u = base; u < base + N; u++) {
          const cs = g.units[u].filter((c) => cand[c] & bit(d));
          if (cs.length >= 2 && cs.length <= k) lines.push({ u, cs });
        }
        const r = combos(lines, k, (ls) => {
          const cs = [].concat(...ls.map((l) => l.cs));
          const cov = [...new Set(cs.map((c) => cross[c]))].sort((a, b) => a - b);
          if (cov.length !== k) return null;
          const others = [].concat(...cov.map((x) => g.units[crossBase + x])).filter((c) => !cs.includes(c));
          const el = elims(cand, others, bit(d));
          return el.length ? mk(tech, {
            elim: el, src: cs.map((c) => ({ c, m: bit(d) })), ds: [d],
            units: ls.map((l) => l.u).concat(cov.map((x) => crossBase + x)),
          }) : null;
        });
        if (r) return r;
      }
    }
    return null;
  }

  // dva riadky (stĺpce) s práve dvoma miestami pre d, jeden koniec majú spoločný
  function findSkyscraper(g, val, cand) {
    const N = g.N;
    for (let d = 1; d <= N; d++) {
      for (const base of [0, N]) {
        const cross = base ? g.row : g.col, crossBase = base ? 0 : N;
        const lines = [];
        for (let u = base; u < base + N; u++) {
          const cs = g.units[u].filter((c) => cand[c] & bit(d));
          if (cs.length === 2) lines.push({ u, cs });
        }
        const r = combos(lines, 2, ([p, q]) => {
          for (const i of [0, 1]) for (const j of [0, 1]) {
            if (cross[p.cs[i]] !== cross[q.cs[j]]) continue;
            const a = p.cs[1 - i], b = q.cs[1 - j];
            if (cross[a] === cross[b]) continue;
            const el = elims(cand, g.peers[a].filter((c) => g.sees(c, b)), bit(d));
            if (el.length) return mk('skyscraper', {
              elim: el, ds: [d], units: [p.u, q.u, crossBase + cross[p.cs[i]]],
              src: [a, b, p.cs[i], q.cs[j]].map((c) => ({ c, m: bit(d) })),
            });
          }
          return null;
        });
        if (r) return r;
      }
    }
    return null;
  }

  // stred {x,y} (alebo {x,y,z}), krídla {x,z} a {y,z}; z zmizne tam, kam vidia všetky
  function findWing(g, val, cand, xyz) {
    const need = xyz ? 3 : 2;
    for (let p = 0; p < g.C; p++) {
      if (count(cand[p]) !== need) continue;
      const wings = g.peers[p].filter((c) => count(cand[c]) === 2 &&
        (xyz ? (cand[c] & ~cand[p]) === 0 : count(cand[c] & cand[p]) === 1));
      const r = combos(wings, 2, ([a, b]) => {
        const z = cand[a] & cand[b];
        if (count(z) !== 1) return null;
        if (xyz ? (cand[a] | cand[b]) !== cand[p] : (z & cand[p]) || ((cand[a] | cand[b]) & cand[p]) !== cand[p]) return null;
        const all = [];
        for (const c of g.peers[a]) if (g.sees(c, b) && c !== p && (!xyz || g.sees(c, p))) all.push(c);
        const el = elims(cand, all, z);
        return el.length ? mk(xyz ? 'xyzWing' : 'xyWing',
          { elim: el, src: [p, a, b].map((c) => ({ c, m: cand[c] })), ds: digits(z) }) : null;
      });
      if (r) return r;
    }
    return null;
  }

  const FINDERS = [
    [1, findSingles],
    [2, findLocked],
    [2, (g, v, c) => findNaked(g, v, c, 2, 'nakedPair')],
    [2, (g, v, c) => findHidden(g, v, c, 2, 'hiddenPair')],
    [3, (g, v, c) => findNaked(g, v, c, 3, 'nakedTriple')],
    [3, (g, v, c) => findHidden(g, v, c, 3, 'hiddenTriple')],
    [3, (g, v, c) => findFish(g, v, c, 2, 'xWing')],
    [3, (g, v, c) => findNaked(g, v, c, 4, 'nakedQuad')],
    [4, findSkyscraper],
    [4, (g, v, c) => findWing(g, v, c, false)],
    [4, (g, v, c) => findWing(g, v, c, true)],
    [4, (g, v, c) => findFish(g, v, c, 3, 'swordfish')],
  ];
  const MAX_LEVEL = 4;

  function nextStep(g, val, cand, maxLevel) {
    for (const [lvl, fn] of FINDERS) {
      if (lvl > maxLevel) return null;
      const s = fn(g, val, cand);
      if (s) return s;
    }
    return null;
  }

  function applyStep(g, val, cand, s) {
    if (s.place) {
      const { c, d } = s.place;
      val[c] = d; cand[c] = 0;
      for (const p of g.peers[c]) cand[p] &= ~bit(d);
    }
    for (const e of s.elim) cand[e.c] &= ~e.m;
  }

  // Logické riešenie. Ak sa zadanie takto vyrieši, má zároveň práve jedno riešenie.
  function solveLogic(N, givens, maxLevel, onStep) {
    const g = geom(N), val = givens.slice(), cand = candidates(g, val);
    const counts = {};
    let level = 0, score = 0, left = val.filter((v) => !v).length;
    while (left) {
      const s = nextStep(g, val, cand, maxLevel || MAX_LEVEL);
      if (!s) return { ok: false, val, level, score, counts };
      if (onStep) onStep(s, val, cand);
      applyStep(g, val, cand, s);
      if (s.place) left--;
      counts[s.tech] = (counts[s.tech] || 0) + 1;
      level = Math.max(level, s.level);
      score += WEIGHT[s.tech];
    }
    return { ok: true, val, level, score, counts };
  }

  // Hrubá sila: nájde najviac `limit` riešení (v poradí podľa rnd, ak je zadané).
  function bruteForce(N, givens, limit, rnd) {
    const g = geom(N), val = givens.slice(), out = [];
    (function rec() {
      let best = -1, bm = 0, bn = 99;
      for (let i = 0; i < g.C; i++) {
        if (val[i]) continue;
        let m = g.full;
        for (const p of g.peers[i]) if (val[p]) m &= ~bit(val[p]);
        const n = count(m);
        if (n < bn) { best = i; bm = m; bn = n; if (n <= 1) break; }
      }
      if (best < 0) { out.push(val.slice()); return; }
      const ds = digits(bm);
      if (rnd) shuffle(ds, rnd);
      for (const d of ds) {
        val[best] = d; rec(); val[best] = 0;
        if (out.length >= limit) return;
      }
    })();
    return out;
  }

  // ---------------------------------------------------------------- generátor
  // level = technika, ktorú zadanie naozaj potrebuje; clues = kde prestať odoberať čísla;
  // pool = z koľkých vyhovujúcich zadaní sa vyberie najťažšie.
  const DIFF = {
    easy:   { N: 9, level: 1, clues: 40, pool: 1 },
    medium: { N: 9, level: 1, clues: 30, pool: 1 },
    hard:   { N: 9, level: 2, clues: 0, pool: 3 },
    expert: { N: 9, level: 3, clues: 0, pool: 3 },
    master: { N: 9, level: 4, clues: 0, pool: 3 },
  };

  // Verzia generátora. ZVÝŠIŤ pri každej zmene, po ktorej (diff, seed) dá iné zadanie (generátor, DIFF,
  // techniky, WEIGHT) – staré kódy sa potom odmietnu, namiesto toho, aby ticho otvorili iné zadanie.
  const GEN = 1;

  // Pre rovnaké (diff, seed) dá vždy rovnaké zadanie, nezávisle od rýchlosti počítača.
  function Generator(diff, seed) {
    const o = DIFF[diff], g = geom(o.N), rnd = mulberry32(seed);
    let tries = 0, found = 0, best = null;

    function attempt() {
      tries++;
      const solution = bruteForce(o.N, new Array(g.C).fill(0), 1, rnd)[0];
      const p = solution.slice();
      let clues = g.C;
      // odoberá sa stredovo súmerne; ostáva len to, čo sa dá vyriešiť dovolenými technikami
      const order = shuffle([...Array(Math.ceil(g.C / 2)).keys()], rnd);
      for (const i of order) {
        const j = g.C - 1 - i, n = i === j ? 1 : 2;
        if (clues - n < o.clues) continue;
        p[i] = p[j] = 0;
        if (solveLogic(o.N, p, o.level).ok) clues -= n;
        else { p[i] = solution[i]; p[j] = solution[j]; }
      }
      if (o.clues && clues > o.clues + 1) return;
      const r = solveLogic(o.N, p, o.level);
      if (r.level !== o.level) return;
      found++;
      if (!best || r.score > best.score) {
        best = { diff, seed, gen: GEN, N: o.N, puzzle: p, solution, clues, level: r.level, score: r.score, counts: r.counts };
      }
    }
    this.step = function (ms) {
      const t = Date.now();
      do attempt(); while (found < o.pool && Date.now() - t < ms);
      if (found < o.pool) return { done: false, tries, found, pool: o.pool };
      best.tries = tries;
      return { done: true, tries, found, pool: o.pool, result: best };
    };
  }
  const generateSync = (diff, seed) => new Generator(diff, seed).step(Infinity).result;

  // ---------------------------------------------------------------- kód zadania
  // 8 znakov Crockfordovej abecedy (bez I, L, O, U): 7 × 5 bitov = obtiažnosť a seed, posledný je kontrolný.
  const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', CODE_DIFFS = ['easy', 'medium', 'hard', 'expert', 'master'];
  const checkDigit = (ds) => ds.reduce((s, d, i) => s + (i + 2) * d, GEN) % 31;
  function codeOf(diff, seed) {
    let v = CODE_DIFFS.indexOf(diff) * 2 ** 32 + seed;
    const ds = [];
    for (let i = 0; i < 7; i++) { ds.unshift(v % 32); v = Math.floor(v / 32); }
    const s = [...ds, checkDigit(ds)].map((d) => ABC[d]).join('');
    return s.slice(0, 4) + '-' + s.slice(4);
  }
  // Vráti { diff, seed }, alebo null pri preklepe či kóde z inej verzie generátora.
  function parseCode(text) {
    const s = String(text).toUpperCase().replace(/[\s\-–—]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
    const ds = [...s].map((ch) => ABC.indexOf(ch));
    if (ds.length !== 8 || ds.includes(-1) || checkDigit(ds.slice(0, 7)) !== ds[7]) return null;
    const v = ds.slice(0, 7).reduce((a, d) => a * 32 + d, 0), diff = CODE_DIFFS[Math.floor(v / 2 ** 32)];
    return diff ? { diff, seed: v % 2 ** 32 } : null;
  }

  // ---------------------------------------------------------------- nápoveda
  // Vráti { kind: 'wrong', cells } | { kind: 'missing', cells } | { kind: 'step', step, cand } | null.
  // Poznámky hráča sa berú do úvahy, len keď sú vyplnené všade (inak nejde o úplných kandidátov).
  function hint(N, val, solution, notes) {
    const g = geom(N), wrong = [], missing = [];
    let complete = true;
    for (let i = 0; i < g.C; i++) {
      if (val[i]) { if (val[i] !== solution[i]) wrong.push(i); }
      else if (!notes[i]) complete = false;
      else if (!(notes[i] & bit(solution[i]))) missing.push(i);
    }
    if (wrong.length) return { kind: 'wrong', cells: wrong };
    if (complete && missing.length) return { kind: 'missing', cells: missing };
    const cand = candidates(g, val);
    if (complete) for (let i = 0; i < g.C; i++) cand[i] &= notes[i];
    const step = nextStep(g, val, cand, MAX_LEVEL);
    return step ? { kind: 'step', step, cand } : null;
  }

  // ---------------------------------------------------------------- tip alebo úvaha
  // Čo sa dá vyškrtnúť do úrovne maxLevel bez dopĺňania čísel. Dva pohľady:
  //   full – všetky vyškrtnutia, ktoré sa dajú nájsť;
  //   lazy – len tie, čo riešič potrebuje k najbližšiemu číslu (ďalšie vyškrtávanie môže
  //          zmenšiť dvojicu na jediné číslo a jej dôsledok by sa už nenašiel).
  // known = výsledok z predošlého ťahu (raz odvodené vyškrtnutia platia ďalej), alebo null.
  function knowledge(N, val, known, maxLevel) {
    const g = geom(N);
    const run = (prev, lazy) => {
      const cand = candidates(g, val);
      if (prev) for (let i = 0; i < g.C; i++) if (cand[i] && prev[i]) cand[i] &= prev[i];
      for (;;) {
        let s = null;
        if (lazy && findSingles(g, val, cand)) return cand;
        for (const [lvl, fn] of FINDERS) {
          if (fn === findSingles || lvl > maxLevel) continue;
          if ((s = fn(g, val, cand))) break;
        }
        if (!s) return cand;
        applyStep(g, val, cand, s);
      }
    };
    return { full: run(known && known.full, false), lazy: run(known && known.lazy, true) };
  }
  // Je d v políčku c isté (jediná možnosť alebo jediné miesto)?
  function certain(N, know, c, d) {
    const g = geom(N);
    return [know.full, know.lazy].some((cand) => cand[c] === bit(d) ||
      (!!(cand[c] & bit(d)) && g.units.some((u) => u.includes(c) && u.every((x) => x === c || !(cand[x] & bit(d))))));
  }

  // Dôvod, prečo d patrí práve do políčka c, ak je to z kandidátov hneď vidno (inak null).
  function singleAt(g, val, cand, c, d) {
    if (!(cand[c] & bit(d))) return null;
    const us = [2 * g.N + g.box[c], g.row[c], g.N + g.col[c]];   // štvorec, riadok, stĺpec
    for (const u of us) if (g.units[u].every((x) => x === c || val[x])) return mk('fullHouse', { place: { c, d }, units: [u] });
    for (const u of us) if (g.units[u].every((x) => x === c || !(cand[x] & bit(d)))) return hiddenAt(g, val, u, c, d);
    return cand[c] === bit(d) ? mk('nakedSingle', { place: { c, d } }) : null;
  }

  // Vysvetlí, prečo d patrí do c: { pre, step, cand, earlier }, alebo null.
  // pre sú len tie vyškrtnutia, ktoré sú na to naozaj potrebné, v poradí; cand sú kandidáti pred nimi.
  // notes = poznámky hráča (použijú sa, ak sú úplné a správne), known ako v knowledge().
  // earlier = úvaha stojí aj na vyškrtnutiach z predošlých ťahov, ktoré sa z plochy už nedajú zopakovať.
  function explain(N, val, solution, notes, known, maxLevel, c, d) {
    const g = geom(N), base = candidates(g, val);
    const direct = singleAt(g, val, base, c, d);
    if (direct) return { pre: [], step: direct, cand: base, earlier: false, direct: true };
    const starts = [{ cand: base }];
    if (notes && val.every((v, i) => v || (notes[i] & bit(solution[i])))) starts.unshift({ cand: base.map((m, i) => m & notes[i]) });
    if (known) for (const k of [known.lazy, known.full]) starts.push({ cand: base.map((m, i) => m & k[i]), earlier: true });
    // viac poradí techník, vyberie sa najkratšie vysvetlenie (všetky vedú k správnemu záveru)
    const fs = FINDERS.filter(([lvl, fn]) => fn !== findSingles && lvl <= maxLevel).map(([, fn]) => fn);
    const orders = [fs, fs.slice().reverse(), ...fs.slice(1).map((f) => [f, ...fs.filter((x) => x !== f)])];
    let best = null;
    for (const s0 of starts) {
      if (best && s0.earlier) break;
      for (const order of orders) {
        const cand = s0.cand.slice(), steps = [];
        let ok = false;
        while (!(ok = !!singleAt(g, val, cand, c, d))) {
          let s = null;
          for (const fn of order) if ((s = fn(g, val, cand))) break;
          if (!s) break;
          applyStep(g, val, cand, s);
          steps.push(s);
        }
        if (!ok) continue;
        const r = needed(g, val, s0.cand, steps, c, d);
        if (!best || r.pre.length < best.pre.length) best = { ...r, cand: s0.cand, earlier: !!s0.earlier };
      }
    }
    return best;
  }
  // Náročnosť vysvetlenia pre hráča: 1 = vidno priamo v štvorci (alebo posledné voľné políčko),
  // 2 = treba pozrieť riadok, stĺpec alebo samotné políčko, 3 = najviac dve ľahšie vyškrtnutia, 4 = viac alebo ťažšie.
  // 1 a 2 idú vždy len z čísel na ploche; čo stojí na kandidátoch (aj už vyškrtnutých hráčom), má aspoň 3.
  function effort(N, x) {
    if (!x.direct) return x.pre.length <= 2 && x.pre.every((s) => s.level <= 2) && !x.earlier ? 3 : 4;
    return x.step.tech === 'fullHouse' || (x.step.tech === 'hiddenSingle' && x.step.units[0] >= 2 * N) ? 1 : 2;
  }

  // Platí úvaha kroku s aj pri kandidátoch cand (keď sa niektoré skoršie kroky vynechajú)?
  function holds(g, cand, s) {
    const m = s.ds.reduce((a, d) => a | bit(d), 0), cs = s.src.map((x) => x.c);
    if (/^naked|^xyz?Wing/.test(s.tech)) return s.src.every((x) => !(cand[x.c] & ~x.m));
    const base = s.tech === 'skyscraper' ? 2 : /xWing|swordfish/.test(s.tech) ? s.units.length / 2 : 1;
    return s.units.slice(0, base).every((u) => g.units[u].every((c) => cs.includes(c) || !(cand[c] & m)));
  }
  // Vyhodí všetky kroky, bez ktorých sa d do c dá odvodiť tiež.
  function needed(g, val, start, steps, c, d) {
    const works = (list) => {
      const cand = start.slice();
      for (const s of list) { if (!holds(g, cand, s)) return false; applyStep(g, val, cand, s); }
      return singleAt(g, val, cand, c, d);
    };
    let out = steps;
    for (let i = steps.length - 1; i >= 0; i--) {
      const less = out.filter((s) => s !== steps[i]);
      if (works(less)) out = less;
    }
    return { pre: out, step: works(out) };
  }

  // ---------------------------------------------------------------- web worker
  function workerMain(scope) {
    let token = 0;
    scope.onmessage = function (e) {
      const my = ++token, gen = new Generator(e.data.diff, e.data.seed);
      (function loop() {
        if (my !== token) return;
        const st = gen.step(80);
        st.id = e.data.id;
        scope.postMessage(st);
        if (!st.done) setTimeout(loop, 0);
      })();
    };
  }

  return {
    geom, bit, count, digits, candidates, nextStep, applyStep, solveLogic, bruteForce,
    Generator, generateSync, GEN, codeOf, parseCode, hint, knowledge, certain, explain, effort, singleAt, workerMain, mulberry32, DIFF, LEVEL, WEIGHT, TECHS, MAX_LEVEL, FINDERS,
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = SudokuEngineFactory();
