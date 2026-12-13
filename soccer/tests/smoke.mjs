// Smoke tests for the Soccer Practice Planner.
// Runs the real app in Chromium at iPhone, iPad and Mac sizes and checks the
// main flows: drawing, animation, saving, export/import, sharing, run mode,
// library, roster, zoom, multiple windows, offline and video.
//
//   cd soccer/tests && npm install && npx playwright install chromium
//   npm test                      (or: node smoke.mjs)
//
// Screenshots go to soccer/tests/out/.
import { chromium, webkit } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');           // the soccer/ folder
const out = path.join(here, 'out');
fs.mkdirSync(out, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
  if (!p.startsWith('/soccer/')) { res.writeHead(404); return res.end(); }
  p = p.slice('/soccer/'.length) || 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, body) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(body);
  });
});
await new Promise(r => server.listen(0, r));
const BASE = `http://localhost:${server.address().port}/soccer/`;
// SOURCE=1 tests the ES modules in src/ directly instead of the built soccer.html.
const SOURCE = !!process.env.SOURCE;
const APP = BASE + (SOURCE ? 'src/app.html' : 'soccer.html');

const DEVICES = [
  { name: 'iPhone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  { name: 'iPad', viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  { name: 'Mac', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
];

let passed = 0, failed = 0;
const results = [];
async function test(device, name, fn) {
  try { await fn(); passed++; results.push(`  ✓ ${device}: ${name}`); }
  catch (e) { failed++; results.push(`  ✗ ${device}: ${name}\n      ${String(e && e.message || e).split('\n')[0]}`); }
}
function ok(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }

async function openApp(ctx, url = APP) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
  page.on('dialog', d => d.accept());
  await page.goto(url);
  await page.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0);
  await page.evaluate(() => { const s = document.querySelector('#splash'); if (s) s.remove(); });
  return page;
}
const stageCenter = async page => {
  const r = await page.locator('#stage').boundingBox();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, r };
};

const BROWSER = process.env.BROWSER || 'chromium';
const isWebKit = BROWSER === 'webkit';
const browser = await (isWebKit ? webkit : chromium).launch();
console.log(`Browser: ${BROWSER}`);

