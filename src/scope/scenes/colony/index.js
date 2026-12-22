// Scene: a Shewanella colony in a dish with iron grains.
// See cells.js for the per-cell rules and iron.js for the grains.

import * as THREE from "three";
import { Field } from "../../field.js";
import { Dish } from "../../dish.js";
import { STATE_COLOURS } from "../../looks.js";
import { PARAMS } from "./params.js";
import { Iron } from "./iron.js";
import { Cells, FORWARD, REVERSE, HALF_LENGTH, ROD_RADIUS, MAX_AGE_MEAN, LIFE_DAYS } from "./cells.js";
import { createStory } from "./cycle.js";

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
    "around the grains comes out of those rules. On the kiosk a colony starts as a small cluster " +
    "on one grain, divides in the boom, sleeps, then leaves the dish empty before the next seed. " +
    "The rust lumps are ferrihydrite aggregates with goethite needles. Click the dish to drop one.",
  dishRadius: DISH_RADIUS,
  params: PARAMS,
  create,
};

function create({ stage, params, rng, look, story: tellStory = false }) {
  const group = new THREE.Group();
  stage.world.add(group);

  const dish = new Dish(DISH_RADIUS);
  group.add(dish.mesh);

  const flavin = new Field(FLAVIN_GRID, DISH_RADIUS);
  const halo = new Field(HALO_GRID, DISH_RADIUS);
  const iron = new Iron();
  iron.scatter(params.grains, DISH_RADIUS, rng);
  const cells = new Cells(params.count, DISH_RADIUS, rng);
  if (tellStory) seedInoculum();
  else cells.fillDish();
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

  const grainGeometry = ironFruit(rng);
  const grainMaterial = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    vertexColors: true,
    depthWrite: true,
  });
  const MAX_GRAINS = 64;
  const grains = new THREE.InstancedMesh(grainGeometry, grainMaterial, MAX_GRAINS);
  grains.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  grains.frustumCulled = false;
  grains.renderOrder = 3;
  group.add(grains);

  const hemi = new THREE.HemisphereLight(0xfff1e0, 0x2a1c14, 0.55);
  const key = new THREE.DirectionalLight(0xffe2c4, 1.45);
  key.position.set(-90, 55, 45);
  const fill = new THREE.DirectionalLight(0x8a7360, 0.4);
  fill.position.set(70, -40, 55);
  group.add(hemi, key, fill);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1, 1, 1);
  const gone = new THREE.Vector3(0, 0, 0);
  const v = new THREE.Vector3();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const euler = new THREE.Euler(0, 0, 0, "ZXY");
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

  function seedInoculum() {
    const g = iron.grains[0];
    const k = Math.max(12, Math.round(params.count * 0.05));
    if (g) cells.seedAt(g.x, g.y, Iron.bodyRadius(g.amount) + 5, k);
    else cells.seedAt(0, 0, 10, k);
  }

  let lifeT = 0;

  function doRestock() {
    iron.scatter(params.grains, DISH_RADIUS, rng);
    flavin.clear();
    flavin.upload(FLAVIN_FULL);
    lifeT = 0;
    if (tellStory) seedInoculum();
    else for (let i = 0; i < cells.n; i++) cells.energy[i] = rng.next() * 0.12;
    repaintHalo();
  }

  const story = tellStory ? createStory({ cells, iron, params, restock: doRestock }) : null;

  // --- simulation -----------------------------------------------------------
  function step(dt) {
    story?.step(dt);
    // Sleep and the hole sit on wall-clock time; don't let 16× blow the still rods around.
    const tick = story?.ending() ? dt / Math.max(params.timeScale, 1) : dt;
    if (!story?.ending()) lifeT += tick;
    cells.step(tick, params, iron, flavin);
    // cells that are breathing on iron make more flavin; a still, starved cell makes almost none
    const release = params.flavinMake * FLAVIN_RATE * tick;
    if (release > 0)
      for (let i = 0; i < cells.n; i++) {
        if (!cells.live[i]) continue;
        flavin.deposit(cells.x[i], cells.y[i], release * (0.1 + cells.pull[i]));
      }
    flavin.diffuse(FLAVIN_D, params.flavinFade, tick);
    haloClock -= tick;
    if (haloClock <= 0) {
      haloClock = HALO_EVERY;
      repaintHalo();
    }
  }

  // --- drawing --------------------------------------------------------------
  function draw() {
    for (let i = 0; i < cells.n; i++) {
      if (!cells.live[i]) {
        m.compose(v.set(0, 0, -10), q, gone);
        rods.setMatrixAt(i, m);
        rims.setMatrixAt(i, m);
        continue;
      }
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
    grains.count = Math.min(list.length, MAX_GRAINS);
    for (let k = 0; k < grains.count; k++) {
      const g = list[k];
      if (g.amount < 0.02) {
        m.compose(v.set(0, 0, -10), q, gone);
        grains.setMatrixAt(k, m);
        continue;
      }
      const r = Iron.bodyRadius(g.amount);
      euler.set(g.pitch, g.roll, g.spin);
      q.setFromEuler(euler);
      v.set(g.x, g.y, 0.06);
      m.compose(v, q, new THREE.Vector3(r, r * g.squash, r));
      grains.setMatrixAt(k, m);
      colour.copy(spent).lerp(fresh, g.amount);
      grains.setColorAt(k, colour);
    }
    grains.instanceMatrix.needsUpdate = true;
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
    foodLeft() {
      return iron.remaining();
    },
    restock: doRestock,
    phase() {
      return story?.label() ?? null;
    },
    debug() {
      return { beat: story?.id() ?? null, live: cells.nLive };
    },
    stats() {
      const c = cells.counts();
      const days = (lifeT / MAX_AGE_MEAN) * LIFE_DAYS;
      return [
        ["Live", c.live],
        ["Still", c.still],
        ["Running", c.forward],
        ["Reversing", c.reverse],
        ["At iron", c.feeding],
        ["Iron left", `${Math.round(iron.remaining() * 100)}%`],
        ["Avg age", `${days.toFixed(1)} d`],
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
      for (const o of [rodGeometry, rimGeometry, rodMaterial, rimMaterial, grainGeometry, grainMaterial]) o.dispose();
      rods.dispose();
      rims.dispose();
      grains.dispose();
    },
  };
}

// Ferrihydrite aggregates as a raspberry of round drupelets. Real crystallites
// are a few nm; this is the clump you see at cell scale, not a star or a square.
function ironFruit(rng) {
  const geos = [];

  function berry(radius, x, y, z) {
    const g = new THREE.SphereGeometry(radius, 14, 10);
    g.translate(x, y, z);
    geos.push(g);
  }

  berry(0.32, 0, 0, 0.32);
  const rings = [
    { n: 6, d: 0.46, r: 0.26 },
    { n: 10, d: 0.82, r: 0.24 },
  ];
  for (const ring of rings) {
    for (let i = 0; i < ring.n; i++) {
      const a = (i / ring.n) * Math.PI * 2 + rng.range(-0.06, 0.06);
      const d = ring.d + rng.range(-0.03, 0.03);
      const rad = ring.r * rng.range(0.9, 1.08);
      berry(rad, Math.cos(a) * d, Math.sin(a) * d, rad * 0.82);
    }
  }
  for (let i = 0; i < 7; i++) {
    const a = rng.next() * Math.PI * 2;
    const d = rng.next() * 0.4;
    const rad = 0.14 + rng.next() * 0.08;
    berry(rad, Math.cos(a) * d, Math.sin(a) * d, 0.48 + rad);
  }

  const geometry = mergeGeos(geos);
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  const span = Math.max(Math.abs(bb.min.x), Math.abs(bb.max.x), Math.abs(bb.min.y), Math.abs(bb.max.y), 1e-6);
  geometry.scale(1 / span, 1 / span, 1 / span);
  geometry.computeBoundingBox();
  geometry.translate(0, 0, -geometry.boundingBox.min.z);
  geometry.computeVertexNormals();
  shadeFruit(geometry);
  return geometry;
}

function mergeGeos(geos) {
  let nPos = 0;
  let nIdx = 0;
  for (const g of geos) {
    nPos += g.attributes.position.count;
    nIdx += g.index ? g.index.count : g.attributes.position.count;
  }
  const positions = new Float32Array(nPos * 3);
  const indices = new Uint32Array(nIdx);
  let w = 0;
  let offset = 0;
  let iw = 0;
  for (const g of geos) {
    positions.set(g.attributes.position.array, w);
    w += g.attributes.position.array.length;
    if (g.index) {
      const arr = g.index.array;
      for (let i = 0; i < arr.length; i++) indices[iw++] = arr[i] + offset;
    }
    offset += g.attributes.position.count;
    g.dispose();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  return geometry;
}

function shadeFruit(geometry) {
  const pos = geometry.attributes.position;
  const nor = geometry.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  geometry.computeBoundingBox();
  const z0 = geometry.boundingBox.min.z;
  const z1 = geometry.boundingBox.max.z;
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(nor, i);
    const h = (p.z - z0) / (z1 - z0 + 1e-6);
    const k = Math.min(1, 0.48 + 0.32 * Math.max(0, n.z) + 0.14 * h + 0.12 * Math.min(1, Math.hypot(p.x, p.y)));
    colors[i * 3] = k;
    colors[i * 3 + 1] = k * 0.96;
    colors[i * 3 + 2] = k * 0.9;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}
