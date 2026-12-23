// Compresse les modèles : sommets soudés, réordonnés, quantifiés, puis meshopt.
//   node pack.mjs <dossier des .glb de Blender> <dossier de sortie>
import { mkdirSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";
import { dedup, prune, quantize, reorder, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";

const [input, output] = process.argv.slice(2);
await MeshoptEncoder.ready;
mkdirSync(output, { recursive: true });

const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });

for (const file of readdirSync(input).filter((name) => name.endsWith(".glb"))) {
  const model = await io.read(join(input, file));
  await model.transform(
    dedup(),
    // Les deuxièmes coordonnées UV portent des données lues par nos shaders : à garder.
    prune({ keepAttributes: true }),
    weld(),
    reorder({ encoder: MeshoptEncoder, target: "size" }),
    quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }),
  );
  model
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(join(output, file), model);

  const size = (path) => `${(statSync(path).size / 1024).toFixed(1)} Ko`;
  console.log(file, size(join(input, file)), "->", size(join(output, file)));
}
