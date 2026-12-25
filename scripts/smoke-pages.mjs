/**
 * Smoke: original pages still work after kiosk / install edits.
 * Usage: node scripts/smoke-pages.mjs [--base URL]
 * Needs Chromium via playwright (same as capture-chapter-clips.mjs).
 */
import { chromium } from "playwright";

const BASE = process.argv.includes("--base")
  ? process.argv[process.argv.indexOf("--base") + 1]
  : "http://localhost:5174";

function fail(msg) {
  throw new Error(msg);
}

async function visible(page, sel) {
  const el = page.locator(sel).first();
  if (!(await el.count())) fail(`missing ${sel}`);
  if (!(await el.isVisible())) fail(`not visible: ${sel}`);
}

async function hidden(page, sel) {
  const el = page.locator(sel).first();
  if (!(await el.count())) return;
  if (await el.isVisible()) fail(`should be hidden: ${sel}`);
}

async function checkViewer(page) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  if (await page.locator("html.install").count()) fail("/ has html.install");
  await visible(page, "#view");
  await hidden(page, "#colony-view");
  await visible(page, "#prev-model");
  await visible(page, "#next-model");
  await visible(page, "#chapter-jump-current");
  await visible(page, "#chapter-jump-trigger");
  await visible(page, "#chapter-organism");
  const organismSubtitle = ((await page.locator("#chapter-organism").innerText()) || "").replace(/\s+/g, " ").trim();
  if (/Specimen view|Hand dial or hand zoom/i.test(organismSubtitle)) {
    fail(`Organisms subtitle should stay the scientific name, got ${organismSubtitle}`);
  }
  if (!/Shewanella/i.test(organismSubtitle)) fail(`Organisms subtitle missing scientific name, got ${organismSubtitle}`);
  if (await page.locator("#viewer-more-hit").count()) fail("More info control should be gone");
  await visible(page, "#title-colour-cover");
  await visible(page, "#title-parts");
  await visible(page, "#parts-cards");
  await visible(page, ".title-parts .part-card-shot");
  await visible(page, "#viewer-admin-hit");
  if (((await page.locator("#viewer-admin-hit").textContent()) || "").trim() !== "Info") {
    fail("Organisms corner control should say Info");
  }
  await hidden(page, "#viewer-admin");
  await page.locator("#viewer-admin-hit").click();
  await visible(page, "#viewer-admin");
  await visible(page, "#more-name");
  await page.locator("#viewer-admin-done").click();
  await hidden(page, "#viewer-admin");
  await page.locator("#viewer-admin-hit").click();
  await visible(page, "#viewer-admin");
  await visible(page, "#parts");
  await visible(page, "#hair-panel");
  await visible(page, "#scale-ladder");
  await visible(page, ".viewer-admin .more summary");
  await visible(page, ".view-switch");
  await visible(page, '.view-switch a[href="/"]');
  await visible(page, '.view-switch a[href="/scope/"]');
  await visible(page, '.view-switch a[href="/?install=1"]');
  await visible(page, '.view-switch a[href="/ring/"]');
  if (((await page.locator('.view-switch a[href="/scope/"]').textContent()) || "").trim() !== "Colony") {
    fail("Organisms switch should name /scope/ Colony");
  }
  await visible(page, "#zoom-read");
  await page.waitForFunction(
    () => !document.querySelector("#scale-note")?.textContent?.includes("Measuring"),
    { timeout: 45000 },
  );
  const startTimes = (await page.locator("#zoom-times").textContent())?.trim();
  if (startTimes !== "0") fail(`viewer should start at hair marker 0, got ${startTimes}`);
  const startCaption = ((await page.locator("#zoom-caption").textContent()) || "").trim().toLowerCase();
  if (startCaption !== "minimum zoom") fail(`viewer should start at minimum zoom, caption is ${startCaption}`);
  await page.waitForFunction(
    () => document.querySelector("#zoom-times")?.textContent?.trim() === "28",
    { timeout: 10000 },
  );
  await hidden(page, "#hair-panel");
  const cellCaption = ((await page.locator("#zoom-caption").textContent()) || "").trim().toLowerCase();
  if (cellCaption !== "zoom") fail(`cell view should say zoom, caption is ${cellCaption}`);
  await visible(page, ".part-mark");
  const partLabels = (await page.locator(".part-mark").allTextContents()).join(" ");
  if (!/MtrCAB/.test(partLabels) || !/OmcA/.test(partLabels)) fail(`cell view should show part labels, got ${partLabels}`);
  const hairLabel = (await page.locator("#hair-link-label").textContent())?.trim();
  if (hairLabel !== "Back") fail(`viewer should start on the hair view, hair link is ${hairLabel}`);
  const ladder = (await page.locator("#scale-ladder").textContent()) || "";
  if (!/hair/i.test(ladder) || !/Shewanella/.test(ladder)) fail("scale ladder missing hair or Shewanella");
  if (await page.locator("#prev-part").count()) fail("part arrows should be gone");
  if (await page.locator(".page-next").count()) fail("screen-edge next arrow should be gone");
  const name = (await page.locator("#chapter-jump-current").textContent())?.trim();
  if (name !== "Shewanella") fail(`expected Shewanella, got ${name}`);
  const overflow = await page.locator("#parts-cards").evaluate((el) => el.scrollWidth - el.clientWidth);
  if (overflow > 1) fail(`parts row scrolls by ${overflow}px`);
  await page.locator("#chapter-jump-trigger").click();
  await visible(page, "#chapter-jump-menu");
  const menu = (await page.locator("#chapter-jump-menu").textContent()) || "";
  if (!/Geobacter/.test(menu)) fail("dropdown missing Geobacter");
  await page.locator("#chapter-jump-menu li").nth(1).click();
  await page.waitForTimeout(400);
  const jumped = (await page.locator("#chapter-jump-current").textContent())?.trim();
  if (jumped !== "Geobacter") fail(`dropdown should jump to Geobacter, got ${jumped}`);
  await page.locator("#prev-model").click();
  await page.waitForTimeout(400);
  const back = (await page.locator("#chapter-jump-current").textContent())?.trim();
  if (back !== "Shewanella") fail(`prev should be Shewanella, got ${back}`);
  await page.locator("#next-model").click();
  await page.waitForTimeout(400);
  const next = (await page.locator("#chapter-jump-current").textContent())?.trim();
  if (next !== "Geobacter") fail(`organism next should be Geobacter, got ${next}`);
  await page.locator(".part-card", { hasText: /OmcS/i }).click();
  await page.waitForFunction(() => /OmcS/i.test(document.title), { timeout: 10000 });
  if (!/OmcS/i.test(await page.title())) fail(`expected OmcS after part click, got ${await page.title()}`);
  await page.waitForFunction(
    () => !document.querySelector("#scale-note")?.textContent?.includes("Measuring"),
    { timeout: 45000 },
  );
  const continued = Number((await page.locator("#zoom-times").textContent()) || "0");
  if (!(continued >= 20)) fail(`part zoom should continue from the previous zoom, got ${continued}`);
  await page.locator("#viewer-admin-hit").click();
  await page.waitForFunction(
    () => /nm|Å/.test(document.querySelector("#scale-label")?.textContent || ""),
    { timeout: 15000 },
  );
  const partScale = (await page.locator("#scale-label").textContent()) || "";
  if (!/nm|Å/.test(partScale)) fail(`part click should zoom into the part, scale is ${partScale}`);
  await page.locator("#chapter-jump-trigger").click();
  await page.locator("#chapter-jump-menu li[aria-selected='true']").click();
  await page.waitForTimeout(400);
  if (!/Geobacter/i.test(await page.title())) fail(`picking current chapter should close part, got ${await page.title()}`);
}

