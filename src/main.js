import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const ANGSTROM_PER_NM = 10;
const ANGSTROM_PER_UM = 10_000;
// Typical head-hair width used for the comparison. Real hairs are often 50–100 μm.
const HAIR_DIAMETER_UM = 70;
const HAIR_DIAMETER_A = HAIR_DIAMETER_UM * ANGSTROM_PER_UM;

const canvas = document.querySelector("#view");
const sizeEl = document.querySelector("#size");
const hairEl = document.querySelector("#hair");
const hairUnitEl = document.querySelector("#hair-unit");
const hairPanel = document.querySelector("#hair-panel");
const markerLabel = document.querySelector("#marker-label");
const modelCount = document.querySelector("#model-count");
const scaleEl = document.querySelector("#scale");
const scaleBar = document.querySelector("#scale-bar");
const scaleLabel = document.querySelector("#scale-label");
const hairLink = document.querySelector("#hair-link");
const hairLinkLabel = document.querySelector("#hair-link-label");
const markerEl = document.querySelector("#marker");
const hairLabel = document.querySelector("#hair-label");
const zoomIn = document.querySelector("#zoom-in");
const zoomOut = document.querySelector("#zoom-out");
const titleEl = document.querySelector("#model-title");
const organismEl = document.querySelector("#organism");
const moreCopy = document.querySelector("#more-copy");
const sourceEl = document.querySelector("#source");
const kickerEl = document.querySelector("#kicker");
const prevModel = document.querySelector("#prev-model");
const nextModel = document.querySelector("#next-model");

