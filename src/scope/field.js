import * as THREE from "three";

// A scalar field on a square grid that covers the dish (centre at 0,0).
// Used for anything that spreads through the water: signals, nutrients, oxygen.
// Units: micrometres for space, seconds for time.

export class Field {
  constructor(size, radius) {
    this.n = size;
    this.radius = radius;
    this.h = (2 * radius) / size; // µm per grid cell
    this.data = new Float32Array(size * size);
    this.tmp = new Float32Array(size * size);
    this.bytes = new Uint8Array(size * size);
    this.texture = new THREE.DataTexture(this.bytes, size, size, THREE.RedFormat, THREE.UnsignedByteType);
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.needsUpdate = true;
  }

  // Grid coordinates (fractional) for a point in µm.
  gx(x) {
    return (x + this.radius) / this.h - 0.5;
  }

  sample(x, y) {
    const n = this.n;
    let fx = this.gx(x);
    let fy = this.gx(y);
    if (fx < 0) fx = 0;
    else if (fx > n - 1.001) fx = n - 1.001;
    if (fy < 0) fy = 0;
    else if (fy > n - 1.001) fy = n - 1.001;
    const ix = fx | 0;
    const iy = fy | 0;
    const tx = fx - ix;
    const ty = fy - iy;
    const i = iy * n + ix;
    const d = this.data;
    return (
      (d[i] * (1 - tx) + d[i + 1] * tx) * (1 - ty) +
      (d[i + n] * (1 - tx) + d[i + n + 1] * tx) * ty
    );
  }

  deposit(x, y, amount) {
    const n = this.n;
    const ix = Math.round(this.gx(x));
    const iy = Math.round(this.gx(y));
    if (ix < 0 || iy < 0 || ix >= n || iy >= n) return;
    this.data[iy * n + ix] += amount;
  }

  // Explicit diffusion with decay. D in µm²/s, decay in 1/s.
  // Splits dt into sub-steps when needed to stay stable.
  diffuse(D, decay, dt) {
    const n = this.n;
    const limit = (0.2 * this.h * this.h) / Math.max(D, 1e-6);
    const steps = Math.max(1, Math.ceil(dt / limit));
    const sdt = dt / steps;
    const k = (D * sdt) / (this.h * this.h);
    const keep = Math.exp(-decay * sdt);
    for (let s = 0; s < steps; s++) {
      const a = this.data;
      const b = this.tmp;
      for (let y = 0; y < n; y++) {
        const row = y * n;
        const up = y > 0 ? row - n : row;
        const down = y < n - 1 ? row + n : row;
        for (let x = 0; x < n; x++) {
          const i = row + x;
          const l = x > 0 ? i - 1 : i;
          const r = x < n - 1 ? i + 1 : i;
          const lap = a[l] + a[r] + a[up + x] + a[down + x] - 4 * a[i];
          b[i] = (a[i] + k * lap) * keep;
        }
      }
      this.data = b;
      this.tmp = a;
    }
  }

  clear() {
    this.data.fill(0);
  }

  // Copy into the 8-bit texture. Values at `full` and above show as full strength.
  upload(full = 1) {
    const d = this.data;
    const out = this.bytes;
    const s = 255 / full;
    for (let i = 0; i < d.length; i++) {
      const v = d[i] * s;
      out[i] = v > 255 ? 255 : v < 0 ? 0 : v;
    }
    this.texture.needsUpdate = true;
  }

  dispose() {
    this.texture.dispose();
  }
}
