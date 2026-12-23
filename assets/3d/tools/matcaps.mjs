// Convertit les matières en WebP opaque. Au-delà du disque, la couleur du bord est prolongée : sans
// cela, un liseré noir apparaît sur le contour des objets.
//   node matcaps.mjs <dossier des .png de Blender> <dossier de sortie>
import { readdirSync, statSync } from "node:fs";
import { join, parse } from "node:path";
import sharp from "sharp";

const [input, output] = process.argv.slice(2);

for (const file of readdirSync(input).filter((name) => name.endsWith(".png"))) {
  const { data, info } = await sharp(join(input, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const cx = width / 2;
  const cy = height / 2;
  const pixel = (x, y) =>
    (Math.min(height - 1, Math.floor(y)) * width + Math.min(width - 1, Math.floor(x))) * channels;

  let radius = cx;
  while (radius > 0 && data[pixel(cx + radius, cy) + 3] < 255) radius -= 0.5;
  const limit = radius - 2;

  const out = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const k = Math.min(1, limit / (Math.hypot(dx, dy) || 1));
      const from = pixel(cx + dx * k, cy + dy * k);
      data.copy(out, (y * width + x) * 3, from, from + 3);
    }
  }

  const target = join(output, `${parse(file).name}.webp`);
  await sharp(out, { raw: { width, height, channels: 3 } })
    .resize(256, 256)
    .webp({ quality: 90, smartSubsample: true })
    .toFile(target);
  console.log(parse(target).base, statSync(target).size, "octets");
}
