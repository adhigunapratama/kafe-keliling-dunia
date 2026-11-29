// Emulasi iPhone di Safari (landscape): tinggi terlihat ~340px + area aman (poni 47px, garis home 21px).
// Memeriksa semua tombol tetap di dalam layar pada setiap layar utama. Butuh vite preview + wrangler dev.
// node tools/smoke-iphone.mjs [outDir] [lebar] [tinggi]
// Emulasi iPhone 13 (Safari landscape): viewport 844x340 + safe-area kiri/kanan 47px, bawah 21px
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || '/tmp/ip'; require('fs').mkdirSync(out, { recursive: true });
const W = +(process.argv[3] || 844), H = +(process.argv[4] || 340);
const game = 'http://localhost:4173/', server = 'http://127.0.0.1:8787';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const SAFE = ':root{--safe-l:47px !important;--safe-r:47px !important;--safe-b:21px !important;--safe-t:0px !important}';
async function mk(name, vp) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`[${name}] ${e}`));
  await p.addInitScript((css) => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }); }, SAFE);
  await p.goto(game); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('kkd.settings', JSON.stringify({ detected: 'rendah' })); });
  return p;
}
// cek: elemen interaktif yang keluar dari layar / area aman
async function audit(p, label) {
  const bad = await p.evaluate(({ W, H }) => {
    const res = [];
    for (const el of document.querySelectorAll('button, .station-label, .ticket, .key, input, a')) {
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      if (r.bottom > H - 21 + 1 || r.top < 0 || r.left < 0 || r.right > W) res.push(`${el.className || el.tagName}`.slice(0, 40) + ` [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`);
    }
    return res;
  }, { W, H });
  console.log(label, bad.length ? 'OUT: ' + bad.join(' | ') : 'ok');
  await p.screenshot({ path: `${out}/${label}.png` });
}
const q = `?server=${encodeURIComponent(server)}`;
const chef = await mk('koki', { width: W, height: H });
const waiter = await mk('pelayan', { width: W, height: H });
await chef.goto(game + q); await chef.waitForTimeout(800); await audit(chef, '1-judul');
await chef.click('.btn-continue'); await chef.waitForSelector('.code-boxes span'); await chef.waitForTimeout(500); await audit(chef, '2-lobi');
const code = (await chef.locator('.lobby-main .code-boxes').textContent()).trim();
await waiter.goto(game + q); await waiter.click('.btn-join'); await waiter.waitForSelector('.keypad'); await audit(waiter, '3-keypad');
for (const d of code) await waiter.click(`.key-${d}`);
await waiter.click('.key-ok');
await chef.waitForSelector('.role-waiter:not(.dim)', { timeout: 10000 }); await waiter.waitForTimeout(600); await audit(waiter, '3b-tunggu');
await chef.click('.start-btn', { force: true });
await chef.waitForSelector('.chef-screen'); await waiter.waitForSelector('.waiter-screen', { timeout: 10000 });
await chef.waitForTimeout(2500);
// buat pesanan supaya HUD terisi
await chef.evaluate(() => { const { session } = window.__kkdHost; const s = session.sim.state; s.tickets.push({ id: 900, party: -1, table: 0, menu: 'burger', step: 0, quality: 1, created: s.t, state: 'cooking' }, { id: 901, party: -1, table: 1, menu: 'kentang-goreng', step: 0, quality: 1, created: s.t, state: 'cooking' }); });
await chef.waitForTimeout(800); await audit(chef, '4-koki'); await audit(waiter, '5-pelayan');
for (const [st, step, menu, name] of [['talenan', 0, 'burger', 'potong'], ['panggangan', 1, 'burger', 'balik'], ['talenan', 2, 'burger', 'susun'], ['kompor', 1, 'kentang-goreng', 'goreng']]) {
  await chef.evaluate(([step, menu]) => { const s = window.__kkdHost.session.sim.state; s.tickets = [{ id: 950 + step, party: -1, table: 0, menu, step, quality: 1, created: s.t, state: 'cooking' }]; }, [step, menu]);
  await chef.waitForTimeout(300);
  const lab = await chef.$(`[data-station="${st}"]`);
  if (!lab) { console.log('no station', st); continue; }
  await lab.click({ force: true }); await chef.waitForSelector('.mg-panel'); await chef.waitForTimeout(900);
  await audit(chef, '6-mg-' + name); await chef.click('.mg-close', { force: true }); await chef.waitForTimeout(400);
}
await chef.evaluate(() => { const { session } = window.__kkdHost; session.sim.state.sink = 2; session.sim.state.clean -= 2; });
await chef.waitForTimeout(300);
const sink = await chef.$('[data-station="wastafel"]'); if (sink) { await sink.click({ force: true }); await chef.waitForSelector('.mg-panel'); await chef.waitForTimeout(700); await audit(chef, '6-mg-cuci'); await chef.click('.mg-close', { force: true }); }
await chef.evaluate(() => { const s = window.__kkdHost.session.sim.state; s.tutorial = false; s.t = s.duration - 0.5; });
await chef.waitForSelector('.result-card', { timeout: 15000 }); await chef.waitForTimeout(2500); await audit(chef, '7-hasil-koki');
await waiter.waitForSelector('.result-card', { timeout: 15000 }); await waiter.waitForTimeout(2500); await audit(waiter, '7-hasil-pelayan');
console.log(errors.length ? errors.join('\n') : 'no errors');
await browser.close();