async function checkScope(page) {
  await page.goto(`${BASE}/scope/`, { waitUntil: "networkidle" });
  if (await page.locator("html.install").count()) fail("/scope/ leaked html.install");
  await visible(page, "#view");
  await visible(page, "#scene-select");
  await visible(page, ".lead");
  await visible(page, "#panel");
  await visible(page, "#pause");
  await visible(page, ".bar");
  await visible(page, ".view-switch");
  await visible(page, '.view-switch a[href="/"]');
  await visible(page, '.view-switch a[href="/scope/"]');
  await visible(page, '.view-switch a[href="/?install=1"]');
  await visible(page, '.view-switch a[href="/ring/"]');
  await visible(page, "#scope-admin");
  await visible(page, "#scope-zoom-in");
  await visible(page, "#scope-zoom-out");
  await hidden(page, "#kiosk");
  await hidden(page, "#kiosk-admin");
  const box = await page.locator("#view").boundingBox();
  const vp = page.viewportSize();
  if (!box || !vp) fail("/scope/ canvas has no box");
  if (Math.abs(box.width - vp.width) > 4 || Math.abs(box.height - vp.height) > 4) {
    fail(`/scope/ canvas ${Math.round(box.width)}×${Math.round(box.height)} is not the full ${vp.width}×${vp.height} window`);
  }
  await page.locator("#pause").click();
  if ((await page.locator("#pause").textContent())?.trim() !== "Play") fail("pause on /scope/ did not become Play");
  await page.locator("#scope-admin").click();
  await visible(page, "#kiosk-admin");
  await hidden(page, "#kiosk-zoom");
  await hidden(page, "#kiosk-diameter");
  await page.locator("#kiosk-admin-done").click();
  await hidden(page, "#kiosk-admin");
  await page.locator('.view-switch a[href="/?install=1"]').click();
  await page.waitForURL((url) => url.pathname === "/" && url.searchParams.get("install") === "1");
  if (!(await page.locator("html.install").count())) fail("Installation switch should open the zoom installation");
  await visible(page, "#zoom-read");
  if ((await page.locator('.view-switch a[href="/?install=1"]').getAttribute("aria-current")) !== "page") {
    fail("Installation should be current on /?install=1");
  }
  await page.locator('.view-switch a[href="/scope/"]').click();
  await page.waitForURL((url) => url.pathname.replace(/\/$/, "") === "/scope" && url.searchParams.get("install") !== "1");
  if (await page.locator("html.install").count()) fail("Colony switch should leave installation");
  await visible(page, ".lead");
}

