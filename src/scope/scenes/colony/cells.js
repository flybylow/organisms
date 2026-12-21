// Shewanella cells as agents. Each cell only knows what is right where it is:
// how strong the iron pull is now, what it was a moment ago, its own energy,
// and whether it is touching another cell, a grain or the dish wall.
//
// Rules, in order, every step:
//  1. Energy   — iron pull charges the cell; swimming drains it; empty → stop, charged → swim.
//  2. Sense    — compare pull now with the remembered pull. Rising → keep running longer.
//  3. Swim     — run, reverse, flick: a reversal backs the cell up; when it goes forward
//                again it flicks to a new direction about 90° off.
//                Speed rises with the pull (electrokinesis).
//  4. Jiggle   — Brownian motion shakes position and heading of every cell, moving or not.
//  5. Breathe  — a cell touching a grain uses it up a little and charges fast.
//  6. Flavins  — every cell leaks flavins into the water (handled by the scene's field).
//  7. Bump     — overlapping rods push apart and turn a little toward lining up.
//  8. Wall     — a cell that hits the dish wall slides along it.

import { Iron } from "./iron.js";

export const STILL = 0;
export const FORWARD = 1;
export const REVERSE = 2;

export const HALF_LENGTH = 0.95; // µm: centre of the rod to the centre of an end cap (rod ≈ 2.5 µm)
export const ROD_RADIUS = 0.32; // µm
const BIN = 3; // µm, spatial hash bin for bump checks
const TRANSLATION_D = 0.2; // µm²/s, Brownian diffusion of a 2.5 µm rod in water (order of magnitude)
const ROTATION_D = 0.08; // rad²/s
const CHARGE = 0.5; // energy per second at full pull
const BASAL = 0.01; // energy per second spent just staying alive
const SLEEP_LEVEL = 0.04;
const FEED_GAP = 1.2; // µm from a grain surface that counts as touching
const FEED_CHARGE = 0.6; // extra energy per second while touching iron
const FLICK_SHOW = 0.25; // s, how long a flick stays highlighted

export class Cells {
  constructor(count, dishRadius, rng) {
    this.n = count;
    this.R = dishRadius;
    this.rng = rng;
    this.x = new Float32Array(count);
    this.y = new Float32Array(count);
    this.dir = new Float32Array(count); // direction of travel, radians
    this.phase = new Uint8Array(count);
    this.energy = new Float32Array(count);
    this.memory = new Float32Array(count);
    this.pull = new Float32Array(count);
    this.speed = new Float32Array(count);
    this.flick = new Float32Array(count); // time left to show a flick
    this.feeding = new Uint8Array(count);
    // Not every cell answers the iron. In the measurements only up to ~35% of cells near a mineral
    // started swimming; the rest stayed still. Each cell gets this trait once, at birth.
    this.motile = new Uint8Array(count);

    for (let i = 0; i < count; i++) {
      const r = (dishRadius - 2) * Math.sqrt(rng.next());
      const a = rng.next() * Math.PI * 2;
      this.x[i] = r * Math.cos(a);
      this.y[i] = r * Math.sin(a);
      this.dir[i] = rng.next() * Math.PI * 2;
      this.energy[i] = rng.next() * 0.15; // everyone starts tired and still
      this.phase[i] = STILL;
      this.motile[i] = 0;
    }
    this.setMotileShare(0, rng);

    const bins = Math.ceil((2 * dishRadius) / BIN) + 1;
    this.bins = bins;
    this.head = new Int32Array(bins * bins);
    this.next = new Int32Array(count);
  }

