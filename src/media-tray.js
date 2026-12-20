import refsCatalog from "./media-references.json";

const trayRoot = document.querySelector("#media-tray");
const trayScroller = document.querySelector("#media-tray-scroll");
const overlayEl = document.querySelector("#media-overlay");
const overlayBackdrop = document.querySelector("#media-overlay-backdrop");
const overlayClose = document.querySelector("#media-overlay-close");
const overlayStage = document.querySelector("#media-overlay-stage");
const overlayTitle = document.querySelector("#media-overlay-title");
const overlayMeta = document.querySelector("#media-overlay-meta");
const overlayComparison = document.querySelector("#media-overlay-comparison");
const overlaySource = document.querySelector("#media-overlay-source");
const overlayOpenSource = document.querySelector("#media-overlay-open-source");

const itemsById = new Map(refsCatalog.items.map((item) => [item.id, item]));

let openRefId = null;
let lastTrigger = null;
let overlayOpen = false;

function itemMatches(item, chapterId, stepIndex) {
  if (!item.chapters.includes(chapterId)) return false;
  if (!Array.isArray(item.steps) || !item.steps.length) return false;
  return item.steps.includes(stepIndex);
}

function opensExternally(item) {
  return item.openExternal === true;
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function thumbFor(item) {
  if (item.thumb) return item.thumb;
  if (opensExternally(item)) return null;
  return item.src;
}

export function updateMediaTray(chapterId, stepIndex) {
  const matches = refsCatalog.items.filter((item) => itemMatches(item, chapterId, stepIndex));
  trayScroller.replaceChildren();
  if (!matches.length) {
    trayRoot.hidden = true;
    return;
  }
  trayRoot.hidden = false;
  for (const item of matches) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "media-tray-card";
    if (opensExternally(item)) btn.classList.add("media-tray-card--external");
    btn.dataset.refId = item.id;
    const thumb = thumbFor(item);
    if (thumb) {
      const img = document.createElement("img");
      img.className = "media-tray-thumb";
      img.src = thumb;
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      btn.append(img);
    } else {
      const icon = document.createElement("span");
      icon.className = "media-tray-thumb media-tray-thumb--cite";
      icon.textContent = "↗";
      icon.setAttribute("aria-hidden", "true");
      btn.append(icon);
    }
    const cap = document.createElement("span");
    cap.className = "media-tray-label";
    cap.textContent = item.label;
    btn.append(cap);
    if (opensExternally(item)) {
      btn.setAttribute("aria-label", `${item.label} — opens source in new tab`);
    }
    btn.addEventListener("click", () => openMediaRef(item.id, btn));
    trayScroller.append(btn);
  }
}

function clearStage() {
  overlayStage.replaceChildren();
}

function buildMediaNode(item) {
  if (item.kind === "image" && item.src) {
    const img = document.createElement("img");
    img.className = "media-overlay-img";
    img.src = item.src;
    img.alt = item.title;
    return img;
  }
  if (item.kind === "video" && item.src) {
    const video = document.createElement("video");
    video.className = "media-overlay-video";
    video.src = item.src;
    video.controls = true;
    video.playsInline = true;
    return video;
  }
  if (item.kind === "embed" && item.embedUrl) {
    const iframe = document.createElement("iframe");
    iframe.className = "media-overlay-embed";
    iframe.src = item.embedUrl;
    iframe.title = item.title;
    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    iframe.loading = "lazy";
    return iframe;
  }
  return null;
}

function formatMeta(item) {
  const bits = [item.microscopy];
  if (item.stainNote) bits.push(item.stainNote);
  if (item.motionNote) bits.push(item.motionNote);
  return bits.filter(Boolean).join(" ");
}

function formatSource(item) {
  const { label, url, license } = item.source;
  const lic = license ? ` · ${license}` : "";
  return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>${escapeHtml(lic)}`;
}

export function openMediaRef(id, trigger = null) {
  const item = itemsById.get(id);
  if (!item) return;
  if (opensExternally(item)) {
    window.open(item.source.url, "_blank", "noopener,noreferrer");
    return;
  }
  lastTrigger = trigger;
  openRefId = id;
  clearStage();
  const media = buildMediaNode(item);
  if (media) overlayStage.append(media);
  else {
    const hint = document.createElement("p");
    hint.className = "media-overlay-cite-hint";
    hint.textContent = "Open the source link below for the figure or footage.";
    overlayStage.append(hint);
  }
  overlayTitle.textContent = item.title;
  overlayMeta.textContent = formatMeta(item);
  overlayComparison.textContent = item.comparison || "";
  overlaySource.innerHTML = formatSource(item);
  overlayOpenSource.href = item.source.url;
  overlayEl.hidden = false;
  document.body.classList.add("media-overlay-open");
  overlayOpen = true;
  overlayClose.focus();
  syncRefHash(id);
}

export function closeMediaOverlay() {
  if (!overlayOpen) return;
  const video = overlayStage.querySelector("video");
  if (video) video.pause();
  const iframe = overlayStage.querySelector("iframe");
  if (iframe) iframe.removeAttribute("src");
  clearStage();
  overlayEl.hidden = true;
  document.body.classList.remove("media-overlay-open");
  overlayOpen = false;
  openRefId = null;
  clearRefHash();
  if (lastTrigger) lastTrigger.focus();
  lastTrigger = null;
}

export function isMediaOverlayOpen() {
  return overlayOpen;
}

function syncRefHash(id) {
  const params = new URLSearchParams(location.hash.slice(1));
  params.set("ref", id);
  history.replaceState(null, "", `#${params.toString()}`);
}

function clearRefHash() {
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has("ref")) return;
  params.delete("ref");
  const next = params.toString();
  history.replaceState(null, "", next ? `#${next}` : `${location.pathname}${location.search}`);
}

export function initMediaTray() {
  overlayClose.addEventListener("click", closeMediaOverlay);
  overlayBackdrop.addEventListener("click", closeMediaOverlay);
}

export function tryOpenRefFromHash() {
  const ref = new URLSearchParams(location.hash.slice(1)).get("ref");
  if (ref && itemsById.has(ref)) {
    const item = itemsById.get(ref);
    if (opensExternally(item)) {
      clearRefHash();
      return;
    }
    if (openRefId !== ref) openMediaRef(ref);
    return;
  }
  if (overlayOpen) closeMediaOverlay();
}