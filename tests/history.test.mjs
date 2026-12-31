// Run with: node --test tests/*.mjs
// Loads the real code out of index.html, with small stand-ins for the browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));

function history() {
  const code = cut('function parseHist', 'async function share') + cut('const dayKey', '// ---------- views');
  return new Function('db', `let H=[],aggMemo=new Map(),demo=false,msg='';
    const idb={update:async(k,f)=>{ if(db.fail) throw new Error('db'); const v=f(db[k]&&[...db[k]]); if(v!==undefined) db[k]=v; return [...db[k]] }};
    const acctKey=k=>k,toast=m=>{msg=m},fmtN=String,render=()=>{},setTimeout=()=>{};
    ${code}
    return {importFiles,recordRecent,unzip,parseHist,agg,get H(){return H},set H(v){H=v},get msg(){return msg}}`);
}
const open = db => history()(db);
const day = 864e5, T = Date.UTC(2026, 11, 1);
const api = (t, n) => ({played_at: new Date(t).toISOString(), track: {name: n, duration_ms: 200000, artists: [{name: 'Art'}], album: {name: 'Al'}, uri: 'spotify:track:' + n}});
const ext = (t, n, ms = 180000) => ({ts: new Date(t).toISOString(), ms_played: ms, master_metadata_track_name: n, master_metadata_album_artist_name: 'Art', ip_addr: '9.9.9.9'});
const file = (o, name = 'Streaming_History_Audio.json') => new File([typeof o === 'string' ? o : JSON.stringify(o)], name);

test('opening twice does not double-count, and late plays fill a gap', async () => {
  const h = open({});
  await h.recordRecent([api(T + 2 * day, 'b'), api(T, 'a')]);
  await h.recordRecent([api(T + 2 * day, 'b'), api(T + day, 'mid'), api(T, 'a')]);
  assert.deepEqual(h.H.map(p => p.tr), ['a', 'mid', 'b']);
});

test('200,000 plays import, replace recorded ones and re-import cleanly', async () => {
  const h = open({}), n = 200000, rows = [];
  await h.recordRecent([api(T + 10 * day, 'covered'), api(T + 40 * day, 'newer')]);
  for (let i = 0; i < n; i++) rows.push(ext(T + 30 * day - (n - 1 - i) * 18e5, 's' + i % 500, i % 5 ? 180000 : 5000));
  await h.importFiles([file(rows)]);
  assert.equal(h.H.length, n + 1);
  assert.ok(!JSON.stringify(h.H.slice(0, 50)).includes('9.9.9.9'), 'IP address is dropped');
  await h.importFiles([file(rows)]);
  await h.importFiles([file({app: 'earprint', v: 1, plays: h.H})]);
  assert.equal(h.H.length, n + 1);
  assert.equal(h.agg('all').plays, n * 4 / 5 + 1, 'only plays of 30 seconds or more count');
  assert.equal(h.agg('all').short, n / 5);
});

test('a second tab cannot overwrite an import', async () => {
  const db = {}, a = open(db), b = open(db);
  await a.recordRecent([api(T + 40 * day, 'a')]);
  await b.importFiles([file([ext(T, 'x1'), ext(T + day, 'x2')])]);
  await a.recordRecent([api(T + 41 * day, 'later')]);
  assert.deepEqual(db.hist.map(p => p.tr), ['x1', 'x2', 'a', 'later']);
});

test('a failed read at startup does not erase stored history', async () => {
  const db = {hist: [{t: T, ms: 1, tr: 'old', ar: '', s: 'x'}]}, h = open(db);
  h.H = [];                                   // what a failed read leaves in memory
  await h.recordRecent([api(T + day, 'new')]);
  assert.deepEqual(db.hist.map(p => p.tr), ['old', 'new']);
  db.fail = true;
  await h.recordRecent([api(T + 2 * day, 'unsaved')]);
  assert.equal(h.H.length, 3);
  assert.equal(db.hist.length, 2);
});

test('basic data, then extended history, counts each play once', async () => {
  const h = open({});
  const basic = [0, 1, 2].map(i => ({endTime: new Date(T + i * day).toISOString().slice(0, 16).replace('T', ' '), artistName: 'Art', trackName: 's' + i, msPlayed: 1000}));
  await h.importFiles([file(basic, 'StreamingHistory_music_0.json')]);
  assert.equal(h.H.length, 3);
  await h.importFiles([file([ext(T - day, 's9'), ...[0, 1, 2].map(i => ext(T + i * day + 25000, 's' + i))])]);
  assert.equal(h.H.length, 4);
});