async function checkZoomInstall(page) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${BASE}/?install=1`, { waitUntil: "networkidle" });
  if (!(await page.locator("html.install").count())) fail("/?install=1 missing html.install");
  await visible(page, "#colony-view");
  await visible(page, "#zoom-read");
  await hidden(page, ".fact");
  await visible(page, "#install-id");
  const installKind = ((await page.locator("#install-kind").textContent()) || "").trim().toLowerCase();
  const installName = ((await page.locator("#install-name").textContent()) || "").trim();
  if (installKind !== "colony") fail(`installation should start on the colony, got ${installKind}`);
  if (installName !== "Shewanella") fail(`installation should name the colony Shewanella, got ${installName}`);
  const startTimes = ((await page.locator("#zoom-times").textContent()) || "").trim();
  if (startTimes !== "0") fail(`installation should start at zoom 0, got ${startTimes}`);
  const startCaption = ((await page.locator("#zoom-caption").textContent()) || "").trim().toLowerCase();
  if (startCaption !== "min zoom") fail(`installation should start at min zoom, caption is ${startCaption}`);
  await page.waitForTimeout(4500);
  await visible(page, "#colony-view");
  const heldKind = ((await page.locator("#install-kind").textContent()) || "").trim().toLowerCase();
  const heldTimes = ((await page.locator("#zoom-times").textContent()) || "").trim();
  if (heldKind !== "colony") fail(`installation should stay on the colony, got ${heldKind}`);
  if (heldTimes !== "0") fail(`installation should stay at zoom 0, got ${heldTimes}`);
  await page.waitForFunction(
    () => !document.querySelector("#scale-note")?.textContent?.includes("Measuring"),
    { timeout: 45000 },
  );
  await hidden(page, ".lead");
  await hidden(page, "#scale-ladder");
  await visible(page, '.view-switch a[href="/"]');
  await visible(page, '.view-switch a[href="/scope/"]');
  await visible(page, '.view-switch a[href="/?install=1"]');
  await visible(page, '.view-switch a[href="/ring/"]');
  if ((await page.locator('.view-switch a[href="/?install=1"]').getAttribute("aria-current")) !== "page") {
    fail("installation should mark Installation current");
  }
  await page.waitForFunction(
    () => ![...document.querySelectorAll("#scale-ladder .scale-size")].some((el) => (el.textContent || "").includes("…")),
    { timeout: 45000 },
  );
  const sizeShown = await page.locator("#scale-ladder .scale-size").first().isVisible();
  if (sizeShown) fail("installation scale should be a short clickable sequence");
  const names = await page.locator("#scale-ladder .scale-name").allTextContents();
  if (names[0] !== "Colony") fail(`installation scale should start with Colony on top, got ${names[0]}`);
  if (names.includes("Guide") || names.includes("a hair")) fail(`installation scale should leave out the guide and the hair, got ${names.join(", ")}`);
  if (names[1] !== "Shewanella") fail(`installation scale should put Shewanella under Colony, got ${names[1]}`);
  if (names[names.length - 1] !== "OmcA") fail(`installation scale should end with the smallest part, got ${names[names.length - 1]}`);
  const box = await page.locator("#colony-view").boundingBox();
  if (!box) fail("zoom install colony canvas has no box");
  if (Math.abs(box.width - box.height) > 2) fail(`zoom install canvas is not square: ${box.width}×${box.height}`);
  const viewBox = await page.locator("#view").boundingBox();
  if (!viewBox) fail("zoom install hair canvas has no box");
  if (Math.abs(box.x - viewBox.x) > 1 || Math.abs(box.y - viewBox.y) > 1 || Math.abs(box.width - viewBox.width) > 1 || Math.abs(box.height - viewBox.height) > 1) {
    fail(`colony and hair canvases should share one circle, colony ${box.x},${box.y} ${box.width}×${box.height}, hair ${viewBox.x},${viewBox.y} ${viewBox.width}×${viewBox.height}`);
  }
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll("#scale-ladder button")].find((el) =>
      el.textContent.includes("Shewanella"),
    );
    btn?.click();
  });
  await page.waitForFunction(() => document.querySelector("#colony-view")?.hidden, { timeout: 5000 });
  const cellKind = ((await page.locator("#install-kind").textContent()) || "").trim().toLowerCase();
  const cellName = ((await page.locator("#install-name").textContent()) || "").trim();
  if (cellKind !== "cell") fail(`installation cell title should say cell, got ${cellKind}`);
  if (cellName !== "Shewanella") fail(`installation cell title should say Shewanella, got ${cellName}`);
  const cellBox = await page.locator("#view").boundingBox();
  if (!cellBox) fail("zoom install cell canvas has no box after the handoff");
  if (Math.abs(box.x - cellBox.x) > 1 || Math.abs(box.y - cellBox.y) > 1 || Math.abs(box.width - cellBox.width) > 1 || Math.abs(box.height - cellBox.height) > 1) {
    fail(`cell canvas jumped after the colony handoff: ${cellBox.x},${cellBox.y} ${cellBox.width}×${cellBox.height}`);
  }
}

async function checkRing(page) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${BASE}/ring/`, { waitUntil: "networkidle" });
  await visible(page, "#view");
  await visible(page, "#photo img");
  await visible(page, "#ring-admin-hit");
  await visible(page, "#ring-admin");
  await visible(page, "#n");
  await visible(page, "#preview-head");
  await visible(page, "#preview-circle");
  await visible(page, "#preview-row");
  await visible(page, "#plates");
  await visible(page, "#pin-drive");
  await visible(page, "#pin-park");
  if ((await page.locator("#preview-circle").getAttribute("aria-pressed")) !== "true") {
    fail("ring should open on Ring");
  }
  if (((await page.locator("#preview-circle").textContent()) || "").trim() !== "Ring") {
    fail("closed preview tab should say Ring");
  }
  if ((await page.locator("#plates").getAttribute("aria-pressed")) !== "true") {
    fail("plates should start on");
  }
  await page.locator("#plates").click();
  if ((await page.locator("#plates").getAttribute("aria-pressed")) !== "false") {
    fail("Plates should switch off");
  }
  await page.locator("#plates").click();
  await visible(page, "#steps");
  await page.locator("#ring-admin-done").click();
  await hidden(page, "#ring-admin");
  await visible(page, ".view-switch");
  await visible(page, '.view-switch a[href="/"]');
  await visible(page, '.view-switch a[href="/scope/"]');
  await visible(page, '.view-switch a[href="/?install=1"]');
  await visible(page, '.view-switch a[href="/ring/"]');
  if ((await page.locator('.view-switch a[href="/ring/"]').getAttribute("aria-current")) !== "page") {
    fail("ring switch should mark Ring current");
  }
}

