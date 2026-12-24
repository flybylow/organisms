// Minimal microscope colony for the zoom installation.
// Zero is the colony dish. Zooming in hands off to the whole cell.

import * as THREE from "three";
import { Stage } from "./scope/stage.js";
import { createRng } from "./scope/rng.js";
import { LOOKS } from "./scope/looks.js";
import { defaultsOf } from "./scope/panel.js";
import colony from "./scope/scenes/colony/index.js";

export const COLONY_UM = 200;
export const HANDOFF_UM = 12;
const HANDOFF_ZOOM = COLONY_UM / HANDOFF_UM;

let stage = null;
let scene = null;
let canvas = null;
let rim = null;
let active = false;
let autoTimer = 0;
let onEnterCell = null;
let onLeave = null;
let downAt = null;

export function colonyOn() {
  return active;
}

export function colonyZoom() {
  return stage?.zoom ?? 1;
}

export function colonyFieldUm() {
  return COLONY_UM / colonyZoom();
}

export function colonyPixelsPerUm() {
  return stage?.pixelsPerUm() ?? 0;
}

export function colonyHandoffZoom() {
  return HANDOFF_ZOOM;
}

function setActive(next) {
  active = next;
  document.documentElement.classList.toggle("colony", next);
  if (canvas) canvas.hidden = !next;
  if (stage) stage.running = next;
  if (rim) rim.visible = next;
}

export function startInstallColony(colonyCanvas, handlers = {}) {
  canvas = colonyCanvas;
  onEnterCell = handlers.onEnterCell;
  onLeave = handlers.onLeave;
  if (!stage) {
    const look = LOOKS.wild;
    const params = defaultsOf(colony.params);
    params.look = "wild";
    params.showStates = true;
    stage = new Stage(canvas);
    stage.margin = 1.08;
    stage.maxZoom = HANDOFF_ZOOM;
    stage.setDish(COLONY_UM / 2);
    stage.setBackground(look.background);
    scene = colony.create({
      stage,
      params,
      rng: createRng(params.seed ?? 1),
      look,
      story: true,
    });
    rim = new THREE.Mesh(
      new THREE.TorusGeometry(COLONY_UM / 2, 1.15, 18, 256),
      new THREE.MeshBasicMaterial({
        color: "#f4f1ea",
        transparent: true,
        opacity: 0.42,
      }),
    );
    stage.world.add(rim);
    stage.onStep = (dt) => scene.step(dt);
    stage.onFrame = () => scene.draw();
    canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        onLeave?.();
        const zoomingIn = event.deltaY < 0;
        if (zoomingIn && stage.zoom >= HANDOFF_ZOOM * 0.999) {
          enterCell();
          return;
        }
        stage.zoomBy(zoomingIn ? 1.18 : 1 / 1.16);
      },
      { passive: false, capture: true },
    );
    canvas.addEventListener("pointerdown", (event) => {
      onLeave?.();
      downAt = { x: event.clientX, y: event.clientY };
    });
    canvas.addEventListener("pointerup", (event) => {
      if (!active || !downAt) return;
      const moved = Math.hypot(event.clientX - downAt.x, event.clientY - downAt.y);
      downAt = null;
      if (moved > 5) return;
      scene.pointer?.(stage.pick(event));
    });
  }
  showColony();
}

export function showColony(zoom = 1) {
  if (!stage) return;
  stage.setZoom(zoom);
  setActive(true);
}

export function hideColony() {
  stopColonyTour();
  setActive(false);
}

export function enterCell() {
  hideColony();
  onEnterCell?.();
}

export function zoomColony(factor) {
  if (!stage || !active) return false;
  const zoomingIn = factor < 1;
  if (zoomingIn && stage.zoom >= HANDOFF_ZOOM * 0.999) {
    enterCell();
    return true;
  }
  stage.zoomBy(zoomingIn ? 1.18 : 1 / 1.16);
  return true;
}

export function startColonyTour(delay = 2400) {
  stopColonyTour();
  if (!stage) return;
  autoTimer = window.setTimeout(() => {
    const step = () => {
      if (!active) return;
      if (stage.zoom >= HANDOFF_ZOOM * 0.999) {
        enterCell();
        return;
      }
      stage.zoomBy(1.12);
      autoTimer = window.setTimeout(step, 55);
    };
    step();
  }, delay);
}

export function stopColonyTour() {
  if (autoTimer) window.clearTimeout(autoTimer);
  autoTimer = 0;
}
