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
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  if (await page.locator("html.install").count()) fail("/ has html.install");
  await visible(page, "#view");
  await visible(page, "#prev-model");
  await visible(page, "#next-model");
  await visible(page, "#chapter-jump-current");
  await visible(page, "#chapter-jump-trigger");
  await visible(page, "#parts");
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
  await page.locator(".part-card").first().click();
  await page.waitForTimeout(400);
  if (!/OmcS/i.test(await page.title())) fail(`expected OmcS after part click, got ${await page.title()}`);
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
  await hidden(page, "#kiosk");
  await hidden(page, ".turn");
  const box = await page.locator("#view").boundingBox();
  const vp = page.viewportSize();
  if (!box || !vp) fail("/scope/ canvas has no box");
  if (Math.abs(box.width - vp.width) > 4 || Math.abs(box.height - vp.height) > 4) {
    fail(`/scope/ canvas ${Math.round(box.width)}×${Math.round(box.height)} is not the full ${vp.width}×${vp.height} window`);
  }
  await page.locator("#pause").click();
  if ((await page.locator("#pause").textContent())?.trim() !== "Play") fail("pause on /scope/ did not become Play");
}

async function checkInstall(page) {
  await page.setViewportSize({ width: 915, height: 412 });
  await page.goto(`${BASE}/scope/?install=1`, { waitUntil: "networkidle" });
  if (!(await page.locator("html.install").count())) fail("?install=1 missing html.install");
  await visible(page, "#view");
  await visible(page, "#kiosk");
  await visible(page, "#kiosk-zoom");
  await visible(page, "#kiosk-time");
  await visible(page, "#kiosk-phase");
  await visible(page, "#kiosk-legend");
  await visible(page, "#scope-card");
  await visible(page, "#kiosk-zoom-read");
  await visible(page, "#kiosk-fs");
  await hidden(page, "#kiosk-pause");
  await hidden(page, "#kiosk-admin");
  await page.locator("#kiosk-admin-hit").click();
  await visible(page, "#kiosk-pause");
  await page.locator("#kiosk-admin-done").click();
  await hidden(page, "#kiosk-pause");
  await hidden(page, "#scene-select");
  await hidden(page, ".lead");
  await hidden(page, "#panel");
  await hidden(page, ".bar");
  const box = await page.locator("#view").boundingBox();
  if (!box) fail("install canvas has no box");
  if (Math.abs(box.width - box.height) > 2) fail(`install canvas is not square: ${box.width}×${box.height}`);
  if (Math.abs(box.height - 412) > 4) fail(`install circle height ${box.height} is not the short side (412)`);
}

const browser = await chromium.launch({ headless: true, channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
try {
  await checkViewer(page);
  await checkScope(page);
  await checkInstall(page);
  console.log("smoke-pages: / , /scope/ and /scope/?install=1 ok");
} finally {
  await browser.close();
}