for (const dev of DEVICES) {
  const D = dev.name;
  const ctx = await browser.newContext({ ...dev, acceptDownloads: true });
  const page = await openApp(ctx);

  await test(D, 'opens with the sample plan and no errors', async () => {
    const s = await page.evaluate(() => ({ n: db.plans.length, idb: !!store.idb, lines: drill.lines.length }));
    ok(s.n === 1 && s.idb && s.lines > 0, JSON.stringify(s));
    await page.screenshot({ path: path.join(out, `${D}-start.png`) });
  });

  await test(D, 'places a player and draws a skate line', async () => {
    const before = await page.evaluate(() => ({ o: drill.objects.length, l: drill.lines.length }));
    await page.click('[data-act=tool][data-v=player]');
    const c = await stageCenter(page);
    await page.mouse.click(c.x + 30, c.y - 40);
    await page.click('[data-act=tool][data-v=skate]');
    await page.mouse.move(c.x + 30, c.y - 40);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(c.x + 30 + i * 6, c.y - 40 + i * 3);
    await page.mouse.up();
    await page.click('[data-act=tool][data-v=select]');
    const after = await page.evaluate(() => ({ o: drill.objects.length, l: drill.lines.length }));
    ok(after.o === before.o + 1 && after.l === before.l + 1, JSON.stringify({ before, after }));
  });

  await test(D, 'undo history survives switching drills', async () => {
    const n = await page.evaluate(() => undoStack.length);
    await page.evaluate(() => { openDrill(plan.drills[1].id); openDrill(plan.drills[0].id); });
    ok(await page.evaluate(() => undoStack.length) === n && n > 0);
  });

  await test(D, 'animation plays to the end', async () => {
    await page.click('#btnPlay');
    await page.waitForFunction(() => A && A.done, null, { timeout: 15000 });
    await page.click('[data-act=animReset]');
  });

  await test(D, 'saves and reloads from IndexedDB', async () => {
    const want = await page.evaluate(() => drill.objects.length);
    await page.evaluate(() => saveNow());
    await page.reload();
    await page.waitForFunction(() => typeof db !== 'undefined' && db);
    ok(await page.evaluate(() => drill.objects.length) === want);
  });

  await test(D, 'exports a plan file and re-imports it as up to date', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => ACT.exportPlan())]);
    const file = path.join(out, `${D}-plan.json`);
    await dl.saveAs(file);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    ok(data.version === 2 && data.plans.length === 1, 'file format');
    await page.setInputFiles('#fileIn', file);
    await page.waitForFunction(() => /already up to date/.test(document.querySelector('#toast').textContent));
  });

  await test(D, 'shares a drill by link and opens it elsewhere', async () => {
    const link = await page.evaluate(() => drillLink(plan.drills[1]));
    ok(link.length < 2000, 'link length ' + link.length);
    const other = await browser.newContext(dev);
    const p2 = await openApp(other, link);
    await p2.waitForSelector('[data-act=sharedAdd]');
    await p2.click('[data-act=sharedAdd]');
    const got = await p2.evaluate(() => ({ name: drill.name, lines: drill.lines.length, hash: location.hash }));
    ok(got.name === '2v1 to goal' && got.lines === 6 && !got.hash, JSON.stringify(got));
    ok(!p2.errors.length, p2.errors.join('; '));
    await other.close();
  });

  await test(D, 'run practice mode counts down and moves through drills', async () => {
    await page.evaluate(() => { plan.startTime = '18:00'; openDrill(plan.drills[0].id); });
    await page.evaluate(() => ACT.runStart());
    await page.click('[data-act=runToggle]');
    await page.waitForTimeout(1200);
    const clock = await page.textContent('#runClock');
    ok(/^\d+:\d\d$/.test(clock), 'clock ' + clock);
    await page.screenshot({ path: path.join(out, `${D}-run.png`) });
    await page.click('[data-act=runNext]');
    ok(await page.evaluate(() => runIdx()) === 1, 'next drill');
    await page.click('[data-act=runStop]');
    ok(await page.evaluate(() => run === null && !document.body.classList.contains('running')));
  });

  await test(D, 'saves a drill to the library and adds it to the plan', async () => {
    await page.evaluate(() => openLibSave());
    await page.click('#lsTags [data-v=Finishing]');
    await page.click('[data-act=libSaveGo]');
    await page.evaluate(() => openLibrary());
    await page.click('#libTagRow [data-v=Finishing]');
    const n = await page.evaluate(() => plan.drills.length);
    await page.click('.libitem [data-act=libAdd]');
    ok(await page.evaluate(() => plan.drills.length) === n + 1);
  });

  await test(D, 'roster names show on players', async () => {
    await page.evaluate(() => { settings.roster.A = parseRoster('A', '17 Jake Smith\n4 Ava Lee'); settings.labelMode = 'jerseyName'; ACT.assignRoster(); });
    const labels = await page.evaluate(() => drill.objects.filter(o => o.type === 'player' && o.team === 'A').map(innerLabel));
    ok(labels.includes('17'), labels.join(','));
    ok(!(await page.evaluate(() => JSON.stringify(packDrill(drill)))).includes('Jake'), 'names leaked into share link');
  });

  if (dev.hasTouch && !isWebKit) { // two-finger touch needs Chromium's DevTools protocol
    await test(D, 'pinch zooms without placing anything', async () => {
      await page.evaluate(() => ACT.tool({ dataset: { v: 'cone' } }));
      const n = await page.evaluate(() => drill.objects.length);
      const c = await stageCenter(page);
      const cdp = await ctx.newCDPSession(page);
      const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, i) => ({ x: p[0], y: p[1], id: i })) });
      await T('touchStart', [[c.x, c.y - 20]]);
      await T('touchStart', [[c.x, c.y - 20], [c.x, c.y + 20]]);
      for (let i = 1; i <= 8; i++) await T('touchMove', [[c.x, c.y - 20 - i * 10], [c.x, c.y + 20 + i * 10]]);
      await T('touchEnd', []);
      const z = await page.evaluate(() => ({ s: zoom && zoom.s, n: drill.objects.length }));
      ok(z.s > 2 && z.n === n, JSON.stringify(z));
      await page.click('#zoomBtn');
      await page.evaluate(() => ACT.tool({ dataset: { v: 'select' } }));
    });
  }

  await test(D, 'left-end half view', async () => {
    await page.evaluate(() => { ACT.view({ dataset: { v: 'half' } }); ACT.flipEnd(); });
    const v = await page.evaluate(() => ({ view: drill.view, vb: board.getAttribute('viewBox') }));
    ok(v.view === 'halfL', JSON.stringify(v));
    await page.screenshot({ path: path.join(out, `${D}-left-half.png`) });
  });

  await test(D, 'goals, mini goals, markers, gear and field styles', async () => {
    const r = await page.evaluate(() => {
      ACT.view({ dataset: { v: 'full' } }); const n0 = drill.objects.length;
      const place = (t, x, y) => { const o = makeObj(t, { x, y }); drill.objects.push(o); return o; };
      const g = place('net', 150, 40); netMini = true; const m = place('net', 60, 40); netMini = false;
      place('disc', 90, 30); place('pole', 95, 30); gearKind = 'ladder'; place('gear', 100, 90); gearKind = 'mannequin'; place('gear', 110, 90);
      renderObjects();
      const types = drill.objects.slice(n0).map(o => o.type).join(',');
      const shown = ['net', 'minigoal', 'disc', 'pole', 'ladder', 'mannequin'].every(t => drill.objects.some(o => o.type === t && document.querySelector(`#objLayer [data-oid="${o.id}"]`)));
      const styles = Object.keys(FIELD_STYLES).map(k => { ACT.rinkStyle({ dataset: { v: k } }); return settings.field === k && !!document.querySelector('#rinkLayer rect'); });
      ACT.rinkStyle({ dataset: { v: 'stripes' } });
      return { types, shown, styles, rot: [g.rot, m.rot] };
    });
    ok(r.types === 'net,minigoal,disc,pole,ladder,mannequin' && r.shown && r.styles.every(Boolean) && r.rot[0] === 180 && r.rot[1] === 0, JSON.stringify(r));
    await page.screenshot({ path: path.join(out, `${D}-equipment.png`) });
  });

  await test(D, 'captions, line timing and stations', async () => {
    await page.evaluate(() => { openDrill(plan.drills[1].id); drill.captions = { 1: 'Wide lane', 2: 'Backdoor pass' }; const l = drill.lines.find(x => x.kind === 'pass'); l.delay = 1; l.speed = 1.5; drill.stations.n = 3; refresh(); renderRink(); });
    await page.click('[data-act=animNext]');
    await page.waitForFunction(() => document.querySelector('#capView').textContent.includes('Wide lane'));
    const t = await page.evaluate(() => A.steps[1].tracks.map(x => x.delay));
    ok(t.includes(1), 'delay ' + t);
    ok(await page.evaluate(() => drillSVG(drill, 'tt', 0).includes('Station 2')), 'station labels');
    await page.evaluate(() => { animReset(); drill.stations.n = 0; renderRink(); });
  });

  await test(D, 'print layouts render', async () => {
    await page.evaluate(() => { window.print = () => {}; });
    for (const m of ['full', 'sheet', 'bench']) {
      await page.evaluate(m => doPrint(m), m);
      ok(await page.evaluate(() => document.querySelector('#printArea').innerHTML.length > 500), m);
    }
  });

  await test(D, 'attendance, groups and templates', async () => {
    await page.evaluate(() => { plan.absent = [settings.roster.A[1].id]; makeGroups(2); closeModal(); });
    ok(await page.evaluate(() => plan.groups.length === 2 && !plan.groups.flat().includes(plan.absent[0])), 'groups');
    const n = await page.evaluate(() => db.plans.length);
    await page.evaluate(() => newFromTpl('b60'));
    ok(await page.evaluate(n => db.plans.length === n + 1 && sumMin(plan) === 60, n), 'template');
  });

  await test(D, 'plan version history restores', async () => {
    await page.evaluate(async () => { drill.name = 'Before'; touch(); forceHist.add(plan.id); await saveNow(); drill.name = 'After'; touch(); forceHist.add(plan.id); await saveNow(); });
    const h = await page.evaluate(() => store.get('hist:' + plan.id).then(h => h.map(v => v.t)));
    ok(h.length >= 2, 'versions ' + h.length);
    await page.evaluate(t => histPick(t, false), h[h.length - 2]);
    ok(await page.evaluate(() => drill.name) === 'Before');
  });

  await test(D, 'no script errors', async () => { ok(!page.errors.length, page.errors.join('; ')); });
  await ctx.close();
}

