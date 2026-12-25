/* Testy riešiča a generátora: node test.js [počet_seedov] [obtiažnosť …]
   Súbežne: for d in easy medium hard expert master; do node test.js 20 $d & done; wait */
const E = require('./solver.js');
const assert = require('assert');
const seeds = +process.argv[2] || 20;
const diffs = process.argv.length > 3 ? process.argv.slice(3) : Object.keys(E.DIFF);
const seen = {}, found = {}, expl = { n: 0, pre: 0, earlier: 0, ms: 0, effort: [0, 0, 0, 0, 0], len: {} };

for (const diff of diffs) {
  const o = E.DIFF[diff], tips = { n: 0, all: 0 }, times = [], clues = [], tries = [];
  for (let seed = 1; seed <= seeds; seed++) {
    const t = Date.now();
    const r = E.generateSync(diff, seed * 7919);
    times.push(Date.now() - t); clues.push(r.clues); tries.push(r.tries);

    // práve jedno riešenie, nezávisle overené hrubou silou
    const sols = E.bruteForce(o.N, r.puzzle, 2);
    assert.strictEqual(sols.length, 1, `${diff}/${seed}: počet riešení`);
    assert.deepStrictEqual(sols[0], r.solution);
    assert.strictEqual(r.puzzle.filter(Boolean).length, r.clues);

    // zadanie naozaj potrebuje svoju úroveň: o úroveň nižšie sa nedorieši
    if (o.level > 1) assert.ok(!E.solveLogic(o.N, r.puzzle, o.level - 1).ok, `${diff}/${seed}: je ľahšie`);

    // žiadny krok neodstráni správnu číslicu
    const g = E.geom(o.N);
    const res = E.solveLogic(o.N, r.puzzle, o.level, (s, val, cand) => {
      // každá technika musí byť správna v každom stave, aj keď ju riešič práve nepoužil
      for (const [, find] of E.FINDERS) {
        const f = find(g, val, cand);
        if (!f) continue;
        found[f.tech] = (found[f.tech] || 0) + 1;
        if (f.place) assert.strictEqual(f.place.d, r.solution[f.place.c], f.tech);
        for (const e of f.elim) assert.ok(!(e.m & E.bit(r.solution[e.c])), `${f.tech} vyškrtla riešenie`);
      }
      seen[s.tech] = (seen[s.tech] || 0) + 1;
      if (s.place) assert.strictEqual(s.place.d, r.solution[s.place.c], s.tech);
      for (const e of s.elim) assert.ok(!(e.m & E.bit(r.solution[e.c])), `${s.tech} vyškrtla riešenie`);
      assert.ok(s.place || s.elim.length);
    });
    assert.ok(res.ok);

    // rozpoznanie tipu: čo riešič doplní, je vždy odvodené; nesprávna číslica nikdy
    {
      const v = r.puzzle.slice();
      let known = null, first = true;
      E.solveLogic(o.N, r.puzzle, o.level, (s) => {
        if (!s.place) return;
        known = E.knowledge(o.N, v, known, o.level);
        assert.ok(E.certain(o.N, known, s.place.c, s.place.d), `${diff}/${seed}: ${s.tech} označené ako tip`);
        for (let c = 0; c < g.C; c++) {
          if (v[c]) continue;
          assert.ok(known.full[c] & known.lazy[c] & E.bit(r.solution[c]));
          for (let d = 1; d <= o.N; d++) if (d !== r.solution[c]) assert.ok(!E.certain(o.N, known, c, d));
          if (first) { tips.all++; if (!E.certain(o.N, known, c, r.solution[c])) tips.n++; }
        }
        first = false;
        v[s.place.c] = s.place.d;
      });
    }

    // nápoveda pre jedno číslo: všetko isté sa dá aj vysvetliť, len potrebnými a správnymi krokmi
    {
      const v = r.puzzle.slice(), rnd = E.mulberry32(seed + 1);
      let known = null;
      while (v.includes(0)) {
        known = E.knowledge(o.N, v, known, o.level);
        const sure = v.map((x, c) => c).filter((c) => !v[c] && E.certain(o.N, known, c, r.solution[c]));
        for (const c of sure) {
          const d = r.solution[c], t0 = Date.now(), x = E.explain(o.N, v, r.solution, null, known, o.level, c, d);
          expl.ms = Math.max(expl.ms, Date.now() - t0);
          assert.ok(x, `${diff}/${seed}: isté číslo bez vysvetlenia`);
          const ef = E.effort(o.N, x), box = g.units[2 * o.N + g.box[c]];
          expl.effort[ef]++;
          // bodka 1 znamená: stačí pohľad na štvorec, alebo ide o posledné voľné políčko oblasti
          const plain = E.candidates(g, v), inBox = box.every((q) => q === c || !(plain[q] & E.bit(d)));
          const last = g.units.some((u) => u.includes(c) && u.every((q) => q === c || v[q]));
          assert.strictEqual(ef === 1, inBox || last);
          assert.strictEqual(ef >= 3, !E.singleAt(g, v, plain, c, d));
          // to isté, keď má hráč kandidátov už povyškrtávaných
          if (ef >= 3) assert.ok(E.effort(o.N, E.explain(o.N, v, r.solution, known.full, known, o.level, c, d)) >= 3);
          assert.ok(x.step.place.c === c && x.step.place.d === d);
          const cand = x.cand.slice();
          for (const s of x.pre) {
            assert.ok(s.level <= o.level && s.elim.length);
            // po vynechaní nepotrebných krokov musí úvaha stále platiť
            if (/^naked|Wing$/.test(s.tech) && s.tech !== 'xWing') for (const y of s.src) assert.ok(!(cand[y.c] & ~y.m), s.tech);
            if (/^hidden/.test(s.tech)) {
              const m = s.ds.reduce((a, q) => a | E.bit(q), 0), cs = s.src.map((y) => y.c);
              for (const q of g.units[s.units[0]]) assert.ok(cs.includes(q) || !(cand[q] & m), s.tech);
            }
            if (s.tech === 'pointing' || s.tech === 'claiming') {
              const cs = s.src.map((y) => y.c);
              for (const q of g.units[s.units[0]]) assert.ok(cs.includes(q) || !(cand[q] & E.bit(s.ds[0])), s.tech);
            }
            for (const e of s.elim) { assert.ok(!(e.m & E.bit(r.solution[e.c]))); cand[e.c] &= ~e.m; }
          }
          assert.ok(E.singleAt(g, v, cand, c, d), `${diff}/${seed}: vysvetlenie nestačí`);
          expl.n++; if (x.pre.length) expl.pre++; if (x.earlier) expl.earlier++;
          expl.len[x.pre.length] = (expl.len[x.pre.length] || 0) + 1;
        }
        const c = sure[Math.floor(rnd() * sure.length)];
        v[c] = r.solution[c];
      }
    }

    // hráč, ktorý dopĺňa isté políčka v ľubovoľnom poradí, sa dostane do konca bez jediného tipu
    {
      const v = r.puzzle.slice(), rnd = E.mulberry32(seed);
      let known = null;
      while (v.includes(0)) {
        known = E.knowledge(o.N, v, known, o.level);
        const sure = v.map((x, c) => c).filter((c) => !v[c] && E.certain(o.N, known, c, r.solution[c]));
        assert.ok(sure.length, `${diff}/${seed}: ostali len tipy`);
        const c = sure[Math.floor(rnd() * sure.length)];
        v[c] = r.solution[c];
      }
    }

    // opakované používanie nápovedy dovedie hru do konca, s poznámkami aj bez nich
    const val = r.puzzle.slice();
    let notes = new Array(g.C).fill(0), n = 0;
    while (val.some((v) => !v)) {
      const h = E.hint(o.N, val, r.solution, notes);
      assert.ok(h && h.kind === 'step', `${diff}/${seed}: nápoveda uviazla`);
      if (h.step.elim.length) notes = h.cand.slice();
      E.applyStep(g, val, notes, h.step);
      assert.ok(++n < 500);
    }
    assert.deepStrictEqual(val, r.solution);
  }
  // rovnaký seed = rovnaké zadanie
  assert.deepStrictEqual(E.generateSync(diff, 42).puzzle, E.generateSync(diff, 42).puzzle);
  const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  console.log(`${diff.padEnd(7)} úroveň ${o.level} · zadané ${Math.min(...clues)}–${Math.max(...clues)} (⌀ ${avg(clues)})` +
    ` · čas ⌀ ${avg(times)} ms, max ${Math.max(...times)} ms · pokusy ⌀ ${avg(tries)} · na začiatku by bolo tipom ${Math.round(100 * tips.n / tips.all)} % políčok`);
}