async function checkInstall(page) {
  await page.setViewportSize({ width: 915, height: 412 });
  await page.goto(`${BASE}/scope/?install=1`, { waitUntil: "networkidle" });
  if (!(await page.locator("html.install").count())) fail("?install=1 missing html.install");
  await visible(page, "#view");
  await visible(page, "#kiosk-phase");
  await visible(page, "#kiosk-admin-hit");
  await visible(page, ".view-switch");
  await hidden(page, "#scope-hud");
  await hidden(page, "#scope-card");
  await hidden(page, "#kiosk-legend");
  await hidden(page, "#kiosk-zoom");
  await hidden(page, "#kiosk-time");
  await hidden(page, "#kiosk-diameter");
  await hidden(page, "#kiosk-x");
  await hidden(page, "#kiosk-y");
  await hidden(page, "#kiosk-fs");
  await hidden(page, "#kiosk-pause");
  await hidden(page, "#kiosk-admin");
  await page.locator("#kiosk-admin-hit").click();
  await visible(page, "#kiosk-pause");
  await visible(page, "#kiosk-zoom");
  await visible(page, "#kiosk-time");
  await visible(page, "#kiosk-diameter");
  await visible(page, "#kiosk-x");
  await visible(page, "#kiosk-y");
  await visible(page, "#kiosk-zoom-read");
  await visible(page, "#kiosk-dial");
  const dial = ((await page.locator("#kiosk-dial").textContent()) || "").trim();
  if (!/^dial/.test(dial)) fail(`admin should show dial status, got ${dial}`);
  await visible(page, "#kiosk-fs");
  await visible(page, "#kiosk-stats");
  await page.locator("#kiosk-stats").click();
  await visible(page, "#scope-card");
  await page.locator("#kiosk-stats").click();
  await hidden(page, "#scope-card");
  await page.locator("#kiosk-zoom").evaluate((el) => {
    el.value = "3";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await visible(page, "#kiosk-legend");
  await page.locator("#kiosk-zoom").evaluate((el) => {
    el.value = "1";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await hidden(page, "#kiosk-legend");
  await page.locator("#kiosk-diameter").evaluate((el) => {
    el.value = "50";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const shrunk = await page.locator("#view").boundingBox();
  if (!shrunk) fail("install canvas has no box after diameter change");
  if (Math.abs(shrunk.height - 412 * 0.5) > 6) fail(`diameter slider should shrink the circle, got ${shrunk.height}`);
  await page.locator("#kiosk-diameter").evaluate((el) => {
    el.value = "70";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.locator("#kiosk-admin-done").click();
  await hidden(page, "#kiosk-pause");
  await hidden(page, "#scene-select");
  await hidden(page, ".lead");
  await hidden(page, "#panel");
  await hidden(page, ".bar");
  const box = await page.locator("#view").boundingBox();
  if (!box) fail("install canvas has no box");
  if (Math.abs(box.width - box.height) > 2) fail(`install canvas is not square: ${box.width}×${box.height}`);
  if (Math.abs(box.height - 412 * 0.7) > 6) fail(`install circle height ${box.height} is not 70% of the short side (412)`);
  const vp = page.viewportSize();
  if (!vp) fail("install viewport missing");
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  if (Math.abs(cx - vp.width / 2) > 4 || Math.abs(cy - vp.height / 2) > 4) {
    fail(`install circle should be centred, centre ${cx.toFixed(1)},${cy.toFixed(1)}`);
  }
  await page.locator("#kiosk-admin-hit").click();
  await page.locator("#kiosk-x").evaluate((el) => {
    el.value = "24";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.locator("#kiosk-y").evaluate((el) => {
    el.value = "-16";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const moved = await page.locator("#view").boundingBox();
  if (!moved) fail("install canvas has no box after X/Y change");
  if (Math.abs(moved.x - (box.x + 24)) > 3) fail(`X slider should nudge the circle, x=${moved.x}`);
  if (Math.abs(moved.y - (box.y - 16)) > 3) fail(`Y slider should nudge the circle, y=${moved.y}`);
  await page.reload({ waitUntil: "networkidle" });
  const kept = await page.locator("#view").boundingBox();
  if (!kept) fail("install canvas has no box after reload");
  if (Math.abs(kept.x - moved.x) > 3 || Math.abs(kept.y - moved.y) > 3) {
    fail(`X/Y offset should stay after reload, got ${kept.x},${kept.y}`);
  }
  await page.evaluate(() => localStorage.removeItem("scope-kiosk-offset"));
}

const browser = await chromium.launch({ headless: true, channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.addInitScript(() => {
  navigator.getGamepads = () => [];
});
try {
  await checkViewer(page);
  await checkScope(page);
  await checkInstall(page);
  await checkZoomInstall(page);
  await checkRing(page);
  console.log("smoke-pages: / , /scope/ , /scope/?install=1, /?install=1 and /ring/ ok");
} finally {
  await browser.close();
}
