// Scene: a Shewanella colony in a dish with iron grains.
// See cells.js for the per-cell rules and iron.js for the grains.

import * as THREE from "three";
import { Field } from "../../field.js";
import { Dish } from "../../dish.js";
import { STATE_COLOURS } from "../../looks.js";
import { PARAMS } from "./params.js";
import { Iron } from "./iron.js";
import { Cells, FORWARD, REVERSE, HALF_LENGTH, ROD_RADIUS } from "./cells.js";

const DISH_RADIUS = 100; // µm
const FLAVIN_GRID = 100; // 2 µm cells
const FLAVIN_D = 30; // µm²/s — slowed down from real riboflavin (~400) so the cloud stays readable
const FLAVIN_RATE = 0.3; // per cell per second, times the "Flavin release" slider
const FLAVIN_FULL = 0.8; // flavin level drawn at full strength
const HALO_GRID = 128;
const HALO_EVERY = 0.2; // s of sim time between halo repaints

export default {
  id: "colony",
  title: "Shewanella colony",
  subtitle: "Iron wakes the cells",
  about:
    "Each rod follows the same few rules: iron charges it, swimming drains it, it compares iron now with a moment ago, " +
    "runs, reverses and flicks, jiggles, and pushes against its neighbours. Nothing steers the colony; the crowding " +
    "around the grains comes out of those rules. Click the dish to drop an iron grain.",
  dishRadius: DISH_RADIUS,
  params: PARAMS,
  create,
};

