// Contenu provisoire des deux équipes : pnpm db:examples
// Envoie les images de assets/examples dans Vercel Blob, puis met en ligne le contenu de
// src/cms/examples.js. Ce qui existe déjà n'est ni modifié ni supprimé, sauf une image d'exemple refaite
// entre-temps, qui remplace la précédente : peut être relancé sans risque. Pour tout retirer : bouton
// « Supprimer les exemples » du dashboard.
// pnpm db:examples --images : remplace seulement les images refaites, sans rien ajouter.
import process from "node:process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { put } from "@vercel/blob";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Variables déjà présentes dans l'environnement.
}
for (const variable of ["DIRECT_URL", "BLOB_READ_WRITE_TOKEN"]) {
  if (!process.env[variable]) throw new Error(`Variable ${variable} absente (voir .env.example).`);
}

// Les fichiers de src s'importent entre eux par « @/ », une adresse que Node ne connaît pas.
registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith("@/") ? new URL(`../src/${name.slice(2)}.js`, import.meta.url).href : name, context),
});
const { getCollection } = await import("../src/cms/collections.js");
const { EXAMPLE_CHAPTERS, EXAMPLE_MEDIA_PREFIX, exampleContent, exampleMediaId } = await import("../src/cms/examples.js");
const { defaultSections } = await import("../src/cms/pages.js");

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DIRECT_URL }) });

const FOLDER = new URL("../assets/examples/", import.meta.url);
const FILES = JSON.parse(readFileSync(new URL("media.json", FOLDER), "utf8"));
const TOGETHER = 6;
const ONLY_IMAGES = process.argv.includes("--images");
const now = new Date();

// Un contenu en ligne a deux versions identiques.
const online = (rows) =>
  ["DRAFT", "PUBLISHED"].flatMap((version) => rows.map((row) => ({ ...row, version, hasChanges: false, publishedAt: now })));

async function addMedia() {
  const saved = await prisma.media.findMany({ where: { id: { startsWith: EXAMPLE_MEDIA_PREFIX } }, select: { id: true, size: true } });
  const sizes = new Map(saved.map(({ id, size }) => [id, size]));
  const files = Object.keys(FILES).map((file) => ({ file, id: exampleMediaId(file), body: readFileSync(new URL(file, FOLDER)) }));
  const waiting = files.filter(({ id, body }) => (sizes.has(id) || !ONLY_IMAGES) && sizes.get(id) !== body.length);

  for (let index = 0; index < waiting.length; index += TOGETHER) {
    await Promise.all(waiting.slice(index, index + TOGETHER).map(async ({ file, id, body }) => {
      const video = file.endsWith(".mp4");
      const mimeType = video ? "video/mp4" : "image/webp";
      const send = (name) => put(`examples/${name}`, body, { access: "public", contentType: mimeType, allowOverwrite: true });
      if (sizes.has(id)) {
        // Refaite : nouvelle adresse, car navigateurs et serveur gardent l'ancienne image un mois.
        const mark = createHash("sha256").update(body).digest("hex").slice(0, 8);
        const { url, pathname } = await send(file.replace(/(\.\w+)$/, `-${mark}$1`));
        const { width, height } = FILES[file];
        await prisma.media.update({ where: { id }, data: { url, pathname, size: body.length, width, height } });
      } else {
        const { url, pathname } = await send(file);
        await prisma.media.create({
          data: { id, kind: video ? "VIDEO" : "IMAGE", url, pathname, mimeType, size: body.length, isPublic: true, ...FILES[file] },
        });
      }
    }));
  }
  const redone = waiting.filter(({ id }) => sizes.has(id));
  console.log(`Médiathèque : ${waiting.length - redone.length} fichiers ajoutés, ${redone.length} remplacés`);
  for (const { file } of redone) console.log(`  remplacé : ${file}`);
  return new Set(files.map(({ id }) => id));
}

async function addContent(tx, known) {
  for (const { slug, rows } of exampleContent(now, (id) => known.has(id))) {
    const { model, label } = getCollection(slug);
    const saved = await tx[model].findMany({ where: { id: { in: rows.map(({ id }) => id) } }, select: { id: true } });
    const missing = rows
      .map((row, position) => ({ ...row, position, isExample: true }))
      .filter(({ id }) => !saved.some((row) => row.id === id));
    if (missing.length > 0) await tx[model].createMany({ data: online(missing) });
    console.log(`${label} : ${missing.length} ajoutés`);
  }
}

// Images des chapitres. Une page déjà modifiée dans le dashboard est laissée telle quelle. Les textes
// restent ceux de src/cms/pages.js jusqu'à leur première modification.
async function addChapterImages(tx) {
  for (const [page, images] of Object.entries(EXAMPLE_CHAPTERS)) {
    if (await tx.pageSection.count({ where: { page } })) {
      console.log(`Page ${page} : déjà modifiée, rien n'est changé`);
      continue;
    }
    const rows = defaultSections(page).map((section) => ({
      ...section, content: images[section.type] ? { image: exampleMediaId(images[section.type]) } : {},
    }));
    await tx.pageSection.createMany({ data: online(rows) });
    console.log(`Page ${page} : images des chapitres ajoutées`);
  }
}

try {
  const known = await addMedia();
  if (!ONLY_IMAGES) {
    await prisma.$transaction(
      async (tx) => {
        await addContent(tx, known);
        await addChapterImages(tx);
      },
      { timeout: 60_000 },
    );
  }
  console.log("Terminé. Redémarrez le site (ou publiez une page) pour voir le contenu.");
} finally {
  await prisma.$disconnect();
}