const MODELS = [
  {
    title: "Cytochrome c-553",
    organism: "Sporosarcina pasteurii",
    url: "/models/cytochrome-c-553/cytochrome-c-553-surface.glb",
    units: "angstrom",
    subject: "protein",
    color: "#a33d3a",
    notes: [
      "The protein, not the whole cell. Older papers call this organism Bacillus pasteurii.",
      "Shows an iron-heme electron-shuttle protein, as a molecular surface.",
      "The red is the colour of cytochrome in solution. A single molecule is far too small to see.",
      "Colonies of this bacterium are creamy white to pale cream. This view shows the protein, so the red belongs to the molecule.",
    ],
    source: {
      links: [
        ["NIH 3D", "https://3d.nih.gov/entries/10494"],
        ["CC BY", "https://creativecommons.org/licenses/by/4.0/"],
      ],
      more: "Cytochrome c-553 surface, NIH 3D entry 10494, from PDB 1C75. Structure by Benini, Ciurli, Rypniewski, and Wilson. Shown here in a viewer, with colour and lighting changed. Licence: CC BY 4.0.",
    },
  },
  {
    title: "Cytochrome c7",
    organism: "Geobacter sulfurreducens",
    url: "/models/cytochrome-c7-ppca/cytochrome-c7-ppca-surface.glb",
    units: "angstrom",
    subject: "protein",
    color: "#a33d3a",
    notes: [
      "The protein PpcA, not the whole cell.",
      "Shows a three-heme electron-transfer protein, as a molecular surface.",
      "The red is the colour of this heme protein. Geobacter colonies look pinkish-red for the same reason: the cells are full of these cytochromes.",
    ],
    source: {
      links: [
        ["NIH 3D", "https://3d.nih.gov/entries/20160"],
        ["CC BY", "https://creativecommons.org/licenses/by/4.0/"],
      ],
      more: "Cytochrome c7 (PpcA) surface, NIH 3D entry 20160, from PDB 1OS6. Structure by Pokkuluri, Londer, Duke, Long, and Schiffer. Shown here in a viewer, with colour and lighting changed. Licence: CC BY 4.0.",
    },
  },
  {
    title: "E. coli",
    organism: "Escherichia coli",
    url: "/models/e-coli-simple/e-coli-simple.glb",
    units: "typical",
    subject: "cell",
    typicalLongestUm: 2,
    color: "#e4e0d6",
    roughness: 0.62,
    notes: [
      "A simple teaching model of the cell, not a measured structure.",
      "The mesh is scaled to a typical length of 2 μm. Real cells are often about 1–2 μm long.",
      "Living E. coli cells are nearly colourless. Colonies on ordinary agar look grayish-white to cream.",
    ],
    source: {
      links: [["NIH 3D", "https://3d.nih.gov/entries/17609"]],
      more: "E Coli Simple Model, NIH 3D entry 17609, created by akhasawneh. Licence: Public Domain.",
    },
  },
  {
    title: "Flagellar motor",
    organism: "Salmonella enterica",
    url: "/models/flagellar-motor-hook/flagellar-motor-hook-surface.glb",
    units: "angstrom",
    subject: "motor",
    color: "#d5cfc3",
    roughness: 0.5,
    notes: [
      "The motor and hook, not the whole cell.",
      "From Salmonella. The same kind of rotary motor turns the swimming tail of many bacteria.",
      "These proteins have no strong colour of their own. The pale surface is closer to that than a scientific display colour.",
    ],
    source: {
      links: [
        ["NIH 3D", "https://3d.nih.gov/entries/16386"],
        ["CC BY", "https://creativecommons.org/licenses/by/4.0/"],
      ],
      more: "Flagellar motor-hook surface, NIH 3D entry 16386, from PDB 7CGO. Structure by Tan, Chang, Wang, Xu, Zhou, Zhang, and Zhu. Shown here in a viewer, with colour and lighting changed. Licence: CC BY 4.0.",
    },
  },
  {
    title: "Flagellar filament",
    organism: "Salmonella enterica",
    url: "/models/flagellar-filament/flagellar-filament-surface.glb",
    units: "angstrom",
    subject: "filament",
    color: "#d5cfc3",
    roughness: 0.5,
    notes: [
      "A segment of the filament and its cap, not the whole cell.",
      "From Salmonella. This is the outer part of the swimming tail.",
      "These proteins have no strong colour of their own. The pale surface is closer to that than a scientific display colour.",
    ],
    source: {
      links: [
        ["NIH 3D", "https://3d.nih.gov/entries/23219"],
        ["CC BY", "https://creativecommons.org/licenses/by/4.0/"],
      ],
      more: "Flagellar cap-filament surface, NIH 3D entry 23219, from PDB 9GNZ. Structure by Qin, Einenkel, Erhardt, and Bergeron. Shown here in a viewer, with colour and lighting changed. Licence: CC BY 4.0.",
    },
  },
  {
    title: "Gram-negative bacilli",
    organism: "Rod with polar flagella",
    url: "/models/gram-negative-bacilli-rcsi/gram-negative-bacilli-flagella-um.glb",
    units: "micrometre",
    subject: "cell",
    typicalLongestUm: 2,
    keepMaterials: true,
    notes: [
      "A teaching model of a rod with a flagellum at each end. The file is named Listeria, but the Sketchfab title is a gram-negative rod.",
      "The cell body is scaled to a typical length of 2 μm. The flagella are longer than the body, as they can be on a real cell.",
      "The file colour is purple. A living rod is nearly colourless.",
    ],
    source: {
      links: [
        ["Sketchfab", "https://sketchfab.com/3d-models/gram-negative-bacilli-flagella-570435829254498995b63db723709877"],
        ["CC BY", "https://creativecommons.org/licenses/by/4.0/"],
      ],
      more: "\"Gram-negative bacilli flagella\" (https://skfb.ly/6urtC) by RCSI is licensed under Creative Commons Attribution. Shown here in a viewer, with lighting changed and the cell body scaled. Licence: CC BY 4.0.",
    },
  },
  {
    title: "Bacillus thuringiensis",
    organism: "Bacillus thuringiensis",
    url: "/models/bacillus-thuringiensis/bacillus-thuringiensis-um.glb",
    units: "micrometre",
    subject: "cell",
    typicalLongestUm: 4,
    keepMaterials: true,
    notes: [
      "A rod with flagella. This file does not show an endospore or the crystal protein.",
      "The cell body is scaled to a typical length of 4 μm. Real cells are often about 3–5 μm long.",
      "The green body and yellow flagella are the file colours. A living cell is closer to colourless.",
    ],
    source: {
      links: [
        ["Sketchfab", "https://sketchfab.com/3d-models/microughs-bacillus-thuringiensis-jljmsc-3f2ee3aac8664735abd8e1dd0d768a3d"],
        ["CC BY", "https://creativecommons.org/licenses/by/4.0/"],
      ],
      more: "\"microughs_Bacillus thuringiensis_JL/JM/SC\" (https://skfb.ly/o76qq) by Sewing0228 is licensed under Creative Commons Attribution. Shown here in a viewer, with lighting changed and the cell body scaled. Licence: CC BY 4.0.",
    },
  },
  {
    title: "Gallionella stalk",
    organism: "Gallionella ferruginea",
    url: "/models/gallionella-stalk/gallionella-stalk.glb",
    units: "micrometre",
    subject: "stalk",
    keepMaterials: true,
    notes: [
      "A generated twisted ribbon, not a scanned stalk. The small cell at one end is kidney-shaped.",
      "The stalk is 0.4 μm wide. This file is a 40 μm segment. Real stalks can reach about 400 μm.",
      "The rust colour is the iron oxide of the stalk, not the colour of the cell.",
    ],
    source: {
      links: [],
      more: "Generated in Blender for this viewer. Shape and size follow published Gallionella stalk measurements: about 0.3–0.5 μm wide, up to about 400 μm long.",
    },
  },
  {
    title: "Leptothrix sheath",
    organism: "Leptothrix ochracea",
    url: "/models/leptothrix-sheath/leptothrix-sheath.glb",
    units: "micrometre",
    subject: "sheath",
    keepMaterials: true,
    notes: [
      "A generated hollow tube, not a scanned sheath. The open end shows that the tube is empty.",
      "Outer diameter 1.35 μm, inner diameter 1.08 μm. This file is a 40 μm segment. Real sheaths can reach about 2 mm.",
      "The rust colour is the iron oxide on the sheath.",
    ],
    source: {
      links: [],
      more: "Generated in Blender for this viewer. Shape and size follow published Leptothrix sheath measurements: about 1.35 μm outer diameter, length from about 10 μm to 2 mm.",
    },
  },
  {
    title: "Curved rod",
    organism: "Geobacter and Shewanella",
    url: "/models/curved-rod/curved-rod.glb",
    units: "micrometre",
    subject: "cell",
    typicalLongestUm: 2.5,
    keepMaterials: true,
    notes: [
      "A generated curved rod for Geobacter and Shewanella. It is not a scanned cell.",
      "The rod is about 2.5 μm long and 0.5 μm wide. Real cells are often about 2–3 μm long.",
      "The pale rose tint stands in for cells rich in cytochromes. Colonies of these bacteria look pinkish-red.",
    ],
    source: {
      links: [],
      more: "Generated in Blender for this viewer. A slightly curved rod at a typical length of 2.5 μm.",
    },
  },
  {
    title: "Sporulating rod",
    organism: "Bacillus, sporulating",
    url: "/models/sporulating-rod/sporulating-rod.glb",
    units: "micrometre",
    subject: "cell",
    typicalLongestUm: 4.5,
    keepMaterials: true,
    notes: [
      "A generated sporulating rod. The Sewing Bacillus model is a growing cell with flagella, and it has no endospore.",
      "The rod is 4.5 μm long and 0.9 μm wide. The endospore is about 1.4 μm long. One side is opened so the spore can be seen.",
      "The pale colour is close to a living Bacillus cell. The spore is shown lighter.",
    ],
    source: {
      links: [],
      more: "Generated in Blender for this viewer. A sporulating rod with one endospore, at a typical Bacillus size.",
    },
  },
  {
    title: "Bacterial cell",
    organism: "Illustration, not one species",
    url: "/models/bacterial-cell-wen/bacterial-cell-model-um.glb",
    units: "micrometre",
    subject: "cell",
    typicalLongestUm: 2,
    keepMaterials: true,
    notes: [
      "A cutaway illustration of a rod-shaped cell, with pili and an opened wall. It is not a measured cell of one species.",
      "The cell body is scaled to a typical length of 2 μm. The pili and the opened end are part of the drawing, not a measured length.",
      "The colours are the illustrator's colours, kept so the cutaway stays readable. A living rod is nearly colourless.",
    ],
    source: {
      links: [
        ["Sketchfab", "https://sketchfab.com/3d-models/bacterial-cell-model-d8d0207a54b443f68c24deb7673d5f55"],
        ["CC BY", "https://creativecommons.org/licenses/by/4.0/"],
      ],
      more: "\"Bacterial Cell Model\" (https://skfb.ly/oYA6r) by Wen is licensed under Creative Commons Attribution. Shown here in a viewer, with lighting changed and the cell body scaled. Licence: CC BY 4.0.",
    },
  },
  {
    title: "Cyanobacteria filament",
    organism: "Filament, not one species",
    url: "/models/cyanobacteria-filament/cyanobacteria-filament.glb",
    units: "micrometre",
    subject: "filament",
    keepMaterials: true,
    notes: [
      "A generated chain of cells, not a scan of one species. Filament widths vary a lot.",
      "This filament is 6 μm wide and about 29 μm long. Some Oscillatoria filaments are in that width range.",
      "The blue-green colour is the usual colour of cyanobacteria.",
    ],
    source: {
      links: [],
      more: "Generated in Blender for this viewer. A short filament at a typical width, not a measured specimen.",
    },
  },
];

