/**
 * Heads + two disks, no clutch. Same meshes as /ring/.
 * Writes Mini mm STLs into the flagellar-motor print workshop for Blender.
 *
 *   node scripts/export-fox-bed.mjs
 */
import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
import { along, distant, founder } from "../src/ring/genes.js";
import { foxMesh, PEG } from "../src/ring/fox.js";

const OUT = "/Users/warddem/dev/stepper/flagellar-motor/print/fox-bed";
const N = 12;
const NEST = 0.28;
const PLATE_H = 1.5;
const AIR = 0.4;
const HOLE = 3.6;
const POST_R = 3.2;
const X_H = 2;
const X_W = 8;
const THRUST = 0.4;
const MARGIN = 1.5;

function insertDepth() {
  return 3.15 + NEST * 2.4;
}

function matePitch(a, b) {
  return a.geometry.boundingBox.max.x - b.geometry.boundingBox.min.x - insertDepth();
}

function ringGeo(inner, outer, height, y0) {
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
  geo.deleteAttribute("uv");
  geo.deleteAttribute("normal");
  return geo;
}

function bake(mesh) {
  mesh.updateMatrixWorld(true);
  const geo = mesh.geometry.clone();
  geo.applyMatrix4(mesh.matrixWorld);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  return geo;
}

function writeStl(file, object) {
  const exporter = new STLExporter();
  const data = exporter.parse(object, { binary: true });
  const buf = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  fs.writeFileSync(file, buf);
}

function meshOf(geo, name) {
  const mesh = new THREE.Mesh(geo);
  mesh.name = name;
  return mesh;
}

const a = founder();
const b = distant();
const heads = [];
for (let i = 0; i < N; i += 1) {
  const geo = foxMesh(along(a, b, i, N));
  const mesh = new THREE.Mesh(geo);
  mesh.name = `Head_${String(i + 1).padStart(2, "0")}`;
  heads.push(mesh);
}

let sum = 0;
for (let i = 0; i < N; i += 1) sum += matePitch(heads[i], heads[(i + 1) % N]);
const pitch = sum / N;
const minRad = 9 - PEG.z1 - 0.2;
const rad = THREE.MathUtils.clamp(pitch / (2 * Math.sin(Math.PI / N)), minRad, 32);

let inner = Infinity;
let outerSum = 0;
let y0 = Infinity;
let y1 = -Infinity;
for (let i = 0; i < N; i += 1) {
  const ang = (i / N) * Math.PI * 2;
  heads[i].rotation.y = ang;
  heads[i].position.set(Math.sin(ang) * rad, 0, Math.cos(ang) * rad);
  const box = heads[i].geometry.boundingBox;
  inner = Math.min(inner, rad + Math.max(box.min.z, PEG.z1));
  outerSum += rad + Math.max(box.max.z, 0);
  y0 = Math.min(y0, box.min.y);
  y1 = Math.max(y1, box.max.y);
}
let rMax = 0;
for (const head of heads) {
  head.updateMatrixWorld(true);
  const baked = bake(head);
  const bb = baked.boundingBox;
  rMax = Math.max(rMax, Math.hypot(bb.min.x, bb.min.z), Math.hypot(bb.max.x, bb.max.z));
  baked.dispose();
}
const plateOut = rMax + MARGIN;
const botY = y0 - AIR - PLATE_H;
const topY = y1 + AIR;

const bottom = ringGeo(HOLE, plateOut, PLATE_H, botY);
const top = ringGeo(HOLE, plateOut, PLATE_H, topY);
bottom.computeVertexNormals();
top.computeVertexNormals();

fs.mkdirSync(OUT, { recursive: true });

const group = new THREE.Group();
group.add(meshOf(bottom, "Disk_Bottom"), meshOf(top, "Disk_Top"));
for (const head of heads) group.add(meshOf(bake(head), head.name));
group.rotation.x = Math.PI / 2;
group.updateMatrixWorld(true);
const baked = [];
for (const child of [...group.children]) {
  baked.push(meshOf(bake(child), child.name));
}
while (group.children.length) group.remove(group.children[0]);
for (const m of baked) group.add(m);
group.updateMatrixWorld(true);
let zMin = Infinity;
for (const m of group.children) {
  m.geometry.computeBoundingBox();
  zMin = Math.min(zMin, m.geometry.boundingBox.min.z);
}
for (const m of group.children) m.geometry.translate(0, 0, -zMin);

const lift = X_H + THRUST;
for (const m of group.children) m.geometry.translate(0, 0, lift);
let topZ = 0;
for (const m of group.children) {
  m.geometry.computeBoundingBox();
  topZ = Math.max(topZ, m.geometry.boundingBox.max.z);
}
const xLen = plateOut * 2 + 6;
const armA = new THREE.BoxGeometry(xLen, X_W, X_H);
armA.translate(0, 0, X_H / 2);
const armB = new THREE.BoxGeometry(X_W, xLen, X_H);
armB.translate(0, 0, X_H / 2);
const postH = topZ + 2;
const post = new THREE.CylinderGeometry(POST_R, POST_R, postH, 32);
post.rotateX(Math.PI / 2);
post.translate(0, 0, postH / 2);
for (const g of [armA, armB, post]) {
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
}
const axle = mergeGeometries([armA, armB, post]);
axle.computeVertexNormals();
group.add(meshOf(axle, "Axle_X"));

writeStl(path.join(OUT, "disk-bottom.stl"), group.children.find((c) => c.name === "Disk_Bottom"));
writeStl(path.join(OUT, "axle-x.stl"), group.children.find((c) => c.name === "Axle_X"));
writeStl(path.join(OUT, "disk-top.stl"), group.children.find((c) => c.name === "Disk_Top"));
for (const head of group.children.filter((c) => c.name.startsWith("Head_"))) {
  writeStl(path.join(OUT, `${head.name.toLowerCase().replace("_", "-")}.stl`), head);
}
writeStl(path.join(OUT, "assembly.stl"), group);
for (const child of group.children) {
  const n = child.geometry.getAttribute("position")?.count ?? 0;
  console.log(`${child.name}: ${n} verts`);
}

const note = `Fox-head bed — Mini PLA, 1 unit = 1 mm, Z up
12 heads between two lids. Lids spin on the X post.
X prints flat on the bed (post up). Hole Ø ${(HOLE * 2).toFixed(1)} mm, post Ø ${(POST_R * 2).toFixed(1)} mm, 0.4 mm air.

Open in Blender:  ../scenes/fox_bed.blend
Rebuild:  node ~/dev/organisms/scripts/export-fox-bed.mjs
`;
fs.writeFileSync(path.join(OUT, "README.txt"), note);
console.log(note);
console.log(`Wrote ${OUT}`);
