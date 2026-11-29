import { describe, expect, it } from 'vitest';
import { tableLayout, DINING } from '../src/data/layouts';
import { CAM_OFFSET } from '../src/engine/view';

/**
 * Gelembung tamu (di atas kepala tamu kursi kiri) tidak boleh menutupi jendela saji,
 * meja lain, atau gelembung meja lain. Proyeksi = kamera ortografis game (satuan dunia).
 */
const el = Math.atan2(CAM_OFFSET.y, Math.hypot(CAM_OFFSET.x, CAM_OFFSET.z));
const S = Math.sin(el), C = Math.cos(el);
const proj = (x: number, y: number, z: number): [number, number] => [(x - z) / Math.SQRT2, ((x + z) / Math.SQRT2) * S - y * C];
type R = [number, number, number, number];
const overlap = (a: R, b: R) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const bubble = (t: { x: number; z: number }): R => { const [bx, by] = proj(t.x - DINING.chairOffset, 2.15, t.z); return [bx - 0.78, by - 1.1, bx + 0.78, by]; };
const table = (t: { x: number; z: number }): R => { const [cx, cy] = proj(t.x, 0.78, t.z); const [, fy] = proj(t.x, 0, t.z); return [cx - 0.95, cy - 0.55, cx + 0.95, fy + 0.5]; };
const [px, py] = proj(DINING.pass.x + 0.3, 1.3, DINING.pass.z);
const passR: R = [px - 0.8, py - 0.9, px + 0.8, py + 0.7];
// gelembung bel + makanan di atas jendela saji
const [qx, qy] = proj(DINING.pass.x, 2.1, DINING.pass.z - 0.6);
const passBubble: R = [qx - 0.6, qy - 1.1, qx + 1.9, qy];

describe('tata letak meja', () => {
  for (const n of [3, 4]) {
    it(`${n} meja: gelembung tidak menutupi jendela saji atau meja lain`, () => {
      const ts = tableLayout(n);
      for (const a of ts) {
        expect(overlap(bubble(a), passR)).toBe(0);
        expect(overlap(bubble(a), passBubble)).toBe(0);
        for (const b of ts) if (a !== b) {
          expect(overlap(bubble(a), table(b))).toBe(0);
          expect(overlap(bubble(a), bubble(b))).toBe(0);
        }
      }
    });
  }
});