let modelIndex = 0;
let currentModel = MODELS[0];

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#12100e");

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 400);
camera.position.set(28, 16, 42);
camera.lookAt(0, 0, 0);

// Lights stay in the scene. Dragging turns the protein, not the camera or the lights.
scene.add(new THREE.HemisphereLight("#f4efe4", "#3a2a22", 1.15));

const key = new THREE.DirectionalLight("#fff6e8", 2.1);
key.position.set(24, 32, 18);
scene.add(key);

const fill = new THREE.DirectionalLight("#9eb4c8", 0.7);
fill.position.set(-22, 8, -16);
scene.add(fill);

const rim = new THREE.DirectionalLight("#f0d2a0", 0.85);
rim.position.set(-8, 18, 28);
scene.add(rim);

const material = new THREE.MeshStandardMaterial({
  color: "#a33d3a",
  roughness: 0.42,
  metalness: 0.04,
});

const protein = new THREE.Group();
scene.add(protein);

const hairRing = new THREE.Mesh(
  new THREE.TorusGeometry(HAIR_DIAMETER_A / 2, 1400, 32, 256),
  new THREE.MeshBasicMaterial({ color: "#e4c48a" }),
);
hairRing.visible = false;
scene.add(hairRing);

const hairGuides = new THREE.Group();
hairGuides.visible = false;
scene.add(hairGuides);

