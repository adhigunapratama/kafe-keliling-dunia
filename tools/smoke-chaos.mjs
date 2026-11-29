// Uji "seperti anak-anak": HP Koki + tablet Adik mengetuk acak selama satu level (dipersingkat),
// termasuk HP Koki pindah aplikasi. Gagal bila simulasi berhenti, ada error, atau layar Hasil tidak muncul.
// Jalankan dulu: (cd worker && npx wrangler dev --port 8787)  dan  npx vite preview --port 4173
// Lalu: node tools/smoke-chaos.mjs [seed] [gameUrl] [serverUrl]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const game = process.argv[3] || 'http://localhost:4173/', server = process.argv[4] || 'http://127.0.0.1:8787';
const seed = +(process.argv[2] || 1);
let rs = seed; const rnd = () => (rs = (rs * 1103515245 + 12345) % 2147483648) / 2147483648;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
async function newPage(name, viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`[${name}] ${e}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|ERR_/.test(m.text())) errors.push(`[${name}] ${m.text()}`); });
  await page.goto(game);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('kkd.settings', JSON.stringify({ detected: 'rendah' })); });
  return page;
}
const q = `?server=${encodeURIComponent(server)}`;
const chef = await newPage('koki', { width: 844, height: 390 });
const waiter = await newPage('pelayan', { width: 1024, height: 700 });
await chef.goto(game + q); await chef.click('.btn-continue');
await chef.waitForSelector('.code-boxes span');
const code = (await chef.locator('.lobby-main .code-boxes').textContent()).trim();
await waiter.goto(game + q); await waiter.click('.btn-join'); await waiter.waitForSelector('.keypad');
for (const d of code) await waiter.click(`.key-${d}`);
await waiter.click('.key-ok');
await chef.waitForSelector('.role-waiter:not(.dim)', { timeout: 10000 });
await chef.click('.start-btn', { force: true });
await chef.waitForSelector('.chef-screen'); await waiter.waitForSelector('.waiter-screen', { timeout: 10000 });
// speed: sim runs at real time; we shorten the level
await chef.evaluate(() => { const s = window.__kkdHost.session.sim.state; s.duration = 110; s.tutorial = false; });
const simT = () => chef.evaluate(() => window.__kkdHost?.session?.sim.state.t ?? -1);
let lastT = -1, stalls = 0, hidden = false;
const t0 = Date.now();
while (Date.now() - t0 < 150000) {
  // Adik: ketuk acak di layar (70% di ruang makan, kadang tombol emoji), kadang mengikuti panduan
  for (let i = 0; i < 4; i++) {
    if (rnd() < 0.5) {
      await waiter.evaluate(() => { const s = window.__kkdGuest.getState(); const v = window.__kkdWaiterView; if (!s || !v || s.waiter.goal) return;
        const tg = window.__kkdSuggest(s); if (!tg) return; const pt = v.targetPoint(s, tg); if (!pt) return;
        const host = document.querySelector('.waiter-screen .view-host'); const r = host.getBoundingClientRect(); const [x, y] = v.project(pt.x, pt.y, pt.z);
        const hit = document.elementFromPoint(r.left + x, r.top + y); hit?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + x, clientY: r.top + y })); });
    } else {
      const x = 30 + rnd() * 960, y = 80 + rnd() * 580;
      if (!(x < 120 && y < 90)) await waiter.mouse.click(x, y).catch(() => {});
    }
    await waiter.waitForTimeout(150 + rnd() * 400);
  }
  // Kakak: ketuk stasiun acak, kadang menyelesaikan mini-game, kadang menutup; bel; cuci
  const r = rnd();
  const panel = await chef.$('.mg-panel');
  if (panel) {
    if (rnd() < 0.3) await chef.click('.mg-close', { force: true }).catch(() => {});
    else await chef.evaluate(() => { const { session } = window.__kkdHost; const s = session.sim.state; if (s.sink > 0 && document.querySelector('.mg-gosok')) session.sim.washPlate(); else { const tk = s.tickets.find((t) => t.state === 'cooking'); if (tk) session.sim.completeStep(tk.id, 0.9); } document.querySelector('.mg-close')?.click(); });
  } else if (r < 0.55) {
    const labels = await chef.$$('.station-label');
    if (labels.length) await labels[Math.floor(rnd() * labels.length)].click({ force: true }).catch(() => {});
  } else if (r < 0.75) await chef.click('.bell-btn', { force: true }).catch(() => {});
  else if (r < 0.85) { const tks = await chef.$$('.ticket'); if (tks.length) await tks[Math.floor(rnd() * tks.length)].click({ force: true }).catch(() => {}); }
  // sesekali HP Koki "pindah aplikasi" lalu kembali
  if (!hidden && rnd() < 0.04) {
    hidden = true;
    await chef.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await waiter.waitForTimeout(1500);
    const paused = await waiter.locator('.pause-guest').count();
    console.log('host hidden -> waiter sees pause:', paused > 0);
    await chef.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
    await waiter.waitForTimeout(800);
    console.log('host back -> waiter pause gone:', (await waiter.locator('.pause-guest').count()) === 0);
  }
  const t = await simT();
  const ended = await chef.evaluate(() => window.__kkdHost.session.sim.state.ended);
  if (ended) break;
  if (Math.round(t) % 15 < 2) console.log('t', t.toFixed(0), await chef.evaluate(() => { const s = window.__kkdHost.session.sim.state; return JSON.stringify({ carry: s.waiter.carry?.k, goal: s.waiter.goal, parties: s.parties.map((p) => p.state), tickets: s.tickets.length, pass: s.pass.length }); }));
  if (t <= lastT) { stalls++; } else stalls = 0;
  if (stalls > 6) { console.log('STALL: sim time not advancing at', t); break; }
  lastT = t;
}
await chef.waitForTimeout(3000);
const st = await chef.evaluate(() => { const s = window.__kkdHost.session.sim.state; return { t: +s.t.toFixed(1), ended: s.ended, stats: s.stats, plates: window.__kkdHost.session.sim.plateCount(), total: s.totalPlates }; });
console.log('seed', seed, JSON.stringify(st));
const screens = [await chef.locator('.result-card').count(), await waiter.locator('.result-card').count()];
console.log('result screens:', screens[0], screens[1]);
console.log(errors.length ? 'ERRORS:\n' + [...new Set(errors)].join('\n') : 'no console errors');
await browser.close();
process.exit(!errors.length && st.ended && screens[0] && screens[1] ? 0 : 1);