test('an old backup does not bring back replaced plays', async () => {
  const h = open({});
  await h.recordRecent([api(T + day + 3000, 'x2')]);
  const backup = file({app: 'earprint', plays: [...h.H]}, 'b.json');
  await h.importFiles([file([ext(T, 'x1'), ext(T + 2 * day, 'x3')])]);
  await h.importFiles([backup]);
  assert.deepEqual(h.H.map(p => p.tr), ['x1', 'x3']);
});

test('an unreadable file is reported, not hidden', async () => {
  const h = open({});
  await h.importFiles([file([null, ext(T, 'ok')]), file('[{"ts":"2020', 'cut.json')]);
  assert.equal(h.H.length, 1);
  assert.match(h.msg, /1 of 2 files could not be read/);
});

// ---------- login ----------
function login(reply, tok) {
  const store = {ep_tok: tok}, calls = {token: 0, api: 0};
  const LS = {get: (k, d) => store[k] ?? d, set: (k, v) => { store[k] = v }, del: k => { delete store[k] }};
  const fetch = async (u, o) => {
    const isTok = u.includes('/api/token'); calls[isTok ? 'token' : 'api']++;
    const r = await reply(isTok, isTok ? Object.fromEntries(o.body) : o.headers.Authorization, calls);
    return {ok: r.status < 400, status: r.status, headers: {get: () => r.retry ?? null}, json: async () => r.body ?? {}};
  };
  const f = new Function('LS', 'fetch', 'const clientId=()=>"id",sleep=async()=>{};' + cut('async function tokenReq', 'async function handleCallback') + cut('const authErr', 'const topItems') + 'return {api}')(LS, fetch);
  return {...f, store, calls};
}
const later = () => Date.now() + 1e6;

test('ten parallel requests renew a rejected login once', async () => {
  let good = 'r1';
  const l = login(async (isTok, x) => {
    if (!isTok) return {status: x === 'Bearer new' ? 200 : 401};
    if (x.refresh_token !== good) return {status: 400, body: {error: 'invalid_grant'}};
    good = 'r2'; return {status: 200, body: {access_token: 'new', refresh_token: 'r2'}};
  }, {access: 'old', refresh: 'r1', exp: later()});
  await Promise.all(Array.from({length: 10}, () => l.api('/x')));
  assert.equal(l.calls.token, 1);
  assert.equal(l.store.ep_tok.refresh, 'r2');
});

test('being offline or a Spotify outage keeps the login; invalid_grant ends it', async () => {
  const old = () => ({access: 'old', refresh: 'r1', exp: 0});
  const off = login(async () => { throw new TypeError('Load failed') }, old());
  await assert.rejects(off.api('/x'), e => !e.auth); assert.ok(off.store.ep_tok);
  const down = login(async () => ({status: 503}), old());
  await assert.rejects(down.api('/x'), e => !e.auth); assert.ok(down.store.ep_tok);
  const gone = login(async () => ({status: 400, body: {error: 'invalid_grant'}}), old());
  await assert.rejects(gone.api('/x'), e => e.auth); assert.ok(!gone.store.ep_tok);
});

test('a long rate limit fails with a message instead of waiting', async () => {
  const l = login(async () => ({status: 429, retry: '3600'}), {access: 'a', refresh: 'r', exp: later()});
  await assert.rejects(l.api('/x'), /60 minutes/); assert.equal(l.calls.api, 1);
  const s = login(async (t, x, c) => ({status: c.api < 3 ? 429 : 200, retry: '1'}), {access: 'a', refresh: 'r', exp: later()});
  await s.api('/x'); assert.equal(s.calls.api, 3);
});