function dotTexture() {
  const dot = document.createElement("canvas");
  dot.width = 32;
  dot.height = 32;
  const context = dot.getContext("2d");
  context.fillStyle = "#ffffff";
  context.beginPath();
  context.arc(16, 16, 12, 0, Math.PI * 2);
  context.fill();
  return new THREE.CanvasTexture(dot);
}

const guideMaterial = new THREE.PointsMaterial({
  color: "#8f8a82",
  size: 3.2,
  map: dotTexture(),
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
  sizeAttenuation: false,
});

for (const radiusUm of [20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002]) {
  const radius = radiusUm * ANGSTROM_PER_UM;
  const positions = [];
  const count = 72;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    positions.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const ring = new THREE.Points(geometry, guideMaterial);
  ring.renderOrder = -1;
  hairGuides.add(ring);
}

let modelRadius = 16;
let modelLongestA = 31.4;
let modelSize = new THREE.Vector3(32, 32, 32);
let viewMode = "full";
let minDistance = 8;
let maxDistance = 120;
let hairFrameDistance = 1;
let hairCloseDistance = 1;
let dragging = false;
let lastX = 0;
let lastY = 0;
let autoZoom = null;

function resize() {
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  updateScaleBar();
  updateMarker();
  updateHairLabel();
}

function frameDistance(radius, margin) {
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const fitHeight = radius / Math.sin(fov / 2);
  const fitWidth = fitHeight / camera.aspect;
  return Math.max(fitHeight, fitWidth) * margin;
}

function boxCorners(size) {
  const half = size.clone().multiplyScalar(0.5);
  const corners = [];
  for (const x of [-half.x, half.x]) {
    for (const y of [-half.y, half.y]) {
      for (const z of [-half.z, half.z]) corners.push(new THREE.Vector3(x, y, z));
    }
  }
  return corners;
}

function boxFits(distance, direction, pad) {
  camera.position.copy(direction).multiplyScalar(distance);
  camera.lookAt(0, 0, 0);
  camera.near = Math.max(0.05, distance / 500);
  camera.far = Math.max(400, distance * 20);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const limit = 1 - pad;
  return boxCorners(modelSize).every((corner) => {
    const point = corner.clone().project(camera);
    return Math.abs(point.x) <= limit && Math.abs(point.y) <= limit && point.z < 1;
  });
}