// Things that only need one screen size.
{
  const D = 'Mac';
  await test(D, 'syncs plans between two devices through an encrypted gist', async () => {
    // A stand-in for the GitHub gist API, shared by both "devices". Its CORS headers match GitHub's documented ones.
    const gists = new Map(); let n = 0;
    const tag = c => '"' + c.length + '-' + [...c].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7) + '"';
    const fake = async route => {
      const req = route.request(), u = new URL(req.url()), auth = req.headers()['authorization'];
      const json = (status, body, headers = {}) => route.fulfill({ status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-expose-headers': 'ETag', ...headers }, body: body === null ? '' : JSON.stringify(body) });
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Authorization, Content-Type, If-Match, If-Modified-Since, If-None-Match, If-Unmodified-Since, X-Requested-With', 'access-control-allow-methods': 'GET,POST,PATCH' } });
      if (auth !== 'Bearer good-token') return json(401, { message: 'Bad credentials' });
      const m = u.pathname.match(/^\/gists(?:\/(\w+))?$/);
      if (!m) return json(404, {});
      if (!m[1] && req.method() === 'GET') return json(200, [...gists].map(([id, g]) => ({ id, files: { [g.name]: {} } })));
      if (!m[1] && req.method() === 'POST') { const b = JSON.parse(req.postData()), name = Object.keys(b.files)[0], id = 'g' + (++n); gists.set(id, { name, content: b.files[name].content, public: b.public }); return json(201, { id }); }
      const g = gists.get(m[1]); if (!g) return json(404, {});
      if (req.method() === 'PATCH') { const b = JSON.parse(req.postData()); g.content = b.files[g.name].content; }
      const et = tag(g.content);
      // Playwright can't answer 304 in WebKit, so there an unchanged gist comes back in full (the app handles both).
      if (BROWSER !== 'webkit' && req.method() === 'GET' && req.headers()['if-none-match'] === et) return json(304, null, { ETag: et });
      return json(200, { id: m[1], files: { [g.name]: { content: g.content, truncated: false } } }, { ETag: et });
    };
    // No service worker here: in WebKit, Playwright's routes miss requests from a page a service worker controls.
    const opts = { viewport: { width: 1200, height: 800 }, serviceWorkers: 'block' };
    const ctxA = await browser.newContext(opts), ctxB = await browser.newContext(opts);
    await ctxA.route('https://api.github.com/**', fake); await ctxB.route('https://api.github.com/**', fake);
    const a = await openApp(ctxA);
    // Device A turns sync on with a token from the Settings → Sync tab.
    await a.evaluate(() => openSettings('sync'));
    await a.fill('#syTok', 'good-token');
    await a.click('[data-act=syncOn]');
    await a.waitForFunction(() => syncOn() && syncState().last);
    ok(gists.size === 1 && [...gists.values()][0].public === false, 'one secret gist');
    await a.evaluate(async () => { closeModal(); const p = newPlan('Sync test'); db.plans.push(p); await saveNow(); await syncNow(); });
    const stored = [...gists.values()][0].content;
    ok(!stored.includes('Sync test') && !stored.includes('Sample practice') && JSON.parse(stored).format === 1, 'gist holds only ciphertext');
    // Device B opens A's setup link: it gets A's plans and drops its own untouched sample plan.
    const link = await a.evaluate(() => setupLink());
    const b = await openApp(ctxB, link);
    await b.waitForFunction(() => db.plans.some(p => p.name === 'Sync test'));
    const bNames = await b.evaluate(() => db.plans.map(p => p.name).sort().join('|'));
    ok(bNames === 'Sample practice|Sync test', bNames);
    ok(await b.evaluate(() => !location.hash), 'setup link removed from the address');
    // A change on B reaches A; a deletion on B removes it on A.
    await b.evaluate(async () => { const p = db.plans.find(x => x.name === 'Sync test'); p.name = 'Renamed on B'; p.updated = Date.now(); await saveNow(); await syncNow(); });
    await a.evaluate(() => syncNow());
    ok(await a.evaluate(() => db.plans.some(p => p.name === 'Renamed on B')), 'rename synced');
    await b.evaluate(async () => { db.plans = db.plans.filter(p => p.name !== 'Renamed on B'); await saveNow(); await syncNow(); });
    await a.evaluate(() => syncNow());
    ok(await a.evaluate(() => !db.plans.some(p => p.name === 'Renamed on B')), 'deletion synced');
    // Both devices change the same plan before syncing: both versions are kept.
    await a.evaluate(async () => { const p = db.plans[0]; p.notesA = 1; p.name = 'Edited on A'; p.updated = Date.now(); await saveNow(); });
    await b.evaluate(async () => { const p = db.plans[0]; p.name = 'Edited on B'; p.updated = Date.now() + 5; await saveNow(); });
    await a.evaluate(() => syncNow()); await b.evaluate(() => syncNow()); await a.evaluate(() => syncNow());
    const aN = await a.evaluate(() => db.plans.map(p => p.name).sort().join('|')), bN = await b.evaluate(() => db.plans.map(p => p.name).sort().join('|'));
    ok(aN === bN && aN.includes('Edited on B') && aN.includes('Edited on A (other device)'), aN + ' / ' + bN);
    ok(!a.errors.length && !b.errors.length, a.errors.concat(b.errors).join('; '));
    // A token GitHub turns down stops sync with a notice.
    await a.evaluate(() => { const s = syncState(); s.token = 'expired'; localStorage.setItem(SYNC.key, JSON.stringify(s)); return syncNow(); });
    ok(await a.evaluate(() => /token/.test(document.querySelector('#notice').textContent)), 'expired token notice');
    await ctxA.close(); await ctxB.close();
  });
  await test(D, 'opens plans and settings from the old soccer app', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    await ctx.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('soccerPlanner.settings.v1', JSON.stringify({ teams: { A: { name: 'Lions', color: '#ca8a04' }, B: { name: 'Team B', color: '#dc2626' } }, field: 'checker', printWhite: true, center: { type: 'shield', initials: 'LFC' } }));
      localStorage.setItem('soccerPlanner.v1', JSON.stringify({ plans: [{ id: 'sp1', name: 'Old soccer', date: '2026-11-02', drills: [{ id: 'sd1', name: 'Finishing', minutes: 12, view: 'half', objects: [{ id: 'a', type: 'disc', x: 120, y: 30 }, { id: 'b', type: 'pole', x: 130, y: 30 }, { id: 'c', type: 'minigoal', x: 150, y: 60, rot: 90 }, { id: 'd', type: 'puck', x: 140, y: 64 }], lines: [{ id: 'l', kind: 'shot', color: '#111827', step: 1, points: [{ x: 140, y: 64 }, { x: 199, y: 64 }] }] }] }], cur: 'sp1', curDrill: 'sd1' }));
    });
    const p = await openApp(ctx);
    const r = await p.evaluate(() => ({ name: plan.name, types: drill.objects.map(o => o.type).join(','), field: settings.field, print: settings.printStyle, center: settings.center.type, idb: !!store.idb, logo: !!document.querySelector('#rinkLayer text') }));
    ok(r.name === 'Old soccer' && r.types === 'disc,pole,minigoal,puck' && r.field === 'checker' && r.print === 'white' && r.center === 'shield' && r.idb && r.logo, JSON.stringify(r));
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });

  await test(D, 'moves old localStorage plans into IndexedDB', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    await ctx.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('soccerPlanner.v1', JSON.stringify({ plans: [{ id: 'old1', name: 'Old plan', date: '2026-01-05', drills: [{ id: 'd1', name: 'Old drill', minutes: 5, objects: [], lines: [] }] }], cur: 'old1', curDrill: 'd1' }));
    });
    const p = await openApp(ctx);
    ok(await p.evaluate(() => db.plans.length === 1 && plan.name === 'Old plan' && !!store.idb));
    const keys = await p.evaluate(() => store.getAll().then(a => Object.keys(a)));
    ok(keys.includes('plan:old1') && keys.includes('meta'), keys.join(','));
    await ctx.close();
  });

  await test(D, 'two windows stay in step and never lose edits', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const a = await openApp(ctx), b = await openApp(ctx);
    await a.evaluate(() => { plan.name = 'Renamed in A'; touch(); return saveNow(); });
    await b.waitForFunction(() => plan.name === 'Renamed in A', null, { timeout: 5000 });
    // simultaneous edits: both windows change the same plan before hearing from each other
    await a.evaluate(() => { store.chan.onmessage = null; });
    await b.evaluate(() => { store.chan.onmessage = null; });
    await a.evaluate(() => { plan.name = 'A edit'; touch(); return saveNow(); });
    await b.evaluate(() => { plan.name = 'B edit'; touch(); return saveNow(); });
    const names = await b.evaluate(() => db.plans.map(p => p.name).sort());
    ok(names.includes('A edit') && names.some(n => n.startsWith('B edit')), names.join(' | '));
    await ctx.close();
  });

  await test(D, 'opens offline after the first visit and offers new versions', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const p = await openApp(ctx, BASE);
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    await ctx.setOffline(true);
    await p.reload();
    await p.waitForFunction(() => typeof db !== 'undefined' && db && db.plans.length > 0);
    await ctx.setOffline(false);
    await ctx.close();
  });

  await test(D, 'records the animation as a video', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 }, acceptDownloads: true });
    const p = await openApp(ctx);
    await p.evaluate(() => openDrill(plan.drills[1].id));
    if (!(await p.evaluate(() => videoMime()))) { results.push('  – Mac: video skipped: this browser cannot record'); await ctx.close(); return; }
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('[data-act=video]')]);
    const f = path.join(out, dl.suggestedFilename());
    await dl.saveAs(f);
    ok(/\.(mp4|webm)$/.test(f) && fs.statSync(f).size > 50000, f);
    ok(!p.errors.length, p.errors.join('; '));
    await ctx.close();
  });
}

await browser.close();
server.close();
console.log(results.join('\n'));
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
