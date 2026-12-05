"use strict";

import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SECTIONS = [
  { id: "paintings", title: "Paintings" },
  { id: "sculpture", title: "Sculpture" },
  { id: "tattoo", title: "Tattoo" },
  { id: "other", title: "Other" },
  { id: "woodwork", title: "Woodwork" },
  { id: "ceramics", title: "Ceramics" },
];

const EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const FULL_EDGE = 1600;
const THUMB_EDGE = 700;
const STATIC_FILES = ["index.html", "styles.css", "app.js", "favicon.svg"];

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
for (const file of STATIC_FILES) cpSync(file, path.join("dist", file));

const manifest = { sections: [] };
const tasks = [];

for (const section of SECTIONS) {
  const dir = path.join("photos", section.id);
  if (!existsSync(dir)) continue;

  const files = readdirSync(dir)
    .filter((file) => EXTENSIONS.has(path.extname(file).toLowerCase()))
    .sort();

  if (!files.length) continue;

  const images = [];
  for (const [index, file] of files.entries()) {
    tasks.push(async () => {
      images[index] = await processImage(dir, section.id, file);
    });
  }

  manifest.sections.push({ id: section.id, title: section.title, images });
}

await runPool(tasks, 8);

manifest.sections = manifest.sections.filter(
  (section) => section.images.length && section.images.every(Boolean)
);

writeFileSync("dist/images.json", JSON.stringify(manifest));

let total = 0;
for (const section of manifest.sections) {
  console.log(`${section.id}: ${section.images.length} images`);
  total += section.images.length;
}
console.log(`total: ${total}`);

async function processImage(dir, sectionId, file) {
  const input = path.join(dir, file);
  const name = path.basename(file, path.extname(file)) + ".webp";

  const fullDir = path.join("dist", "img", sectionId);
  const thumbDir = path.join("dist", "thumbs", sectionId);
  mkdirSync(fullDir, { recursive: true });
  mkdirSync(thumbDir, { recursive: true });

  const full = await sharp(input)
    .rotate()
    .resize({ width: FULL_EDGE, height: FULL_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
  writeFileSync(path.join(fullDir, name), full.data);

  const thumb = await sharp(input)
    .rotate()
    .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 75 })
    .toBuffer({ resolveWithObject: true });
  writeFileSync(path.join(thumbDir, name), thumb.data);

  return {
    full: `img/${sectionId}/${name}`,
    thumb: `thumbs/${sectionId}/${name}`,
    w: full.info.width,
    h: full.info.height,
    tw: thumb.info.width,
    th: thumb.info.height,
  };
}

async function runPool(tasks, limit) {
  let next = 0;
  const workers = Array.from(
    { length: Math.min(limit, tasks.length) },
    async () => {
      while (next < tasks.length) {
        const task = tasks[next++];
        await task();
      }
    }
  );
  await Promise.all(workers);
}