function create({ stage, params, rng, look }) {
  const group = new THREE.Group();
  stage.world.add(group);

  const dish = new Dish(DISH_RADIUS);
  group.add(dish.mesh);

  const flavin = new Field(FLAVIN_GRID, DISH_RADIUS);
  const halo = new Field(HALO_GRID, DISH_RADIUS);
  const iron = new Iron();
  iron.scatter(params.grains, DISH_RADIUS, rng);
  const cells = new Cells(params.count, DISH_RADIUS, rng);
  let haloClock = HALO_EVERY;

  // --- meshes ---------------------------------------------------------------
  const rodGeometry = new THREE.CapsuleGeometry(ROD_RADIUS, HALF_LENGTH * 2, 4, 10).rotateZ(Math.PI / 2);
  const rimGeometry = new THREE.CapsuleGeometry(ROD_RADIUS * 1.9, HALF_LENGTH * 2, 4, 10).rotateZ(Math.PI / 2);
  // both transparent so the rim always draws first (renderOrder) and the rod sits on top
  const rodMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false });
  const rimMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false });
  const rods = new THREE.InstancedMesh(rodGeometry, rodMaterial, cells.n);
  const rims = new THREE.InstancedMesh(rimGeometry, rimMaterial, cells.n);
  rods.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rims.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rods.frustumCulled = rims.frustumCulled = false;
  rims.renderOrder = 0;
  rods.renderOrder = 1;
  group.add(rims, rods);

  const grainGeometry = lumpy(new THREE.IcosahedronGeometry(1, 2), rng);
  const grainMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false });
  const MAX_GRAINS = 64;
  const grains = new THREE.InstancedMesh(grainGeometry, grainMaterial, MAX_GRAINS);
  grains.frustumCulled = false;
  grains.renderOrder = 3;
  // a dark edge behind each grain, so it reads as a solid mineral and not a stain
  const edgeMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false });
  const edges = new THREE.InstancedMesh(grainGeometry, edgeMaterial, MAX_GRAINS);
  edges.frustumCulled = false;
  edges.renderOrder = 2;
  group.add(edges, grains);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1, 1, 1);
  const v = new THREE.Vector3();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const colour = new THREE.Color();
  const stateColours = Object.fromEntries(Object.entries(STATE_COLOURS).map(([k, c]) => [k, new THREE.Color(c)]));
  let current = look;
  const cellColour = new THREE.Color();
  const fresh = new THREE.Color();
  const spent = new THREE.Color();

  function applyLook(next) {
    current = next;
    dish.setLook(next);
    cellColour.set(next.cell);
    rimMaterial.color.set(next.cellRim);
    rimMaterial.opacity = next.cellRimOpacity;
    fresh.set(next.ironFresh);
    spent.set(next.ironSpent);
    applyShow();
  }

  function applyShow() {
    dish.setField("A", halo.texture, current.halo, params.showHalo || params.showContours ? current.haloStrength : 0);
    dish.setField("B", flavin.texture, current.flavin, params.showFlavin ? current.flavinStrength : 0);
    dish.setContours(params.showContours);
  }

  applyLook(look);
  repaintHalo();

  function repaintHalo() {
    iron.paint(halo, params.reach, flavin, params.flavinBoost);
    halo.upload(1);
    flavin.upload(FLAVIN_FULL);
  }

  // --- simulation -----------------------------------------------------------
  function step(dt) {
    cells.step(dt, params, iron, flavin);
    // cells that are breathing on iron make more flavin; a still, starved cell makes almost none
    const release = params.flavinMake * FLAVIN_RATE * dt;
    if (release > 0)
      for (let i = 0; i < cells.n; i++) flavin.deposit(cells.x[i], cells.y[i], release * (0.1 + cells.pull[i]));
    flavin.diffuse(FLAVIN_D, params.flavinFade, dt);
    haloClock -= dt;
    if (haloClock <= 0) {
      haloClock = HALO_EVERY;
      repaintHalo();
    }
  }

  // --- drawing --------------------------------------------------------------
  function draw() {
    for (let i = 0; i < cells.n; i++) {
      q.setFromAxisAngle(zAxis, cells.dir[i]);
      v.set(cells.x[i], cells.y[i], 0.6);
      m.compose(v, q, s);
      rods.setMatrixAt(i, m);
      v.z = 0.3;
      m.compose(v, q, s);
      rims.setMatrixAt(i, m);
      rods.setColorAt(i, params.showStates ? stateColour(i) : cellColour);
    }
    rods.instanceMatrix.needsUpdate = true;
    rims.instanceMatrix.needsUpdate = true;
    if (rods.instanceColor) rods.instanceColor.needsUpdate = true;

    const list = iron.grains;
    grains.count = edges.count = Math.min(list.length, MAX_GRAINS);
    for (let k = 0; k < grains.count; k++) {
      const g = list[k];
      const r = Iron.bodyRadius(g.amount);
      q.setFromAxisAngle(zAxis, g.spin);
      v.set(g.x, g.y, 1);
      m.compose(v, q, new THREE.Vector3(r, r * g.squash, r * 0.5));
      grains.setMatrixAt(k, m);
      m.compose(v.setZ(0.9), q, new THREE.Vector3(r + 0.5, r * g.squash + 0.5, r * 0.5));
      edges.setMatrixAt(k, m);
      colour.copy(spent).lerp(fresh, g.amount);
      grains.setColorAt(k, colour);
    }
    grains.instanceMatrix.needsUpdate = true;
    edges.instanceMatrix.needsUpdate = true;
    if (grains.instanceColor) grains.instanceColor.needsUpdate = true;
  }

  function stateColour(i) {
    if (cells.feeding[i]) return stateColours.feeding;
    if (cells.flick[i] > 0) return stateColours.flick;
    if (cells.phase[i] === FORWARD) return stateColours.forward;
    if (cells.phase[i] === REVERSE) return stateColours.reverse;
    return stateColours.still;
  }

  return {
    step,
    draw,
    setLook: applyLook,
    paramChanged(key) {
      if (key.startsWith("show")) applyShow();
      if (key === "reach" || key === "flavinBoost") repaintHalo();
    },
    pointer(point) {
      if (!point || Math.hypot(point.x, point.y) > DISH_RADIUS - 6) return;
      if (iron.grains.length >= MAX_GRAINS) return;
      iron.add(point.x, point.y, rng);
      repaintHalo();
    },
    stats() {
      const c = cells.counts();
      return [
        ["Still", c.still],
        ["Running", c.forward],
        ["Reversing", c.reverse],
        ["At iron", c.feeding],
        ["Iron left", `${Math.round(iron.remaining() * 100)}%`],
      ];
    },
    legend() {
      if (!params.showStates) return [];
      return [
        [STATE_COLOURS.still, "still"],
        [STATE_COLOURS.forward, "running"],
        [STATE_COLOURS.reverse, "reversing"],
        [STATE_COLOURS.flick, "flick"],
        [STATE_COLOURS.feeding, "at iron"],
      ];
    },
    dispose() {
      stage.world.remove(group);
      dish.dispose();
      flavin.dispose();
      halo.dispose();
      for (const o of [rodGeometry, rimGeometry, rodMaterial, rimMaterial, grainGeometry, grainMaterial, edgeMaterial]) o.dispose();
      rods.dispose();
      rims.dispose();
      grains.dispose();
      edges.dispose();
    },
  };
}

// A slightly irregular blob for a mineral grain.
function lumpy(geometry, rng) {
  const pos = geometry.attributes.position;
  const p = new THREE.Vector3();
  const bumps = Array.from({ length: 5 }, () =>
    new THREE.Vector3(rng.gauss(), rng.gauss(), rng.gauss()).normalize(),
  );
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    let k = 1;
    for (const b of bumps) k += 0.12 * Math.max(0, p.dot(b)) ** 3;
    p.multiplyScalar(k);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}