test('titles cannot run as formulas in the CSV', () => {
  const q = new Function(cut("  const q = v =>", "  const lines = ['played_at") + 'return q')();
  assert.equal(q('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
  assert.equal(q('Normal'), '"Normal"');
});

// ---------- hourly collector ----------
test('collector: loads new months once, overlaps with live plays, and reports a bad key', async () => {
  const line = (t, n) => JSON.stringify({t, ms: 200000, tr: n, ar: 'Art', al: 'Al', u: 'spotify:track:' + n, s: 'a'}) + '\n';
  const remote = {'2026-11.jsonl': line(T - day, 'nov'), '2026-12.jsonl': line(T, 'a') + line(T + day, 'b')};
  const store = {ep_gh: 'key'}, asked = []; let status = 200;
  const LS = {get: (k, d) => store[k] ?? d, set: (k, v) => { store[k] = v }, del: k => { delete store[k] }};
  const fetch = async u => {
    const name = u.split('/contents/plays')[1].slice(1); asked.push(name);
    return {status, ok: status === 200, text: async () => remote[name], blob: async () => new Blob([remote[name]]), json: async () => [{name: '.gitkeep', sha: '0'}, ...Object.keys(remote).map(n => ({name: n, sha: String(remote[n].length)}))]};
  };
  const db = {}, code = cut('function parseHist', '// ---------- hourly collector') + cut('// ---------- hourly collector', 'function vCollector');
  const h = new Function('db', 'LS', 'fetch', `let H=[],aggMemo=new Map(),demo=false;const DATA_REPO='o/r',acctKey=k=>k,toast=()=>{},fmtN=String,render=()=>{};
    const idb={update:async(k,f)=>db[k]=f(db[k])};${code};return {syncCollector,recordRecent,get H(){return H},get err(){return colErr}}`)(db, LS, fetch);
  assert.equal(await h.syncCollector(), 3);
  await h.recordRecent([api(T + day, 'b'), api(T + 2 * day, 'live')]);
  assert.deepEqual(h.H.map(p => p.tr), ['nov', 'a', 'b', 'live']);
  asked.length = 0; await h.syncCollector();
  assert.deepEqual(asked, [''], 'unchanged months are not downloaded again');
  remote['2026-12.jsonl'] += line(T + 3 * day, 'c'); asked.length = 0;
  assert.equal(await h.syncCollector(), 1);
  assert.deepEqual(asked, ['', '2026-12.jsonl']);
  // Full history shared from another device: replaces recorded plays in its period, keeps newer ones, loads once.
  remote['history.json.gz'] = zlib.gzipSync(JSON.stringify({app: 'earprint', v: 1, plays: [
    {t: T - 900 * day, ms: 90000, tr: 'old', ar: 'Art', al: '', u: '', s: 'x'}, {t: T + day + 2000, ms: 90000, tr: 'b', ar: 'Art', al: '', u: '', s: 'x'}]}));
  asked.length = 0; await h.syncCollector();
  assert.deepEqual(asked, ['', 'history.json.gz']);
  assert.deepEqual(h.H.map(p => p.tr), ['old', 'b', 'live', 'c']);
  asked.length = 0; await h.syncCollector(); assert.deepEqual(asked, ['']);
  status = 401; await h.syncCollector(); assert.match(h.err, /no longer accepts/);
  assert.equal(h.H.length, 4);
});

test('albums: hours and plays add up, and featured artists do not split an album', async () => {
  const h = open({}), row = (t, n, al, ar, ms) => ({...ext(t, n, ms), master_metadata_album_album_name: al, master_metadata_album_artist_name: ar});
  await h.importFiles([file([row(T, 'a', 'Her Loss', 'Drake', 200000), row(T + 1e6, 'b', 'Her Loss', 'Drake', 5000), row(T + 2e6, 'c', 'Encore', 'DJ Snake', 90000), row(T + 3e6, 'd', 'Encore', 'Eminem', 80000)])]);
  const live = api(T + day, 'e'); live.track.artists[0].name = '21 Savage'; live.track.album = {name: 'Her Loss', artists: [{name: 'Drake'}]};
  await h.recordRecent([live]);
  assert.deepEqual(h.agg('all').albums.map(b => [b.al, b.ar, b.n, b.ms]), [['Her Loss', 'Drake', 2, 405000], ['Encore', 'DJ Snake', 1, 90000], ['Encore', 'Eminem', 1, 80000]]);
  assert.equal(h.agg('all').artists.find(a => a.name === '21 Savage').n, 1);
});

test('whole albums: one hit cannot carry an album, and small samples are left out', async () => {
  const h = open({}), rows = []; let t = T;
  const add = (al, tr, times) => { for (let i = 0; i < times; i++) rows.push({...ext(t += 3e5, tr, 100000), master_metadata_album_album_name: al}) };
  ['a', 'b', 'c', 'd', 'e'].forEach(s => add('Whole', s, 10));
  add('Hit', 'hit', 200); ['f', 'g', 'h', 'i'].forEach(s => add('Hit', s, 5));
  add('Four songs', 'w', 50); ['x', 'y', 'z'].forEach(s => add('Four songs', s, 50));
  await h.importFiles([file(rows)]);
  const g = h.agg('all');
  assert.deepEqual(g.albums.map(b => b.al), ['Hit', 'Four songs', 'Whole'], 'total hours');
  assert.deepEqual(g.wholes.map(b => [b.al, b.whole, b.heard]), [['Whole', 5e6, 5], ['Hit', 3e6, 5]]);
  assert.equal(g.albums[0].top, 'hit');
});

test('recent periods only count recent days', async () => {
  const h = open({}), now = Date.now();
  await h.importFiles([file([ext(now - 200 * day, 'old'), ext(now - 20 * day, 'month'), ext(now - day, 'week')])]);
  assert.deepEqual(['7d', '4w', '6m', '12m', 'all'].map(k => h.agg(k).plays), [1, 2, 2, 3, 3]);
});

const pictures = (api, fetch) => new Function('api', 'fetch', cut('// ---------- pictures', '// ---------- views') + 'return findPic')(api, fetch);

test('pictures: covers skip the login, artists are matched by name', async () => {
  const asked = [], fetch = async u => { asked.push(decodeURIComponent(u)); return {ok: true, json: async () => ({thumbnail_url: 'pic'})} };
  let calls = 0; const api = async () => { calls++; return {artists: [{name: 'Guest', id: 'g'}], album: {artists: [{name: 'Main', id: 'm'}]}} };
  const find = pictures(api, fetch);
  assert.equal(await find('b|Album|Main', 'spotify:track:1'), 'pic');
  assert.equal(calls, 0);
  assert.equal(await find('a|Main', 'spotify:track:1'), 'pic');
  assert.equal(await find('a|Nobody', 'spotify:track:1'), '');
  assert.deepEqual(asked.map(u => u.split('open.spotify.com/').pop()), ['track/1', 'artist/m']);
});

test('albums with the same name keep their own artist and song link', async () => {
  const h = open({}), row = (i, ar) => ({...ext(T + i * day, 's' + i), master_metadata_album_artist_name: ar, master_metadata_album_album_name: 'Greatest Hits', spotify_track_uri: 'spotify:track:' + ar});
  await h.importFiles([file([row(0, 'A'), row(1, 'B')])]);
  assert.deepEqual(h.agg('all').albums.map(b => [b.ar, b.u]).sort(), [['A', 'spotify:track:A'], ['B', 'spotify:track:B']]);
});

test('pictures: a failed lookup is tried again without reopening, and a missing one is not', async () => {
  const saved = {}, asked = {}, els = [];
  const el = k => ({dataset: {pic: 'b|' + k + '|x', u: 'spotify:track:' + k}, classList: {contains: () => false}, set outerHTML(v){ els.splice(els.indexOf(this), 1); saved.html = (saved.html || 0) + 1 }});
  for (let i = 0; i < 30; i++) els.push(el('s' + i)); els.push(el('gone'));
  const fetch = async u => { const id = decodeURIComponent(u).split('/').pop(); asked[id] = (asked[id] || 0) + 1;
    if (id === 'gone') return {ok: false, status: 404};
    if (id === 's3' && asked[id] < 3) throw new TypeError('Failed to fetch');
    if (id === 's9') return {ok: false, status: 504};
    return {ok: true, json: async () => ({thumbnail_url: 'pic-' + id})} };
  const load = new Function('fetch', 'app', 'idb', `const sleep=()=>new Promise(r=>setImmediate(r)),esc=String,tile=()=>'';${cut('// ---------- pictures', '// ---------- views')};return loadPics`)
    (fetch, {querySelectorAll: () => [...els]}, {update: async (k, f) => { saved[k] = f(saved[k]) }});
  load(); load();
  await new Promise(r => setTimeout(r, 100));
  assert.equal(Object.keys(saved.pics).length, 29);
  assert.equal(saved.pics['b|s3|x'], 'pic-s3');
  assert.deepEqual([asked.s0, asked.s3, asked.s9, asked.gone], [1, 3, 5, 1]);
  assert.deepEqual(els.map(e => e.dataset.pic), ['b|s9|x', 'b|gone|x']);
});
