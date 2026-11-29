import { describe, expect, it } from 'vitest';
import { CafeSim } from '../src/game/sim';
import { suggestWaiterTarget } from '../src/game/guide';
import { Rng } from '../src/game/rng';
import { LEVELS } from '../src/data/levels';
import { RECIPES } from '../src/data/recipes';
import type { Target } from '../src/game/types';

/**
 * Uji "anak-anak": Pelayan dan Koki mengetuk sembarang (seperti anak 5 & 9 tahun),
 * lalu bot sempurna mengambil alih. Game tidak boleh macet: setelah ketukan acak,
 * bot harus selalu bisa membuat kemajuan lagi.
 */
const PROGRESS = new Set(['seated', 'order', 'ticket', 'served', 'happy', 'angry', 'collect', 'dropDirty', 'washed', 'pickup', 'dishReady']);

function randomTarget(sim: CafeSim, r: Rng): Target {
  const s = sim.state;
  const k = r.int(0, 4);
  if (k === 0) return { k: 'pass' };
  if (k <= 2 && s.parties.length) return { k: 'party', id: r.pick(s.parties).id };
  return { k: 'table', id: r.int(0, s.tables.length - 1) };
}

function chaosThenBot(level: number, seed: number) {
  const sim = new CafeSim({ level, seed });
  const r = new Rng(seed * 7 + 1);
  let lastProgress = 0;
  sim.on((e) => { if (PROGRESS.has(e.e)) lastProgress = sim.state.t; });
  const dt = 1 / 20;
  const chaosUntil = r.range(20, sim.state.duration * 0.6);
  let chefBusy = 0, nextTap = 0;
  while (!sim.state.ended) {
    const s = sim.state;
    const chaos = s.t < chaosUntil;
    if (chaos) {
      if (s.t >= nextTap) { sim.waiterTap(randomTarget(sim, r)); nextTap = s.t + r.range(0.1, 3); }
      if (s.t >= chefBusy) {
        const roll = r.next();
        const tk = s.tickets.find((t) => t.state === 'cooking');
        if (roll < 0.4 && tk) sim.completeStep(tk.id, r.next());
        else if (roll < 0.6) sim.washPlate();
        else if (roll < 0.75) sim.ringBell();
        chefBusy = s.t + r.range(0.5, 4);
      }
    } else {
      if (!s.waiter.goal) { const tg = suggestWaiterTarget(s); if (tg) sim.waiterTap(tg); }
      if (s.t >= chefBusy) {
        const tk = s.tickets.find((t) => t.state === 'cooking');
        if (tk) { sim.completeStep(tk.id, 1); chefBusy = s.t + 2.5; }
        else if (s.sink > 0) { sim.washPlate(); chefBusy = s.t + 1.5; }
      }
      if (s.pass.some((d) => !d.announced)) sim.ringBell();
      // macet = ada tamu di kafe tetapi tidak ada kemajuan selama 60 detik permainan bot
      const busy = s.parties.some((p) => p.state !== 'leaving');
      if (busy && s.t - Math.max(lastProgress, chaosUntil) > 60) {
        throw new Error(`macet di level ${level} seed ${seed} t=${s.t.toFixed(1)} carry=${JSON.stringify(s.waiter.carry)} parties=${JSON.stringify(s.parties.map((p) => [p.state, p.table]))} tables=${JSON.stringify(s.tables.map((t) => [t.party, t.dirty]))} clean=${s.clean} sink=${s.sink} pass=${s.pass.length} tickets=${s.tickets.length}`);
      }
    }
    sim.tick(dt);
    expect(sim.plateCount()).toBe(s.totalPlates);
  }
  return sim;
}

describe('fuzz: ketukan acak tidak pernah membuat game macet', () => {
  // hanya level yang resepnya sudah tersedia
  for (const L of LEVELS.filter((l) => l.menus.every((m) => RECIPES[m]))) {
    it(`level ${L.id}`, () => {
      for (let seed = 1; seed <= 300; seed++) chaosThenBot(L.id, seed);
    }, 120_000);
  }
});
