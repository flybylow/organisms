import * as THREE from "three";

/** Mini millimetres. Discs on a hollow tube, metal wire through the middle. */
export const WIRE_R = 1.5;
export const TUBE_IN = 1.8;
export const TUBE_OUT = 6;
export const DISC_R = 8.6;
export const DISC_H = 3.2;
export const WALL_OUT = 10.4;
export const WALL_H = 1.6;
export const BLOCK_D = 2.8;
/** Outer face of the block the head plugs into. */
export const BLOCK_OUT = WALL_OUT + BLOCK_D;
export const SKIN_R = 40;

/** Hole in the block. Peg is this minus PEG_CLR per side. */
export const SOCKET = { x: 1.28, y: 1.45, depth: 1.7 };
/** Radial clearance, Mini PLA. */
export const PEG_CLR = 0.22;
/** Option A: collar to outer ring. */
export const SLIP = 0.4;
export const COLLAR_T = 1.3;
export const PIN_R = 0.65;
export const PIN_LEN = 7.2;

export function pitch(n) {
  return ((2 * Math.PI * SKIN_R) / Math.max(1, n)) * 1.08;
}

/** Annular sector in XZ, extruded along Y. Angle centred on +Z. */
export function sector(innerR, outerR, height, angle, y0) {
  const shape = new THREE.Shape();
  const steps = 10;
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

function ringMesh(inner, outer, height, mat, y0) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
  if (inner > 0) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 40 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y0, 0);
  return new THREE.Mesh(geo, mat);
}

function addBlock(group, mat, wallOuter) {
  const w = 3.5;
  const h = 3.4;
  const d = BLOCK_D;
  const z0 = wallOuter;
  const z1 = wallOuter + d;
  const holeZ = z1 - SOCKET.depth;

  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, z1 - z0 - SOCKET.depth), mat);
  back.position.set(0, 0, z0 + (holeZ - z0) / 2);
  group.add(back);

  const sideW = (w - SOCKET.x * 2) / 2;
  const left = new THREE.Mesh(new THREE.BoxGeometry(sideW, h, SOCKET.depth), mat);
  left.position.set(-(SOCKET.x + sideW / 2), 0, holeZ + SOCKET.depth / 2);
  const right = left.clone();
  right.position.x = -left.position.x;
  group.add(left, right);

  const lipH = (h - SOCKET.y * 2) / 2;
  const top = new THREE.Mesh(new THREE.BoxGeometry(SOCKET.x * 2, lipH, SOCKET.depth), mat);
  top.position.set(0, SOCKET.y + lipH / 2, holeZ + SOCKET.depth / 2);
  const bot = top.clone();
  bot.position.y = -top.position.y;
  group.add(top, bot);
}

/**
 * One block sticking out of the disc wall. The head peg plugs into it.
 */
export function makeBone(mat, wallOut = WALL_OUT) {
  const group = new THREE.Group();
  addBlock(group, mat, wallOut);
  return group;
}

/** Sizes that follow the current disc. Tube stays inside the wall. */
export function hubSize(blockOut = BLOCK_OUT) {
  const wallOut = blockOut - BLOCK_D;
  const tubeOut = Math.min(TUBE_OUT, Math.max(2.4, wallOut - 2.2));
  const tubeIn = Math.min(TUBE_IN, tubeOut - 1.1);
  const wireR = Math.min(WIRE_R, tubeIn - 0.25);
  const collarOut = tubeOut + COLLAR_T;
  const slipIn = collarOut + SLIP;
  const discR = Math.max(slipIn + 2.4, wallOut - (WALL_OUT - DISC_R));
  const stackH = DISC_H * 2 + 0.4;
  const yBot = -stackH / 2;
  const pinY = stackH / 2 + 1.15;
  const inZ = (tubeOut + slipIn) / 2;
  const outZ = discR + 3.4;
  return {
    wallOut,
    tubeOut,
    tubeIn,
    wireR,
    collarOut,
    slipIn,
    discR,
    stackH,
    yBot,
    pinY,
    inZ,
    outZ,
  };
}

/** Fixed metal rod. Does not turn. */
export function makeWire(axleMat, blockOut = BLOCK_OUT) {
  const { wireR, stackH } = hubSize(blockOut);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(wireR, wireR, stackH + 8, 20), axleMat);
  wire.name = "wire";
  return wire;
}