  // Mark a share of the cells as able to swim. The order is fixed by the seed,
  // so moving the slider adds or removes the same cells every time.
  setMotileShare(share, rng) {
    if (!this.order) {
      this.order = Array.from({ length: this.n }, (_, i) => i);
      for (let i = this.n - 1; i > 0; i--) {
        const j = Math.floor(rng.next() * (i + 1));
        [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
      }
    }
    const k = Math.round(share * this.n);
    for (let r = 0; r < this.n; r++) this.motile[this.order[r]] = r < k ? 1 : 0;
  }

  step(dt, p, iron, flavin) {
    const { n, rng } = this;
    const { x, y, dir, phase, energy, memory, pull, speed, flick, feeding } = this;
    if (p.motileShare !== this.share) {
      this.share = p.motileShare;
      this.setMotileShare(p.motileShare, rng);
    }
    const drain = 1 / p.stamina;
    const jig = Math.sqrt(2 * TRANSLATION_D * p.jiggle * dt);
    const turnJig = Math.sqrt(2 * ROTATION_D * p.jiggle * dt);

    for (let i = 0; i < n; i++) {
      const f = flavin.sample(x[i], y[i]);
      const a = iron.pull(x[i], y[i], p.reach, f, p.flavinBoost);
      pull[i] = a;

      // 5. Breathe: touching a grain
      const g = iron.touching(x[i], y[i], FEED_GAP);
      feeding[i] = g ? 1 : 0;
      if (g) g.amount = Math.max(0, g.amount - p.appetite * dt);

      // 1. Energy
      const moving = phase[i] !== STILL;
      let e = energy[i] + (CHARGE * a + (g ? FEED_CHARGE : 0) - BASAL - (moving ? drain : 0)) * dt;
      energy[i] = e = e < 0 ? 0 : e > 1 ? 1 : e;
      if (!moving && e > p.wake && this.motile[i]) {
        phase[i] = FORWARD;
        memory[i] = a;
      } else if (moving && (e < SLEEP_LEVEL || !this.motile[i])) {
        phase[i] = STILL;
      }

      // 2. Sense: relative change against memory (cells feel ratios, not amounts)
      const rel = (a - memory[i]) / (memory[i] + 0.02);
      memory[i] += (a - memory[i]) * Math.min(1, dt / p.memory);

      // 3. Swim: run, reverse, flick
      if (phase[i] !== STILL) {
        const bias = Math.max(-0.5, Math.min(0.5, rel));
        let rate = p.reversal * Math.exp(-p.sensitivity * bias);
        if (phase[i] === REVERSE) rate *= 2; // backward runs are shorter
        if (rng.next() < rate * dt) {
          if (phase[i] === FORWARD) {
            phase[i] = REVERSE;
            dir[i] += Math.PI;
          } else {
            phase[i] = FORWARD;
            dir[i] += Math.PI + rng.sign() * (Math.PI / 2 + 0.35 * rng.gauss());
            flick[i] = FLICK_SHOW;
          }
        }
        const target = p.vMin + (p.vMax - p.vMin) * a;
        speed[i] += (target - speed[i]) * Math.min(1, dt * 4);
        x[i] += Math.cos(dir[i]) * speed[i] * dt;
        y[i] += Math.sin(dir[i]) * speed[i] * dt;
      } else {
        speed[i] = 0;
      }
      if (flick[i] > 0) flick[i] -= dt;

      // 4. Jiggle
      x[i] += jig * rng.gauss();
      y[i] += jig * rng.gauss();
      dir[i] += turnJig * rng.gauss() * (phase[i] === STILL ? 1.5 : 1);

      // keep out of grain bodies
      if (g) {
        const dx = x[i] - g.x;
        const dy = y[i] - g.y;
        const d = Math.hypot(dx, dy) || 1e-6;
        const min = Iron.bodyRadius(g.amount) + ROD_RADIUS;
        if (d < min) {
          x[i] = g.x + (dx / d) * min;
          y[i] = g.y + (dy / d) * min;
        }
      }
    }

    this.bump(dt, p);
    this.walls();
  }

  // 7. Bump: rods as line segments; overlapping pairs push apart and align a little.
  bump(dt, p) {
    const { n, x, y, dir, phase, head, next, bins, R } = this;
    head.fill(-1);
    for (let i = 0; i < n; i++) {
      const bx = Math.min(bins - 1, Math.max(0, Math.floor((x[i] + R) / BIN)));
      const by = Math.min(bins - 1, Math.max(0, Math.floor((y[i] + R) / BIN)));
      const b = by * bins + bx;
      next[i] = head[b];
      head[b] = i;
    }
    const touch = 2 * ROD_RADIUS;
    const reach2 = (2 * HALF_LENGTH + touch) ** 2;
    const align = p.bump * dt;
    for (let i = 0; i < n; i++) {
      const bx = Math.min(bins - 1, Math.max(0, Math.floor((x[i] + R) / BIN)));
      const by = Math.min(bins - 1, Math.max(0, Math.floor((y[i] + R) / BIN)));
      for (let oy = -1; oy <= 1; oy++) {
        const yy = by + oy;
        if (yy < 0 || yy >= bins) continue;
        for (let ox = -1; ox <= 1; ox++) {
          const xx = bx + ox;
          if (xx < 0 || xx >= bins) continue;
          for (let j = head[yy * bins + xx]; j !== -1; j = next[j]) {
            if (j <= i) continue;
            const ddx = x[j] - x[i];
            const ddy = y[j] - y[i];
            if (ddx * ddx + ddy * ddy > reach2) continue;
            const c = closest(x[i], y[i], dir[i], x[j], y[j], dir[j]);
            if (c.d >= touch) continue;
            const push = (touch - c.d) * 0.5;
            x[i] -= c.nx * push;
            y[i] -= c.ny * push;
            x[j] += c.nx * push;
            y[j] += c.ny * push;
            // line up: turn each moving rod toward the other's axis (either way round)
            if (align > 0) {
              const diff = Math.atan2(Math.sin(2 * (dir[j] - dir[i])), Math.cos(2 * (dir[j] - dir[i]))) / 2;
              const k = Math.min(0.5, align);
              if (phase[i] !== STILL) dir[i] += diff * k;
              if (phase[j] !== STILL) dir[j] -= diff * k;
            }
          }
        }
      }
    }
  }

  // 8. Wall: the far end of the rod stays inside; motion into the wall becomes motion along it.
  walls() {
    const { n, x, y, dir, R } = this;
    const limit = R - HALF_LENGTH - ROD_RADIUS;
    for (let i = 0; i < n; i++) {
      const r = Math.hypot(x[i], y[i]);
      if (r <= limit) continue;
      const ux = x[i] / r;
      const uy = y[i] / r;
      x[i] = ux * limit;
      y[i] = uy * limit;
      let dx = Math.cos(dir[i]);
      let dy = Math.sin(dir[i]);
      const out = dx * ux + dy * uy;
      if (out > 0) {
        dx -= out * ux;
        dy -= out * uy;
        if (dx * dx + dy * dy < 1e-6) {
          dx = -uy;
          dy = ux;
        }
        dir[i] = Math.atan2(dy, dx);
      }
    }
  }

  counts() {
    let still = 0, forward = 0, reverse = 0, feeding = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.phase[i] === STILL) still++;
      else if (this.phase[i] === FORWARD) forward++;
      else reverse++;
      if (this.feeding[i]) feeding++;
    }
    return { still, forward, reverse, feeding };
  }
}

