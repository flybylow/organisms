/**
 * Current End morph (distant genes) as one Mini mm STL, Z-up, no peg.
 * The disk tubes are the lock; this file is only the face.
 *
 *   node scripts/export-best-head.mjs
 */
import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
import { distant } from "../src/ring/genes.js";
import { foxMesh } from "../src/ring/fox.js";

const OUT = "/Users/warddem/dev/stepper/flagellar-motor/print/fox-bed/head-best.stl";
const g = distant();
const geo = foxMesh(g, { peg: false });
geo.rotateX(Math.PI / 2);
geo.computeVertexNormals();
geo.computeBoundingBox();
const bb = geo.boundingBox;
const mesh = new THREE.Mesh(geo);
const exporter = new STLExporter();
const data = exporter.parse(mesh, { binary: true });
const buf = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, buf);
console.log(
  `best morph reach=${g.snout} lean=${g.ears} node=${g.lumps}`,
  `bbox x ${bb.min.x.toFixed(2)}..${bb.max.x.toFixed(2)}`,
  `y ${bb.min.y.toFixed(2)}..${bb.max.y.toFixed(2)}`,
  `z ${bb.min.z.toFixed(2)}..${bb.max.z.toFixed(2)}`,
  `-> ${OUT}`,
);
