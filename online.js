'use strict';
/* Zdieľaný rebríček: Firebase Realtime Database a prihlásenie cez Google, obe cez ich REST rozhranie, bez knižníc.
   Kým hráč neotvorí zdieľaný rebríček alebo nezverejní čas, nič sa z Firebase ani z Googlu nenačíta a nič sa tam neodošle.
   Prihlásenie je presmerovanie na Google a späť (funguje aj v aplikácii na ploche iPhonu); v aplikácii pre macOS ho rieši obal (main.swift).
   Kľúč a ID klienta sú verejné údaje, prístup k záznamom chránia pravidlá databázy (database.rules.json). */
const SudokuOnline = (() => {
  const KEY = 'AIzaSyDp-auoO8cLfYyV62DsfTA7Qg1k4uSSfjs';
  const DB = 'https://radovargic-hry-default-rtdb.europe-west1.firebasedatabase.app/sudoku/top';
  const GOOGLE_CLIENT = '69430329076-22qq5jvpaeg7rmo73473r7p7m5708nbr.apps.googleusercontent.com';   // webový klient projektu radovargic-hry
  const DIFFS = ['easy', 'medium', 'hard', 'expert', 'master'];
  const MIN = { easy: 30, medium: 45, hard: 60, expert: 60, master: 60 }, MAX = 86400;   // rovnaké hranice sú v pravidlách
  const LIMIT = 500, MINE = 10;                                         // koľko najlepších časov sa číta a koľko ich môže mať jeden hráč; viac nepustia pravidlá
  const native = !!self.__googleNative;
  const canSign = native || (!!GOOGLE_CLIENT && /^http/.test(location.protocol));   // inak sa rebríček dá len pozerať

  const load = (k) => { try { return JSON.parse(localStorage.getItem('sdk-' + k)); } catch (e) { return null; } };
  const keep = (k, v) => { try { if (v) localStorage.setItem('sdk-' + k, JSON.stringify(v)); else localStorage.removeItem('sdk-' + k); } catch (e) { /* ignore */ } };
  // net = bez spojenia, denied = odmietli pravidlá, signin = treba sa prihlásiť, old = prihlásenie je na zmazanie účtu pristaré, config = služba nie je nastavená
  class OnlineError extends Error { constructor(code, detail) { super(code + (detail ? ': ' + detail : '')); this.code = code; } }

  async function http(url, opt = {}) {
    let r, body;
    try {
      r = await fetch(url, { ...opt, cache: 'no-store', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined });
      body = await r.json();
    } catch (e) { throw new OnlineError('net', e.message); }
    if (r.ok) return body;
    const msg = String(body && body.error && (body.error.message || body.error));
    if (r.status >= 500 || r.status === 429) throw new OnlineError('net', msg);
    if (/CREDENTIAL_TOO_OLD/.test(msg)) throw new OnlineError('old', msg);
    if (/OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND/.test(msg)) throw new OnlineError('config', msg);
    if (/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN|INVALID_ID_TOKEN|MISSING_REFRESH_TOKEN/.test(msg)) { forget(); throw new OnlineError('signin', msg); }
    throw new OnlineError(r.status === 401 || r.status === 403 ? 'denied' : 'other', msg);
  }
  const post = (url, data) => http(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const account = (cmd, data) => post(`https://identitytoolkit.googleapis.com/v1/accounts:${cmd}?key=${KEY}`, data);

  // ---------------------------------------------------------------- prihlásenie
  let token = null;                                          // { id, exp } len v pamäti; v zariadení je { uid, refresh, name }
  const me = () => load('online');
  const forget = () => { token = null; keep('online', null); };

  async function idToken() {
    const m = me();
    if (!m) throw new OnlineError('signin');
    if (token && token.uid === m.uid && token.exp > Date.now() + 60000) return token.id;
    const r = await http(`https://securetoken.googleapis.com/v1/token?key=${KEY}`, {
      method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: m.refresh }) });
    token = { id: r.id_token, uid: r.user_id, exp: Date.now() + r.expires_in * 1000 };
    keep('online', { ...m, refresh: r.refresh_token });
    return token.id;
  }
  async function exchange(access, name) {
    const r = await account('signInWithIdp', { requestUri: 'http://localhost', returnSecureToken: true,
      postBody: new URLSearchParams({ access_token: access, providerId: 'google.com' }).toString() });
    token = { id: r.idToken, uid: r.localId, exp: Date.now() + r.expiresIn * 1000 };
    keep('online', { uid: r.localId, refresh: r.refreshToken, name: name || '' });
  }

  // job = čo sa má po prihlásení dokončiť. Web odíde na Google a dokončí to takeReturn(); macOS vráti true hneď, pri zrušení false.
  async function signIn(job) {
    const q = { scope: 'openid email', prompt: 'select_account' };
    if (native) {
      const r = await webkit.messageHandlers.webapp.postMessage({ cmd: 'googleAuth', params: q }).catch((e) => { throw new OnlineError('net', e.message); });
      if (!r || !r.token) return false;
      await exchange(r.token, job.name);
      return true;
    }
    if (!canSign) throw new OnlineError('config');
    const state = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
    keep('online-job', { ...job, state, at: Date.now() });
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      ...q, client_id: GOOGLE_CLIENT, redirect_uri: location.origin + location.pathname.replace(/index\.html$/, ''), response_type: 'token', state }));
    return new Promise(() => {});                            // stránka práve odchádza
  }
  // Návrat z Googlu: prístup je v adrese, hneď sa z nej odstráni. null = nejde o návrat.
  function takeReturn() {
    const p = new URLSearchParams(location.hash.slice(1));
    if (!p.has('state') || !(p.has('access_token') || p.has('error'))) return null;
    history.replaceState(null, '', location.pathname);
    const job = load('online-job');
    keep('online-job', null);
    if (!job || job.state !== p.get('state') || Date.now() - job.at > 3600000) return null;
    return { job, access: p.get('access_token') };           // access null = hráč prihlásenie zrušil
  }

  // ---------------------------------------------------------------- rebríček
  const top = async (diff) => Object.entries(await http(`${DB}/${diff}.json?orderBy="t"&limitToFirst=${LIMIT}`) || {})
    .map(([key, e]) => ({ uid: key.split('~')[0], ...e })).sort((a, b) => a.t - b.t || a.at - b.at);

  // Hráč má v obtiažnosti najviac desať miest, preto pravidlá viac časov nepustia ani z viacerých zariadení.
  const places = (uid) => [uid, ...Array.from({ length: MINE - 1 }, (_, i) => `${uid}~${i + 1}`)];
  // Moje záznamy v jednej obtiažnosti od najlepšieho: [{ key, n, t, at, g }]
  async function own(d) {
    const auth = await idToken(), p = places(me().uid);
    return Object.entries(await http(`${DB}/${d}.json?orderBy="$key"&startAt="${p[0]}"&endAt="${p[MINE - 1]}"&auth=${auth}`) || {})
      .map(([key, e]) => ({ key, ...e })).sort((x, y) => x.t - y.t);
  }
  const mine = async () => { await idToken(); return Object.fromEntries(await Promise.all(DIFFS.map(async (d) => [d, await own(d)]))); };
  const patch = async (data) => http(`${DB}.json?auth=${await idToken()}`, { method: 'PATCH', body: JSON.stringify(data) });

  const cleanName = (s) => s.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim();
  const nameOk = (s) => s.length >= 1 && s.length <= 20 && !s.includes('@');
  const canPublish = (d, t) => t >= MIN[d] && t <= MAX;

  // Je hra e už medzi zverejnenými časmi? (g = označenie hry; prvé záznamy ho nemali)
  const isIn = (list, e) => list.some((x) => x.g ? x.g === e.run : x.t === e.t);
  const fits = (list, e) => !isIn(list, e) && (list.length < MINE || e.t < Math.max(...list.map((x) => x.t)));
  // Zverejní čas na voľné miesto alebo namiesto najhoršieho; prezývka je všade rovnaká. e = záznam z histórie, null = len zmena prezývky.
  // Vráti 'done', 'dup' (táto hra tam už je) alebo 'full' (všetky miesta majú lepšie časy).
  async function publish(name, e, again) {
    const old = await mine(), data = {}, list = e ? old[e.d] : [];
    for (const d of DIFFS) for (const x of old[d]) if (x.n !== name) data[`${d}/${x.key}/n`] = name;
    const res = !e || fits(list, e) ? 'done' : isIn(list, e) ? 'dup' : 'full';
    if (e && res === 'done') {
      const key = places(me().uid).find((k) => !list.some((x) => x.key === k)) || list[list.length - 1].key;
      delete data[`${e.d}/${key}/n`];
      // čerstvý výsledok dostane čas servera, aby nevadili zle nastavené hodiny
      data[`${e.d}/${key}`] = { n: name, t: e.t, g: e.run, at: !e.at || Math.abs(Date.now() - e.at) < 600000 ? { '.sv': 'timestamp' } : e.at };
    }
    try { if (Object.keys(data).length) await patch(data); } catch (err) {
      if (err.code === 'denied' && !again) return publish(name, e, true);   // miesto medzitým obsadilo iné zariadenie
      throw err;
    }
    keep('online', { ...me(), name });
    return res;
  }
  const savedName = async () => { const e = Object.values(await mine()).flat()[0]; return e ? e.n : ''; };
  // Zmaže záznamy aj účet vo Firebase (v ňom je e-mail).
  async function removeAll() {
    const { uid } = me() || {};
    await patch(Object.fromEntries(DIFFS.flatMap((d) => places(uid).map((k) => [`${d}/${k}`, null]))));
    await account('delete', { idToken: await idToken() });
    forget();
  }

  return { LIMIT, MINE, canSign, me, signIn, signOut: forget, takeReturn, exchange, top, own, fits, publish, savedName, removeAll, cleanName, nameOk, canPublish };
})();
