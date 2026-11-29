/**
 * Loop render global. Hanya berjalan bila ada yang aktif, dan berhenti saat tab tidak terlihat.
 */
type Tick = (dt: number, now: number) => void;
const ticks = new Set<Tick>();
let raf = 0;
let last = 0;
let paused = false;

function frame(now: number) {
  raf = 0;
  if (paused || ticks.size === 0) return;
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
  last = now;
  // minta frame berikutnya DULU, supaya satu error tidak menghentikan seluruh game
  raf = requestAnimationFrame(frame);
  ticks.forEach((f) => {
    try { f(dt, now / 1000); }
    catch (err) { reportError(err); }
  });
}
function kick() { if (!raf && !paused && ticks.size) { last = 0; raf = requestAnimationFrame(frame); } }

let lastReport = 0;
function reportError(err: unknown) {
  const t = performance.now();
  if (t - lastReport > 2000) { lastReport = t; console.error('[loop] error di satu tick (game tetap berjalan):', err); }
}

export function addTick(f: Tick) { ticks.add(f); kick(); return () => { ticks.delete(f); }; }

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
    if (paused) { cancelAnimationFrame(raf); raf = 0; } else kick();
  });
}