// Closest points between two rods (segments of half-length HALF_LENGTH).
// Returns distance and the unit normal pointing from rod a to rod b.
const out = { d: 0, nx: 1, ny: 0 };
function closest(ax, ay, aa, bx, by, ba) {
  const h = HALF_LENGTH;
  const p1x = ax - Math.cos(aa) * h, p1y = ay - Math.sin(aa) * h;
  const d1x = Math.cos(aa) * 2 * h, d1y = Math.sin(aa) * 2 * h;
  const p2x = bx - Math.cos(ba) * h, p2y = by - Math.sin(ba) * h;
  const d2x = Math.cos(ba) * 2 * h, d2y = Math.sin(ba) * 2 * h;
  const rx = p1x - p2x, ry = p1y - p2y;
  const a = d1x * d1x + d1y * d1y;
  const e = d2x * d2x + d2y * d2y;
  const f = d2x * rx + d2y * ry;
  const c = d1x * rx + d1y * ry;
  const b = d1x * d2x + d1y * d2y;
  const denom = a * e - b * b;
  let s = denom > 1e-9 ? clamp01((b * f - c * e) / denom) : 0;
  let t = (b * s + f) / e;
  if (t < 0) {
    t = 0;
    s = clamp01(-c / a);
  } else if (t > 1) {
    t = 1;
    s = clamp01((b - c) / a);
  }
  const qx = p2x + d2x * t - (p1x + d1x * s);
  const qy = p2y + d2y * t - (p1y + d1y * s);
  const d = Math.hypot(qx, qy);
  if (d > 1e-6) {
    out.nx = qx / d;
    out.ny = qy / d;
  } else {
    const cx = bx - ax, cy = by - ay;
    const cd = Math.hypot(cx, cy) || 1;
    out.nx = cx / cd;
    out.ny = cy / cd;
  }
  out.d = d;
  return out;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
