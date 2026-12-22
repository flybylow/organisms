import * as THREE from "three";

// The microscope stage: renderer, camera looking down on a round dish, and the clock.
// Scenes add their own meshes to `stage.world`. World units are micrometres,
// the dish lies in the XY plane at z = 0 and the camera looks down the −Z axis.
//
// The camera is a perspective camera so we can later fly in to single cells.
// For now it is fixed and frames the whole dish.

const FOV = 20;
export const STEP = 1 / 60; // fixed simulation step, in seconds of sim time
const MAX_STEPS_PER_FRAME = 24;

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10000);
    this.camera.up.set(0, 1, 0);
    this.world = new THREE.Group();
    this.scene.add(this.world);
    this.radius = 100;
    this.margin = 1.08;
    this.zoom = 1;
    this.minZoom = 1;
    this.maxZoom = 8;

    this.running = true;
    this.timeScale = 1;
    this.simTime = 0;
    this.accumulator = 0;
    this.lastNow = null;
    this.onStep = null; // (dt) => void, called once per fixed step
    this.onFrame = null; // () => void, called once per rendered frame

    this.raycaster = new THREE.Raycaster();
    this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

    window.addEventListener("resize", () => this.resize());
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => this.resize()).observe(canvas);
    }
    this.resize();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  setBackground(colour) {
    this.scene.background = new THREE.Color(colour);
  }

  setDish(radius) {
    this.radius = radius;
    this.frame();
  }

  // Put the camera so the whole dish fits the canvas (or a closer crop when zoomed).
  // Distance uses max(fitH, fitW) so a landscape canvas letterboxes the circle;
  // install mode sizes the canvas to a square, so the circle fills that square.
  frame() {
    const aspect = this.camera.aspect || 1;
    const half = (FOV * Math.PI) / 360;
    const r = this.radius * this.margin;
    const fitH = r / Math.tan(half);
    const fitW = r / (Math.tan(half) * aspect);
    const dist = Math.max(fitH, fitW) / this.zoom;
    this.camera.position.set(0, 0, dist);
    this.camera.lookAt(0, 0, 0);
    this.camera.near = dist * 0.1;
    this.camera.far = dist * 4;
    this.camera.updateProjectionMatrix();
  }

  setZoom(z) {
    const next = Math.min(this.maxZoom, Math.max(this.minZoom, z));
    if (next === this.zoom) return this.zoom;
    this.zoom = next;
    this.frame();
    return this.zoom;
  }

  zoomBy(factor) {
    return this.setZoom(this.zoom * factor);
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.frame();
  }

  // Screen pixels per micrometre on the dish floor.
  pixelsPerUm() {
    const h = this.canvas.clientHeight || window.innerHeight;
    const dist = this.camera.position.z;
    const visible = 2 * dist * Math.tan((FOV * Math.PI) / 360);
    return h / visible;
  }

  // Dish point (µm) under a pointer event, or null.
  pick(event) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.floorPlane, hit)) return null;
    return { x: hit.x, y: hit.y };
  }

  resetClock() {
    this.simTime = 0;
    this.accumulator = 0;
  }

  // Advance one fixed step by hand (used by the Step button while paused).
  stepOnce() {
    if (this.onStep) this.onStep(STEP);
    this.simTime += STEP;
  }

  loop(now) {
    if (this.lastNow === null) this.lastNow = now;
    const real = Math.min((now - this.lastNow) / 1000, 0.1);
    this.lastNow = now;
    if (this.running && this.onStep) {
      this.accumulator += real * this.timeScale;
      let steps = 0;
      while (this.accumulator >= STEP && steps < MAX_STEPS_PER_FRAME) {
        this.onStep(STEP);
        this.simTime += STEP;
        this.accumulator -= STEP;
        steps++;
      }
      if (steps === MAX_STEPS_PER_FRAME) this.accumulator = 0; // fell behind: drop time, don't spiral
    }
    if (this.onFrame) this.onFrame();
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this.loop);
  }
}