function distanceToFitBox(direction, start, pad) {
  if (boxFits(start, direction, pad)) return start;
  let high = start;
  while (!boxFits(high, direction, pad) && high < 1_000_000) high *= 1.15;
  let low = start;
  for (let i = 0; i < 18; i += 1) {
    const mid = (low + high) / 2;
    if (boxFits(mid, direction, pad)) high = mid;
    else low = mid;
  }
  return high;
}

function syncClip() {
  const distance = camera.position.length();
  camera.near = Math.max(0.05, distance / 500);
  camera.far = Math.max(400, distance * 20);
  camera.updateProjectionMatrix();
}

function stopAutoZoom() {
  autoZoom = null;
}

function closeHairDistance() {
  const position = camera.position.clone();
  const quaternion = camera.quaternion.clone();
  const near = camera.near;
  const far = camera.far;
  const direction = position.clone().normalize();
  const start = frameDistance(Math.max(modelRadius, 1), 0.9);
  const distance = Math.max(minDistance, distanceToFitBox(direction, start, 0.14));
  camera.position.copy(position);
  camera.quaternion.copy(quaternion);
  camera.near = near;
  camera.far = far;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return distance;
}

function startAutoZoom() {
  stopAutoZoom();
  if (!window.matchMedia("(min-width: 721px)").matches) return;
  const from = camera.position.length();
  const to = hairCloseDistance;
  if (!(to < from * 0.98)) return;
  const duration = THREE.MathUtils.clamp(Math.log(from / to) * 380, 2200, 5600);
  autoZoom = { start: performance.now() + 1000, from, to, duration };
}

function stepAutoZoom(now) {
  if (!autoZoom || now < autoZoom.start) return;
  const t = Math.min(1, (now - autoZoom.start) / autoZoom.duration);
  const eased = t * t;
  const distance = Math.exp(
    Math.log(autoZoom.from) + (Math.log(autoZoom.to) - Math.log(autoZoom.from)) * eased,
  );
  camera.position.setLength(distance);
  camera.lookAt(0, 0, 0);
  syncClip();
  updateScaleBar();
  if (t >= 1) stopAutoZoom();
}

function setView(mode) {
  stopAutoZoom();
  viewMode = mode;
  const hair = mode === "hair";
  hairRing.visible = hair;
  hairGuides.visible = hair;
  hairPanel.hidden = !hair;
  hairLinkLabel.textContent = hair ? "Back" : "Compare width";
  hairLink.setAttribute("aria-label", hair ? "Back to the object" : "Compare width with a hair");
  hairLink.title = hair ? "Back to the object" : "Compare this size with the width of a hair";
  if (!hair) hairLabel.hidden = true;

  if (hair) {
    minDistance = 8;
    maxDistance = 4_000_000;
  } else {
    minDistance = Math.max(2, modelRadius * 0.35);
    maxDistance = Math.max(120, frameDistance(modelRadius, 1.28) * 2.4);
  }

  const radius = hair ? HAIR_DIAMETER_A / 2 : modelRadius;
  const margin = hair ? 1.72 : 0.72;
  const direction = hair
    ? new THREE.Vector3(0.12, 0.06, 1).normalize()
    : new THREE.Vector3(0.62, 0.34, 0.9).normalize();
  let distance = frameDistance(radius, margin);
  if (!hair && currentModel.units !== "angstrom") {
    syncClip();
    distance = distanceToFitBox(direction, distance, 0.1);
  }
  camera.position.copy(direction.multiplyScalar(distance));
  camera.lookAt(0, 0, 0);
  if (hair) {
    hairFrameDistance = camera.position.length();
    hairCloseDistance = closeHairDistance();
  }
  syncClip();
  updateScaleBar();
  updateMarker();
  updateHairLabel();
  updateGuideFade();
  if (hair) startAutoZoom();
}

function updateGuideFade() {
  if (viewMode !== "hair") {
    guideMaterial.opacity = 0.9;
    hairGuides.visible = false;
    return;
  }
  const logSpan = Math.log(hairFrameDistance) - Math.log(hairCloseDistance);
  const t = logSpan > 0
    ? (Math.log(camera.position.length()) - Math.log(hairCloseDistance)) / logSpan
    : 1;
  const u = THREE.MathUtils.clamp(t / 0.14, 0, 1);
  guideMaterial.opacity = 0.9 * u * u * (3 - 2 * u);
  hairGuides.visible = guideMaterial.opacity > 0.02;
}

