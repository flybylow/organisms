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
export const MAX_AGE_MEAN = 48; // s, time a rod can live before it dies of age
const MAX_AGE_SPREAD = 14;
export const LIFE_DAYS = 20; // typical Shewanella span in wet clay (days to weeks)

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
    // Seconds of rest after a swim. Tired cells sit still so others can take the iron.
    this.rest = new Float32Array(count);
    this.live = new Uint8Array(count);
    this.nLive = 0;
    this.age = new Float32Array(count);
    this.maxAge = new Float32Array(count);

    const bins = Math.ceil((2 * dishRadius) / BIN) + 1;
    this.bins = bins;
    this.head = new Int32Array(bins * bins);
    this.next = new Int32Array(count);
  }

  rollMaxAge() {
    return Math.max(16, MAX_AGE_MEAN + MAX_AGE_SPREAD * this.rng.gauss());
  }

  die(i) {
    if (!this.live[i]) return;
    this.live[i] = 0;
    this.phase[i] = STILL;
    this.speed[i] = 0;
    this.nLive--;
  }

  // Sandbox: a full dish of tired rods. The kiosk story does not use this.
  fillDish() {
    const { n, R, rng } = this;
    for (let i = 0; i < n; i++) {
      const r = (R - 2) * Math.sqrt(rng.next());
      const a = rng.next() * Math.PI * 2;
      this.x[i] = r * Math.cos(a);
      this.y[i] = r * Math.sin(a);
      this.dir[i] = rng.next() * Math.PI * 2;
      this.energy[i] = rng.next() * 0.15;
      this.phase[i] = STILL;
      this.speed[i] = 0;
      this.rest[i] = 0;
      this.live[i] = 1;
      this.age[i] = 0;
      this.maxAge[i] = this.rollMaxAge();
    }
    this.nLive = n;
  }

  // A small mud cluster stuck to a grain — how a colony actually starts (Notion).
  seedAt(cx, cy, radius, k) {
    const { n, rng } = this;
    const count = Math.max(4, Math.min(n, k | 0));
    this.live.fill(0);
    this.nLive = 0;
    for (let i = 0; i < count; i++) {
      const r = radius * Math.sqrt(rng.next());
      const a = rng.next() * Math.PI * 2;
      this.x[i] = cx + r * Math.cos(a);
      this.y[i] = cy + r * Math.sin(a);
      this.dir[i] = rng.next() * Math.PI * 2;
      this.energy[i] = rng.next() * 0.08;
      this.phase[i] = STILL;
      this.speed[i] = 0;
      this.rest[i] = 1 + 3 * rng.next();
      this.live[i] = 1;
      this.age[i] = 0;
      this.maxAge[i] = this.rollMaxAge();
    }
    this.nLive = count;
  }

  huddle(cx, cy, radius) {
    const { n, rng } = this;
    if (this.nLive === 0) {
      this.seedAt(cx, cy, radius, Math.max(10, Math.round(n * 0.04)));
      return;
    }
    for (let i = 0; i < n; i++) {
      if (!this.live[i]) continue;
      const r = radius * Math.sqrt(rng.next());
      const a = rng.next() * Math.PI * 2;
      this.x[i] = cx + r * Math.cos(a);
      this.y[i] = cy + r * Math.sin(a);
      this.phase[i] = STILL;
      this.speed[i] = 0;
      this.energy[i] = rng.next() * 0.1;
      this.rest[i] = 1 + 2 * rng.next();
    }
  }

  // Binary fission into free slots. Boom only. Cap is this.n, not more rods than the dish holds.
  fission(dt, doubling) {
    const { n, rng, live } = this;
    if (this.nLive >= n || this.nLive === 0) return;
    const p = dt / doubling;
    for (let i = 0; i < n && this.nLive < n; i++) {
      if (!live[i] || this.energy[i] < 0.22 || rng.next() >= p) continue;
      let j = -1;
      for (let s = 0; s < n; s++) {
        if (!live[s]) {
          j = s;
          break;
        }
      }
      if (j < 0) return;
      const a = this.dir[i] + Math.PI / 2;
      this.x[j] = this.x[i] + Math.cos(a) * 1.4;
      this.y[j] = this.y[i] + Math.sin(a) * 1.4;
      this.dir[j] = this.dir[i] + rng.range(-0.4, 0.4);
      this.energy[i] *= 0.5;
      this.energy[j] = this.energy[i];
      this.phase[j] = STILL;
      this.speed[j] = 0;
      this.rest[j] = 0.4 + rng.next();
      this.memory[j] = this.memory[i];
      this.live[j] = 1;
      this.age[j] = 0;
      this.maxAge[j] = this.rollMaxAge();
      this.nLive++;
    }
  }

  cull(dt, halfLife, keep) {
    const { n, rng, live } = this;
    if (this.nLive <= keep) return;
    const p = 1 - Math.pow(0.5, dt / halfLife);
    for (let i = 0; i < n && this.nLive > keep; i++) {
      if (!live[i] || rng.next() >= p) continue;
      this.die(i);
    }
  }

  sleepAll() {
    for (let i = 0; i < this.n; i++) {
      if (!this.live[i]) continue;
      this.phase[i] = STILL;
      this.speed[i] = 0;
      this.energy[i] = Math.min(this.energy[i], 0.05);
    }
  }

  step(dt, p, iron, flavin) {
    const { n, rng, rest } = this;
    const { x, y, dir, phase, energy, memory, pull, speed, flick, feeding } = this;
    const drain = 1 / p.stamina;
    const jig = Math.sqrt(2 * TRANSLATION_D * p.jiggle * dt);
    const turnJig = Math.sqrt(2 * ROTATION_D * p.jiggle * dt);
    const startRate = p.motileShare * 1.8;

    for (let i = 0; i < n; i++) {
      if (!this.live[i]) continue;
      this.age[i] += dt;
      if (this.age[i] >= this.maxAge[i]) {
        this.die(i);
        continue;
      }
      const f = flavin.sample(x[i], y[i]);
      const a = iron.pull(x[i], y[i], p.reach, f, p.flavinBoost);
      pull[i] = a;

      // 5. Breathe: touching a grain
      const g = iron.touching(x[i], y[i], FEED_GAP);
      feeding[i] = g ? 1 : 0;
      if (g) g.amount = Math.max(0, g.amount - p.appetite * dt);

      // 1. Energy — any cell can swim if it is charged and near iron. After a run it
      // rests, so the same rods do not keep the floor. Far from a grain they only jiggle.
      const moving = phase[i] !== STILL;
      let e = energy[i] + (CHARGE * a + (g ? FEED_CHARGE : 0) - BASAL - (moving ? drain : 0)) * dt;
      energy[i] = e = e < 0 ? 0 : e > 1 ? 1 : e;
      if (moving && e < SLEEP_LEVEL) {
        phase[i] = STILL;
        rest[i] = 4 + 5 * rng.next();
      } else if (!moving) {
        if (rest[i] > 0) rest[i] -= dt;
        else if (e > p.wake && a > 0.05 && startRate > 0 && rng.next() < startRate * dt) {
          phase[i] = FORWARD;
          memory[i] = a;
        }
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
      if (!this.live[i]) continue;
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
      if (!this.live[i]) continue;
      const bx = Math.min(bins - 1, Math.max(0, Math.floor((x[i] + R) / BIN)));
      const by = Math.min(bins - 1, Math.max(0, Math.floor((y[i] + R) / BIN)));
      for (let oy = -1; oy <= 1; oy++) {
        const yy = by + oy;
        if (yy < 0 || yy >= bins) continue;
        for (let ox = -1; ox <= 1; ox++) {
          const xx = bx + ox;
          if (xx < 0 || xx >= bins) continue;
          for (let j = head[yy * bins + xx]; j !== -1; j = next[j]) {
            if (j <= i || !this.live[j]) continue;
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
      if (!this.live[i]) continue;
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
      if (!this.live[i]) continue;
      if (this.phase[i] === STILL) still++;
      else if (this.phase[i] === FORWARD) forward++;
      else reverse++;
      if (this.feeding[i]) feeding++;
    }
    return { live: this.nLive, still, forward, reverse, feeding };
  }

  ages() {
    let sum = 0;
    let left = 0;
    let n = 0;
    for (let i = 0; i < this.n; i++) {
      if (!this.live[i]) continue;
      sum += this.age[i];
      left += Math.max(0, this.maxAge[i] - this.age[i]);
      n++;
    }
    return { avg: n ? sum / n : 0, left: n ? left / n : 0 };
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