/** Hollow tube + inner collar, keyed together. Always turns with the motor. */
export function makeDrive(hubMat, blockOut = BLOCK_OUT) {
  const g = new THREE.Group();
  g.name = "drive";
  const { tubeOut, tubeIn, collarOut, stackH, yBot } = hubSize(blockOut);
  const tube = ringMesh(tubeIn, tubeOut, stackH + 3.2, hubMat, yBot - 1.6);
  const key = new THREE.Mesh(new THREE.BoxGeometry(0.55, stackH + 3.4, 0.8), hubMat);
  key.position.set(0, 0, tubeOut - 0.1);
  tube.add(key);
  const collar = ringMesh(tubeOut, collarOut, stackH, hubMat, yBot);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(PIN_R * 2.2, PIN_R * 2.2, collarOut - tubeOut + 0.4), hubMat);
  slot.position.set(0, stackH / 2 + PIN_R * 0.2, (tubeOut + collarOut) / 2);
  g.add(tube, collar, slot);
  return g;
}

/** Outer fox-head carousel. Rides on SLIP around the collar. */
export function makeOuterHub(hubMat, blockOut = BLOCK_OUT) {
  const g = new THREE.Group();
  g.name = "outer-hub";
  const { wallOut, slipIn, discR, yBot } = hubSize(blockOut);
  const lower = ringMesh(slipIn, discR, DISC_H, hubMat, yBot);
  const wall = ringMesh(discR - 0.2, wallOut, WALL_H, hubMat, yBot);
  const upper = ringMesh(slipIn, discR, DISC_H, hubMat, yBot + DISC_H + 0.4);
  g.add(lower, wall, upper);
  return g;
}

/** Radial pin. Local +Z. Slide z between inZ and outZ. */
export function makePin(mat, blockOut = BLOCK_OUT) {
  const { pinY, inZ } = hubSize(blockOut);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(PIN_R, PIN_R, PIN_LEN, 12), mat);
  pin.rotation.x = Math.PI / 2;
  pin.position.set(0, pinY, inZ);
  pin.name = "pin";
  return pin;
}

/** Stationary stop/post. Pin-out drops into the fork and parks the ring. */
export function makeStop(mat, blockOut = BLOCK_OUT) {
  const { pinY, outZ } = hubSize(blockOut);
  const g = new THREE.Group();
  g.name = "stop";
  const z = outZ + PIN_LEN * 0.35;
  const post = new THREE.Mesh(new THREE.BoxGeometry(2.2, pinY + 4.5, 1.6), mat);
  post.position.set(0, (pinY + 4.5) / 2 - 4.5, z);
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.4, 2.2), mat);
  left.position.set(-PIN_R - 0.45, pinY, z);
  const right = left.clone();
  right.position.x = -left.position.x;
  g.add(post, left, right);
  return g;
}

export function makeInnerRing(hubMat, axleMat, blockOut = BLOCK_OUT) {
  const g = new THREE.Group();
  g.add(makeWire(axleMat, blockOut), makeDrive(hubMat, blockOut), makeOuterHub(hubMat, blockOut));
  return g;
}

const PLATE_H = 1.4;
const RIM = 1.3;
const SINK = 1.6;
const ROD_CLR = 0.4;

/**
 * Always-on top and bottom plates of the reusable skeleton.
 * They stop at the inner of the heads so the faces stick out past the rim.
 */
export function makePlates(mat, blockOut, innerR, outerR, y0, y1) {
  const { slipIn } = hubSize(blockOut);
  const hole = slipIn + ROD_CLR;
  const collarOut = slipIn + 0.35;
  const plateOut = innerR + Math.max(0, outerR - innerR) * 0.45;
  const botY = y0 - PLATE_H;
  const topY = y1;
  const g = new THREE.Group();
  g.name = "plates";

  const bottom = ringMesh(hole, plateOut, PLATE_H, mat, botY);
  const top = ringMesh(hole, plateOut, PLATE_H, mat, topY);
  const botCollar = ringMesh(hole, collarOut, SINK, mat, botY + PLATE_H);
  const topCollar = ringMesh(hole, collarOut, SINK, mat, topY - SINK);
  const botRim = ringMesh(Math.max(hole + 0.2, plateOut - RIM), plateOut, RIM, mat, botY + PLATE_H);
  const topRim = ringMesh(Math.max(hole + 0.2, plateOut - RIM), plateOut, RIM, mat, topY - RIM);

  g.add(bottom, top, botCollar, topCollar, botRim, topRim);
  return g;
}
