import * as THREE from "three";

/** Mini millimetres. Inner ring is the v4 hub. Bones clip on and lock to each other. */
export const HUB_R = 12;
export const RIDGE_R = 13.4;
export const HUB_H = 6;
export const RIDGE_H = 1.2;
export const CLIP_FIT = 0.3;
export const BONE_OUT = 14.6;
export const BONE_H = 4.6;

/** Annular sector in XZ, extruded along Y. Angle centred on +Z. */
export function sector(innerR, outerR, height, angle, y0) {
  const shape = new THREE.Shape();
  const steps = 12;
  const a0 = -angle / 2;
  const a1 = angle / 2;
  for (let i = 0; i <= steps; i += 1) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const x = Math.sin(a) * outerR;
    const z = Math.cos(a) * outerR;
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  for (let i = steps; i >= 0; i -= 1) {
    const a = a0 + ((a1 - a0) * i) / steps;
    shape.lineTo(Math.sin(a) * innerR, Math.cos(a) * innerR);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, steps: 1 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y0, 0);
  return geo;
}

function atAngle(mesh, angle, radius, y) {
  mesh.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
  mesh.rotation.y = angle;
  return mesh;
}

/**
 * One printed bone of the circle. Simple: a clip on the hub,
 * a body, a peg that looks into the next bone's fork.
 */
export function makeBone(mat, { n, nest }) {
  const group = new THREE.Group();
  const step = (Math.PI * 2) / n;
  const bodySpan = step * (0.62 + nest * 0.15);
  const inner = HUB_R + CLIP_FIT;
  const yFoot = -HUB_H / 2 + RIDGE_H;
  const yBody = yFoot + 1.2;

  group.add(new THREE.Mesh(sector(inner, RIDGE_R + 0.8, 1.2, bodySpan, yFoot), mat));
  group.add(new THREE.Mesh(sector(inner, BONE_OUT, BONE_H, bodySpan, yBody), mat));

  const midR = (inner + BONE_OUT) / 2;
  const pegLen = step * (0.22 + nest * 0.2) * midR;
  const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, pegLen, 12), mat);
  peg.rotation.z = Math.PI / 2;
  atAngle(peg, bodySpan / 2, midR, yBody + BONE_H / 2);
  peg.rotateY(Math.PI / 2);
  group.add(peg);

  const forkR = 0.95;
  const fork = new THREE.Mesh(new THREE.TorusGeometry(forkR, 0.32, 8, 16, Math.PI), mat);
  fork.rotation.x = Math.PI / 2;
  fork.rotation.z = Math.PI / 2;
  atAngle(fork, -bodySpan / 2, midR, yBody + BONE_H / 2);
  group.add(fork);

  return group;
}

export function makeInnerRing(hubMat, axleMat) {
  const g = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(HUB_R, HUB_R, HUB_H, 48), hubMat);
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(RIDGE_R, RIDGE_R, RIDGE_H, 48), hubMat);
  ridge.position.y = -HUB_H / 2 + RIDGE_H / 2;
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, HUB_H + 22, 20), axleMat);
  g.add(hub, ridge, axle);
  return g;
}