function worldPerPixel() {
  const distance = camera.position.length();
  const height = canvas.clientHeight || window.innerHeight;
  return (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * distance) / height;
}

function scaleChoice() {
  const width = canvas.clientWidth || window.innerWidth;
  const perPixel = worldPerPixel();
  const options = viewMode === "hair"
    ? [
        { angstrom: 10 * ANGSTROM_PER_UM, label: "10 μm" },
        { angstrom: 5 * ANGSTROM_PER_UM, label: "5 μm" },
        { angstrom: 2 * ANGSTROM_PER_UM, label: "2 μm" },
        { angstrom: ANGSTROM_PER_UM, label: "1 μm" },
        { angstrom: 0.5 * ANGSTROM_PER_UM, label: "0.5 μm" },
        { angstrom: 0.2 * ANGSTROM_PER_UM, label: "0.2 μm" },
        { angstrom: 0.1 * ANGSTROM_PER_UM, label: "0.1 μm" },
        { angstrom: 50 * ANGSTROM_PER_NM, label: "50 nm" },
        { angstrom: 20 * ANGSTROM_PER_NM, label: "20 nm" },
        { angstrom: 10 * ANGSTROM_PER_NM, label: "10 nm" },
        { angstrom: 5 * ANGSTROM_PER_NM, label: "5 nm" },
        { angstrom: 2 * ANGSTROM_PER_NM, label: "2 nm" },
        { angstrom: ANGSTROM_PER_NM, label: "1 nm" },
        { angstrom: 5, label: "5 Å" },
        { angstrom: 2, label: "2 Å" },
        { angstrom: 1, label: "1 Å" },
      ]
    : currentModel.units === "angstrom"
      ? [
          { angstrom: ANGSTROM_PER_NM, label: "1 nm" },
          { angstrom: 5 * ANGSTROM_PER_NM, label: "5 nm" },
          { angstrom: 10 * ANGSTROM_PER_NM, label: "10 nm" },
          { angstrom: 50 * ANGSTROM_PER_NM, label: "50 nm" },
        ]
      : [
          { angstrom: 20 * ANGSTROM_PER_UM, label: "20 μm" },
          { angstrom: 10 * ANGSTROM_PER_UM, label: "10 μm" },
          { angstrom: 5 * ANGSTROM_PER_UM, label: "5 μm" },
          { angstrom: 2 * ANGSTROM_PER_UM, label: "2 μm" },
          { angstrom: ANGSTROM_PER_UM, label: "1 μm" },
          { angstrom: 0.5 * ANGSTROM_PER_UM, label: "0.5 μm" },
        ];
  const fitting = options.find((option) => {
    const pixels = option.angstrom / perPixel;
    return pixels >= 18 && pixels <= width * 0.45;
  });
  if (fitting) return fitting;
  return options.reduce((best, option) => {
    const pixels = option.angstrom / perPixel;
    const bestPixels = best.angstrom / perPixel;
    const distance = pixels < 18 ? 18 - pixels : pixels - width * 0.45;
    const bestDistance = bestPixels < 18 ? 18 - bestPixels : bestPixels - width * 0.45;
    return distance < bestDistance ? option : best;
  });
}

function updateScaleBar() {
  if (!modelRadius) return;
  hairLink.hidden = false;
  const width = canvas.clientWidth || window.innerWidth;
  const choice = scaleChoice();
  const pixels = choice.angstrom / worldPerPixel();
  scaleEl.hidden = false;
  scaleBar.hidden = false;
  scaleLabel.hidden = false;
  scaleLabel.textContent = choice.label;
  const barPixels = Number.isFinite(pixels) ? THREE.MathUtils.clamp(pixels, 18, width * 0.45) : 18;
  scaleBar.style.width = `${barPixels}px`;
}

