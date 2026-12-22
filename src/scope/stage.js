import * as THREE from "three";

// The microscope stage: renderer, camera looking down on a round dish, and the clock.
// Scenes add their own meshes to `stage.world`. World units are micrometres,
// the dish lies in the XY plane at z = 0 and the camera looks down the −Z axis.
//
// The camera is a perspective camera so we can later fly in to single cells.
// For now it is fixed and frames the whole dish.

const FOV = 20;
export const STEP = 1 / 60; // fixed simulation step, in seconds of sim time
const MAX_STEPS_PER_FRAME = 32;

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
    this.panX = 0;
    this.panY = 0;
    this.onView = null; // () => void, after zoom or pan
    this._drag = null;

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
    this.canvas.addEventListener("pointerdown", (e) => this.onPointerDown(e));
    this.canvas.addEventListener("pointermove", (e) => this.onPointerMove(e));
    this.canvas.addEventListener("pointerup", (e) => this.onPointerUp(e));
    this.canvas.addEventListener("pointercancel", (e) => this.onPointerUp(e));
    this.canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.zoomAt(e, e.deltaY > 0 ? 1 / 1.08 : 1.08);
      },
      { passive: false },
    );
    requestAnimationFrame(this.loop);
  }

  setBackground(colour) {
    this.scene.background = new THREE.Color(colour);
  }

  setDish(radius) {
    this.radius = radius;
    this.panX = 0;
    this.panY = 0;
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
    this.clampPan();
    this.camera.position.set(this.panX, this.panY, dist);
    this.camera.lookAt(this.panX, this.panY, 0);
    this.camera.near = dist * 0.1;
    this.camera.far = dist * 4;
    this.camera.updateProjectionMatrix();
  }

  clampPan() {
    const max = this.radius * Math.max(0, 1 - 1 / this.zoom) * 0.98;
    const d = Math.hypot(this.panX, this.panY);
    if (d <= max || d < 1e-6) return;
    this.panX *= max / d;
    this.panY *= max / d;
  }

  setZoom(z) {
    const next = Math.min(this.maxZoom, Math.max(this.minZoom, z));
    if (next === this.zoom) return this.zoom;
    this.zoom = next;
    this.frame();
    this.onView?.();
    return this.zoom;
  }

  zoomBy(factor) {
    return this.setZoom(this.zoom * factor);
  }

  // Zoom keeping the dish point under the cursor where it is.
  zoomAt(event, factor) {
    const before = this.pick(event);
    this.setZoom(this.zoom * factor);
    if (!before) return this.zoom;
    const after = this.pick(event);
    if (!after) return this.zoom;
    this.panX += before.x - after.x;
    this.panY += before.y - after.y;
    this.frame();
    this.onView?.();
    return this.zoom;
  }

  onPointerDown(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    this._drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    this.canvas.setPointerCapture(e.pointerId);
    this.canvas.classList.add("dragging");
  }

  onPointerMove(e) {
    if (!this._drag || e.pointerId !== this._drag.id) return;
    const dx = e.clientX - this._drag.x;
    const dy = e.clientY - this._drag.y;
    if (dx === 0 && dy === 0) return;
    if (Math.hypot(dx, dy) > 3) this._drag.moved = true;
    this._drag.x = e.clientX;
    this._drag.y = e.clientY;
    const ppu = this.pixelsPerUm() || 1;
    this.panX -= dx / ppu;
    this.panY += dy / ppu;
    this.frame();
    this.onView?.();
  }

  onPointerUp(e) {
    if (!this._drag || e.pointerId !== this._drag.id) return;
    this._drag = null;
    this.canvas.classList.remove("dragging");
    try {
      this.canvas.releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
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
