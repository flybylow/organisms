/**
 * Record chapter clips from the organism viewer into videoEdits footage.
 * Usage: node scripts/capture-chapter-clips.mjs [--base URL]
 * Needs: npx playwright (chromium). Converts webm → mp4 with ffmpeg when present.
 */
import { chromium } from "playwright";
import { mkdir, rename, readdir, unlink } from "node:fs/promises";
import path from "node:path";
import { execSync, spawnSync } from "node:child_process";

const BASE = process.argv.includes("--base")
  ? process.argv[process.argv.indexOf("--base") + 1]
  : "https://wildcultures.vercel.app";

const OUT = path.resolve(
  process.env.HOME,
  "dev/videoEdits/footage/organisms/2026-12-20",
);

const CHAPTERS = ["shewanella", "geobacter", "gallionella", "bacillus", "sporosarcina"];

const HAS_FFMPEG = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;

async function recordClip(name, run) {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } },
  });
  const page = await context.newPage();
  await run(page);
  const video = page.video();
  await page.close();
  await context.close();
  await browser.close();
  if (!video) throw new Error(`no video for ${name}`);
  const webm = await video.path();
  const destWebm = path.join(OUT, `${name}.webm`);
  await rename(webm, destWebm);
  if (HAS_FFMPEG) {
    const mp4 = path.join(OUT, `${name}.mp4`);
    execSync(
      `ffmpeg -y -i ${JSON.stringify(destWebm)} -c:v libx264 -pix_fmt yuv420p -movflags +faststart ${JSON.stringify(mp4)}`,
      { stdio: "inherit" },
    );
    await unlink(destWebm);
    console.log(`wrote ${name}.mp4`);
  } else {
    console.log(`wrote ${name}.webm (install ffmpeg for mp4)`);
  }
}

async function waitModel(page) {
  await page.waitForFunction(
    () => !document.querySelector("#scale-note")?.textContent?.includes("Measuring"),
    { timeout: 45000 },
  );
  await page.waitForTimeout(1200);
}

await mkdir(OUT, { recursive: true });

for (const chapter of CHAPTERS) {
  await recordClip(`${chapter}-whole`, async (page) => {
    await page.goto(`${BASE}/#chapter=${chapter}&step=0`, { waitUntil: "networkidle" });
    await waitModel(page);
    await page.waitForTimeout(4200);
  });

  await recordClip(`${chapter}-part`, async (page) => {
    await page.goto(`${BASE}/#chapter=${chapter}&step=1`, { waitUntil: "networkidle" });
    await waitModel(page);
    await page.waitForTimeout(4200);
  });

  await recordClip(`${chapter}-hair`, async (page) => {
    await page.goto(`${BASE}/#chapter=${chapter}&step=0`, { waitUntil: "networkidle" });
    await waitModel(page);
    await page.click("#hair-link");
    await page.waitForTimeout(7500);
  });
}

console.log("done →", OUT);