function updateMarker() {
  if (viewMode !== "hair") {
    markerEl.hidden = true;
    return;
  }
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;
  const rect = canvas.getBoundingClientRect();
  camera.updateMatrixWorld();
  const projected = new THREE.Vector3(0, 0, 0).project(camera);
  const x = rect.left + (projected.x * 0.5 + 0.5) * width;
  const y = rect.top + (-projected.y * 0.5 + 0.5) * height;
  if (!(projected.z > -1 && projected.z < 1) || !Number.isFinite(x) || !Number.isFinite(y)) {
    markerEl.hidden = true;
    return;
  }
  markerEl.hidden = false;
  const radiusPx = modelRadius / worldPerPixel();
  const modelVisible = radiusPx * 2 >= 5;
  markerEl.classList.toggle("model-visible", modelVisible);
  const zoomScale = hairFrameDistance / camera.position.length();
  const labelScale = THREE.MathUtils.clamp(zoomScale, 0.9, 1.7);
  markerEl.style.setProperty("--marker-scale", String(labelScale));
  const gap = 8 * labelScale;
  const labelWidth = markerLabel.offsetWidth || 72;
  const markRight = modelVisible ? x + radiusPx : x + 4;
  let labelX = markRight + gap;
  const maxX = rect.right - 8 - labelWidth;
  if (labelX > maxX) labelX = Math.max(rect.left + 8, maxX);
  const labelY = THREE.MathUtils.clamp(y, rect.top + 16, rect.bottom - 16);
  markerEl.style.transform = `translate(${labelX}px, ${labelY}px) translateY(-50%)`;
}

function updateHairLabel() {
  if (viewMode !== "hair") {
    hairLabel.hidden = true;
    return;
  }
  const width = canvas.clientWidth || window.innerWidth;
  const height = canvas.clientHeight || window.innerHeight;
  const rect = canvas.getBoundingClientRect();
  camera.updateMatrixWorld();
  const edge = new THREE.Vector3(HAIR_DIAMETER_A / 2, 0, 0).applyQuaternion(camera.quaternion);
  const projected = edge.project(camera);
  const x = rect.left + (projected.x * 0.5 + 0.5) * width;
  const y = rect.top + (-projected.y * 0.5 + 0.5) * height;
  const onScreen = projected.z < 1 && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  if (!onScreen) {
    hairLabel.hidden = true;
    return;
  }
  const zoomScale = hairFrameDistance / camera.position.length();
  const labelScale = THREE.MathUtils.clamp(zoomScale, 0.9, 1.7);
  hairLabel.hidden = false;
  hairLabel.style.setProperty("--marker-scale", String(labelScale));
  hairLabel.style.transform = `translate(${x + 10 * labelScale}px, ${y}px) translateY(-50%)`;
}

function formatSize(size) {
  if (currentModel.units !== "angstrom") {
    const um = (value) => (value / ANGSTROM_PER_UM).toFixed(1);
    const mesh = `${um(size.x)} × ${um(size.y)} × ${um(size.z)} μm on this mesh`;
    if (currentModel.typicalLongestUm && currentModel.subject === "cell") {
      return `Cell body shown at a typical length of ${currentModel.typicalLongestUm} μm (${mesh}).`;
    }
    const longest = Math.max(size.x, size.y, size.z) / ANGSTROM_PER_UM;
    return `About ${longest.toFixed(1)} μm on the long side (${mesh}).`;
  }
  const longest = Math.max(size.x, size.y, size.z);
  const nm = longest / ANGSTROM_PER_NM;
  return `About ${nm.toFixed(1)} nm on the long side (${size.x.toFixed(1)} × ${size.y.toFixed(1)} × ${size.z.toFixed(1)} Å).`;
}

function formatHair(longestA) {
  const times = Math.round(HAIR_DIAMETER_A / longestA);
  return `A head hair is about ${HAIR_DIAMETER_UM} μm wide, roughly ${times.toLocaleString("en")} times this ${currentModel.subject}.`;
}

function prepare(root) {
  root.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(root);
  let size = box.getSize(new THREE.Vector3());
  if (currentModel.units === "micrometre") {
    root.scale.multiplyScalar(ANGSTROM_PER_UM);
    root.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(root);
    size = box.getSize(new THREE.Vector3());
  } else if (currentModel.typicalLongestUm) {
    const longest = Math.max(size.x, size.y, size.z);
    root.scale.multiplyScalar((currentModel.typicalLongestUm * ANGSTROM_PER_UM) / longest);
    root.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(root);
    size = box.getSize(new THREE.Vector3());
  }
  const center = box.getCenter(new THREE.Vector3());
  root.position.sub(center);
  material.color.set(currentModel.color);
  material.roughness = currentModel.roughness ?? 0.42;
  root.traverse((child) => {
    if (child.isMesh) {
      if (!currentModel.keepMaterials) child.material = material;
      child.castShadow = false;
      child.receiveShadow = false;
    }
  });
  modelSize = size.clone();
  modelRadius = size.length() / 2;
  modelLongestA = currentModel.typicalLongestUm
    ? currentModel.typicalLongestUm * ANGSTROM_PER_UM
    : Math.max(size.x, size.y, size.z);
  sizeEl.textContent = formatSize(size);
  hairEl.textContent = formatHair(modelLongestA);
  return size;
}

