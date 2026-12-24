/** One fox-head node. Inner bend is the lock — not a gene. */

export const KEYS = ["snout", "ears", "lumps"];

export function founder() {
  return { snout: 0.12, ears: 0.1, lumps: 0.32 };
}

export function distant() {
  return { snout: 0.9, ears: 0.78, lumps: 0.55 };
}

export function lerpGenes(a, b, t) {
  const o = {};
  for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
}

/** Linear start → end. Tile 0 is Start, tile n-1 is End. */
export function along(a, b, i, n) {
  const t = n <= 1 ? 0 : i / (n - 1);
  return lerpGenes(a, b, t);
}