// nápoveda rozpozná chybu a chýbajúceho kandidáta
{
  const r = E.generateSync('easy', 5), g = E.geom(9), i = r.puzzle.indexOf(0);
  const val = r.puzzle.slice();
  val[i] = r.solution[i] % 9 + 1;
  assert.deepStrictEqual(E.hint(9, val, r.solution, new Array(81).fill(0)), { kind: 'wrong', cells: [i] });
  const notes = E.candidates(g, r.puzzle);
  notes[i] = E.bit(r.solution[i] % 9 + 1);
  assert.deepStrictEqual(E.hint(9, r.puzzle, r.solution, notes), { kind: 'missing', cells: [i] });
}
// kód zadania: tam a späť, odolnosť voči preklepom
{
  const rnd = E.mulberry32(7), abc = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  for (const diff of Object.keys(E.DIFF)) {
    for (const seed of [0, 1, 2 ** 32 - 1, ...Array.from({ length: 200 }, () => Math.floor(rnd() * 2 ** 32))]) {
      const code = E.codeOf(diff, seed);
      assert.ok(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(code));
      assert.deepStrictEqual(E.parseCode(code), { diff, seed });
      assert.deepStrictEqual(E.parseCode(' ' + code.toLowerCase().replace('-', ' ').replace(/0/g, 'o').replace(/1/g, 'l')), { diff, seed });
      const raw = code.replace('-', ''), i = Math.floor(rnd() * 8);
      for (const ch of abc) {
        const zero = (x) => x === '0' || x === 'Z';           // jediná zámena, ktorú kontrola mod 31 nevidí
        if (ch !== raw[i] && !(zero(ch) && zero(raw[i]))) assert.strictEqual(E.parseCode(raw.slice(0, i) + ch + raw.slice(i + 1)), null);
      }
    }
  }
  for (const bad of ['', 'ABC', '0000-000', 'UUUU-UUUU', '0000-00000']) assert.strictEqual(E.parseCode(bad), null);
}
// Kódy, ktoré už ľudia majú, musia ďalej otvárať tie isté zadania. Ak toto spadne, generátor sa zmenil:
// treba zvýšiť GEN v solver.js a hodnoty tu obnoviť.
{
  const hash = (a) => a.reduce((h, x) => (Math.imul(h, 31) + x) >>> 0, 7);
  const golden = { easy: 1946429462, medium: 1528905604, hard: 1416012238, expert: 494502774, master: 1237294104 };
  for (const diff of diffs) assert.strictEqual(hash(E.generateSync(diff, 123456789).puzzle), golden[diff], `${diff}: generátor dáva iné zadanie, zvýš GEN`);
}
console.log('Vysvetlenia pre jedno číslo:', JSON.stringify(expl));
console.log('Overené výskyty techník:', JSON.stringify(found));
console.log('OK');
