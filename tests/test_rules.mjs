// Test pravidiel zdieľaného rebríčka proti emulátoru Firebase (REST, bez knižníc). Spustenie je v README.md.
const PROJECT = 'demo-sudoku', DB = 'http://127.0.0.1:9020', NS = `ns=${PROJECT}-default-rtdb`;
const AUTH = 'http://127.0.0.1:9119/identitytoolkit.googleapis.com/v1/accounts:';
const now = { '.sv': 'timestamp' };
let good = 0, bad = 0;
const post = (cmd, body) => fetch(`${AUTH}${cmd}?key=demo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
const google = async (sub) => {
  const r = await post('signInWithIdp', { requestUri: 'http://localhost', returnSecureToken: true,
    postBody: new URLSearchParams({ providerId: 'google.com', id_token: JSON.stringify({ sub, email: sub + '@example.com' }) }).toString() });
  return { uid: r.localId, token: r.idToken };
};
const anonym = async () => { const r = await post('signUp', { returnSecureToken: true }); return { uid: r.localId, token: r.idToken }; };
const call = (u, method, path, body, q = '') => fetch(`${DB}/${path}.json?${NS}${u && u.token ? '&auth=' + u.token : ''}${q}`,
  { method, body: body === undefined ? undefined : JSON.stringify(body), headers: u === 'admin' ? { Authorization: 'Bearer owner' } : {} });
async function check(name, want, p) {
  const r = await p;
  if (r.ok === want) good++; else { bad++; console.log(`CHYBA: ${name}: čakalo sa ${want ? 'povolenie' : 'odmietnutie'}, prišlo ${r.status} ${await r.text()}`); }
  return r;
}
const yes = (n, p) => check(n, true, p), no = (n, p) => check(n, false, p);

const [a, b, x] = await Promise.all([google('ema'), google('jan'), anonym()]);
await call('admin', 'DELETE', 'sudoku');
const at = (u, d = 'easy') => `sudoku/top/${d}/${u.uid}`;
const own = (u, to = '~9') => `&orderBy="$key"&startAt="${u.uid}"&endAt="${u.uid}${to}"`;
const e = (more = {}) => ({ n: 'Ema', t: 300, at: now, ...more });
const TOP = '&orderBy="t"&limitToFirst=500';

// zápis
await no('bez prihlásenia', call(null, 'PUT', at(a), e()));
await no('anonymný hráč z iných hier', call(x, 'PUT', at(x), e()));
await no('cudzí záznam', call(b, 'PUT', at(a), e()));
await no('neznáma obtiažnosť', call(a, 'PUT', at(a, 'x'), e()));
for (const [n, v] of Object.entries({ 'krátky čas': { t: 29 }, 'dlhý čas': { t: 86401 }, 'zlomok': { t: 300.5 }, 'čas ako text': { t: '300' }, 'záporný': { t: -5 },
  'prázdna prezývka': { n: '' }, 'dlhá prezývka': { n: 'x'.repeat(21) }, 'e-mail': { n: 'ema@x.sk' }, 'medzera na začiatku': { n: ' Ema' }, 'prezývka nie je text': { n: 5 },
  'dátum v budúcnosti': { at: Date.now() + 864e5 }, 'zlé označenie hry': { g: 'X y' }, 'pridávny údaj': { email: 'x' }, 'chýba čas': { t: null }, 'chýba dátum': { at: null } })) await no(n, call(a, 'PUT', at(a), e(v)));
await no('krátky čas v Majstrovi', call(a, 'PUT', at(a, 'master'), e({ t: 59 })));
await no('zápis celej obtiažnosti', call(a, 'PUT', 'sudoku/top/easy', { [a.uid]: e() }));
await no('iná vetva', call(a, 'PUT', 'sudoku/ine', 1));
await yes('prvý čas', call(a, 'PUT', at(a), e({ at: Date.now() - 864e5 })));
await yes('hraničný čas', call(a, 'PUT', at(a, 'medium'), e({ t: 45 })));
await no('horší čas', call(a, 'PUT', at(a), e({ t: 301 })));
await no('rovnaký čas s iným dátumom', call(a, 'PUT', at(a), e()));
await yes('lepší čas', call(a, 'PUT', at(a), e({ t: 250 })));
await yes('zmena prezývky všade', call(a, 'PATCH', 'sudoku/top', { [`easy/${a.uid}/n`]: 'Žofia Ž.', [`medium/${a.uid}/n`]: 'Žofia Ž.' }));
await no('zmena cudzej prezývky', call(b, 'PATCH', 'sudoku/top', { [`easy/${a.uid}/n`]: 'X' }));
await no('len dátum', call(a, 'PUT', at(a) + '/at', now));
await yes('druhý hráč', call(b, 'PUT', at(b), e({ n: 'Ján', t: 200 })));
// najviac desať miest na hráča
await yes('druhé miesto', call(a, 'PUT', at(a) + '~2', e({ t: 260, g: 'myekqd217mzps' })));
await yes('tretie miesto', call(a, 'PUT', at(a) + '~3', e({ t: 270, g: 'myekqd217mzpt' })));
for (const k of ['~1', '~4', '~5', '~6', '~7', '~8', '~9']) await yes('miesto ' + k, call(a, 'PUT', at(a) + k, e({ t: 290 })));
for (const k of ['~0', '~10', '~', '~22', '~1~2', 'x']) await no('miesto ' + k, call(a, 'PUT', at(a) + k, e({ t: 100 })));
await no('horší čas na treťom mieste', call(a, 'PUT', at(a) + '~3', e({ t: 280 })));
await yes('lepší čas na treťom mieste', call(a, 'PUT', at(a) + '~3', e({ t: 240 })));
await no('cudzie druhé miesto', call(b, 'PUT', at(a) + '~2', e({ t: 100 })));
await no('anonymné druhé miesto', call(x, 'PUT', at(x) + '~2', e()));
const mine = await (await yes('moje záznamy', call(a, 'GET', 'sudoku/top/easy', undefined, own(a)))).json();
if (Object.keys(mine).length !== 10) { bad++; console.log('CHYBA: moje záznamy', mine); }
await no('výpis cudzích podľa kľúča', call(b, 'GET', 'sudoku/top/easy', undefined, own(a)));
await no('širší výpis podľa kľúča', call(a, 'GET', 'sudoku/top/easy', undefined, own(a, '~~')));
// čítanie
const list = await (await yes('rebríček bez prihlásenia', call(null, 'GET', 'sudoku/top/easy', undefined, TOP))).json();
if (Object.keys(list).length !== 11 || list[a.uid].n !== 'Žofia Ž.') { bad++; console.log('CHYBA: obsah rebríčka', list); }
await no('celá obtiažnosť naraz', call(null, 'GET', 'sudoku/top/easy'));
await no('viac ako 500', call(null, 'GET', 'sudoku/top/easy', undefined, '&orderBy="t"&limitToFirst=501'));
await no('všetky obtiažnosti', call(null, 'GET', 'sudoku/top'));
// mazanie
await no('cudzie mazanie', call(b, 'DELETE', at(a)));
await yes('vlastné mazanie naraz', call(a, 'PATCH', 'sudoku/top', Object.fromEntries(['easy', 'medium', 'hard', 'expert', 'master'].flatMap((d) => ['', ...Array.from({ length: 9 }, (_, i) => '~' + (i + 1))].map((k) => [`${d}/${a.uid}${k}`, null])))));
await yes('správca maže', call('admin', 'DELETE', at(b)));
console.log(`Pravidlá: ${good} v poriadku, ${bad} chýb`);
process.exit(bad ? 1 : 0);