function turnProtein(dx, dy) {
  const speed = 0.008;
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const yaw = new THREE.Quaternion().setFromAxisAngle(up, dx * speed);
  const pitch = new THREE.Quaternion().setFromAxisAngle(right, dy * speed);
  protein.quaternion.premultiply(pitch).premultiply(yaw);
}

function zoomBy(factor) {
  stopAutoZoom();
  const distance = THREE.MathUtils.clamp(
    camera.position.length() * factor,
    minDistance,
    maxDistance,
  );
  camera.position.setLength(distance);
  camera.lookAt(0, 0, 0);
  syncClip();
  updateScaleBar();
  updateMarker();
}

canvas.addEventListener("pointerdown", (event) => {
  stopAutoZoom();
  dragging = true;
  lastX = event.clientX;
  lastY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (!dragging) return;
  turnProtein(event.clientX - lastX, event.clientY - lastY);
  lastX = event.clientX;
  lastY = event.clientY;
});

canvas.addEventListener("pointerup", () => {
  dragging = false;
});

canvas.addEventListener("pointercancel", () => {
  dragging = false;
});

canvas.addEventListener(
  "wheel",
  (event) => {
    event.preventDefault();
    zoomBy(event.deltaY > 0 ? 1.08 : 0.92);
  },
  { passive: false },
);

zoomIn.addEventListener("click", () => zoomBy(0.82));
zoomOut.addEventListener("click", () => zoomBy(1.22));
hairLink.addEventListener("click", () => setView(viewMode === "hair" ? "full" : "hair"));

function showModel(index) {
  modelIndex = (index + MODELS.length) % MODELS.length;
  currentModel = MODELS[modelIndex];
  titleEl.textContent = currentModel.title;
  organismEl.innerHTML = `<em>${currentModel.organism}</em>`;
  kickerEl.textContent = "Organism viewer";
  modelCount.textContent = `${modelIndex + 1} / ${MODELS.length}`;
  markerLabel.textContent = currentModel.subject;
  hairUnitEl.textContent = currentModel.units === "angstrom"
    ? "1 unit = 1 Å = 0.1 nm."
    : currentModel.units === "micrometre"
      ? "1 unit in the file = 1 μm."
      : `Shown at a typical length of ${currentModel.typicalLongestUm} μm.`;
  document.title = `${currentModel.title} · Organisms`;
  moreCopy.innerHTML = currentModel.notes.map((note) => `<p>${note}</p>`).join("");
  const sourceLinks = currentModel.source.links
    .map(([label, href]) => `<a href="${href}">${label}</a>`)
    .join(" · ");
  sourceEl.innerHTML = `${sourceLinks || "Made for this viewer"}<span class="source-more">${currentModel.source.more}</span>`;
  sizeEl.textContent = "Measuring…";
  hairLink.hidden = false;

  while (protein.children.length) protein.remove(protein.children[0]);
  protein.quaternion.identity();

  loader.load(
    currentModel.url,
    (gltf) => {
      prepare(gltf.scene);
      protein.add(gltf.scene);
      setView("full");
    },
    undefined,
    (error) => {
      sizeEl.textContent = "The model failed to load.";
      console.error(error);
    },
  );
}

const loader = new GLTFLoader();
prevModel.addEventListener("click", () => showModel(modelIndex - 1));
nextModel.addEventListener("click", () => showModel(modelIndex + 1));
showModel(0);

window.addEventListener("resize", resize);

resize();

function tick(now) {
  stepAutoZoom(now);
  if (hairRing.visible) {
    hairRing.quaternion.copy(camera.quaternion);
    hairGuides.quaternion.copy(camera.quaternion);
  }
  updateMarker();
  updateHairLabel();
  updateGuideFade();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

tick();
