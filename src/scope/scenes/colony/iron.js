// Iron grains: solid Fe(III) oxide that Shewanella can breathe onto.
// A grain has an amount from 1 (fresh, rust) to 0 (used up, grey Fe(II)).
// Its pull on cells falls off with distance; flavins in the water stretch that reach.

export const GRAIN_MIN_R = 2.4; // µm, body radius of an almost spent grain
export const GRAIN_MAX_R = 11; // µm, body radius of a fresh grain

export class Iron {
  constructor() {
    this.grains = [];
  }

  static bodyRadius(amount) {
    return GRAIN_MIN_R + (GRAIN_MAX_R - GRAIN_MIN_R) * Math.sqrt(Math.max(0, amount));
  }

  scatter(count, dishRadius, rng) {
    this.grains = [];
    let tries = 0;
    while (this.grains.length < count && tries < 2000) {
      tries++;
      const r = dishRadius * 0.8 * Math.sqrt(rng.next());
      const a = rng.next() * Math.PI * 2;
      const x = r * Math.cos(a);
      const y = r * Math.sin(a);
      if (this.grains.some((g) => Math.hypot(g.x - x, g.y - y) < dishRadius * 0.35)) continue;
      this.add(x, y, rng);
    }
  }

  add(x, y, rng) {
    this.grains.push({
      x,
      y,
      amount: 1,
      spin: rng.next() * Math.PI * 2,
      pitch: rng.range(0.08, 0.28),
      roll: rng.range(-0.18, 0.18),
      squash: rng.range(0.88, 1.12),
    });
  }

  // Pull felt at a point, 0..~1. `flavin` is the local flavin level.
  pull(x, y, reach, flavin, boost) {
    const L = reach * (1 + boost * Math.min(flavin, 1.5));
    let sum = 0;
    for (const g of this.grains) {
      if (g.amount <= 0.001) continue;
      const d = Math.hypot(x - g.x, y - g.y) - Iron.bodyRadius(g.amount);
      const t = d <= 0 ? 0 : d / L;
      sum += g.amount * Math.exp(-t * t * 2);
    }
    return sum > 1 ? 1 : sum;
  }

  // Nearest grain whose surface is within `gap` µm, or null.
  touching(x, y, gap) {
    let best = null;
    let bestD = gap;
    for (const g of this.grains) {
      if (g.amount <= 0.001) continue;
      const d = Math.hypot(x - g.x, y - g.y) - Iron.bodyRadius(g.amount);
      if (d < bestD) {
        bestD = d;
        best = g;
      }
    }
    return best;
  }

  remaining() {
    if (!this.grains.length) return 0;
    return this.grains.reduce((s, g) => s + g.amount, 0) / this.grains.length;
  }

  // Paint the pull into a Field for display.
  paint(field, reach, flavinField, boost) {
    const n = field.n;
    const d = field.data;
    for (let iy = 0; iy < n; iy++) {
      const y = -field.radius + (iy + 0.5) * field.h;
      for (let ix = 0; ix < n; ix++) {
        const x = -field.radius + (ix + 0.5) * field.h;
        d[iy * n + ix] = this.pull(x, y, reach, flavinField.sample(x, y), boost);
      }
    }
  }
}
