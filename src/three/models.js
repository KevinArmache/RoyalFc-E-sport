import { use } from "react";
import { BufferAttribute, BufferGeometry, Texture } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

// Modèles et matières construits dans Blender (assets/3d). Leur adresse porte l'empreinte du contenu :
// le navigateur les garde pour de bon, et un modèle refait arrive sous une autre adresse.
const MODELS = {
  ball: new URL("../assets/models/ball.glb", import.meta.url),
  crown: new URL("../assets/models/crown.glb", import.meta.url),
  goal: new URL("../assets/models/goal.glb", import.meta.url),
  net: new URL("../assets/models/net.glb", import.meta.url),
  cone: new URL("../assets/models/cone.glb", import.meta.url),
  pad: new URL("../assets/models/pad.glb", import.meta.url),
  "crown-esport": new URL("../assets/models/crown-esport.glb", import.meta.url),
};
const MATCAPS = {
  white: new URL("../assets/models/white.webp", import.meta.url),
  black: new URL("../assets/models/black.webp", import.meta.url),
  chrome: new URL("../assets/models/chrome.webp", import.meta.url),
  graphite: new URL("../assets/models/graphite.webp", import.meta.url),
  gold: new URL("../assets/models/gold.webp", import.meta.url),
};

// Types de nombres du format glTF, et valeur qui représente 1 quand ils sont normalisés.
const NUMBERS = { 5120: [Int8Array, 127], 5121: [Uint8Array, 255], 5122: [Int16Array, 32767], 5123: [Uint16Array, 65535], 5126: [Float32Array, 1] };
const SIZES = { VEC2: 2, VEC3: 3 };
const NAMES = { POSITION: "position", NORMAL: "normal", TEXCOORD_0: "uv", TEXCOORD_1: "uv1" };

// Un modèle : un seul objet, compressé par assets/3d/tools/pack.mjs. Ce petit lecteur ne connaît que ce
// format. Celui de Three.js sait tout lire, et pèse dix fois plus lourd.
async function readModel(name) {
  const response = await fetch(MODELS[name]);
  if (!response.ok) throw new Error(`Modèle introuvable : ${name}`);
  const [file] = await Promise.all([response.arrayBuffer(), MeshoptDecoder.ready]);

  // 12 octets d'en-tête, puis deux blocs, précédés chacun de 8 octets : la description et les données.
  const length = new DataView(file).getUint32(12, true);
  const model = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, length)));
  const views = model.bufferViews.map(({ extensions }) => {
    const { byteOffset = 0, byteLength, byteStride, count, mode, filter } = extensions.EXT_meshopt_compression;
    const bytes = new Uint8Array(count * byteStride);
    MeshoptDecoder.decodeGltfBuffer(bytes, count, byteStride, new Uint8Array(file, 28 + length + byteOffset, byteLength), mode, filter);
    return { bytes, byteStride };
  });

  // Les sommets sont des entiers mis à l'échelle par l'objet : ils sont remis en unités de la scène,
  // dont les shaders ont besoin.
  const [{ scale = [1, 1, 1], translation = [0, 0, 0] }] = model.nodes;
  const { attributes, indices } = model.meshes[0].primitives[0];
  const geometry = new BufferGeometry();
  geometry.setIndex(new BufferAttribute(new Uint16Array(views[model.accessors[indices].bufferView].bytes.buffer), 1));
  for (const [key, accessor] of Object.entries(attributes)) {
    const { bufferView, byteOffset = 0, componentType, count, normalized, type } = model.accessors[accessor];
    const { bytes, byteStride } = views[bufferView];
    const [Numbers, one] = NUMBERS[componentType];
    const source = new Numbers(bytes.buffer, byteOffset);
    const step = byteStride / Numbers.BYTES_PER_ELEMENT;
    const size = SIZES[type];
    const values = new Float32Array(count * size);
    for (let axis = 0; axis < size; axis += 1) {
      const unit = (key === "POSITION" ? scale[axis] : 1) / (normalized ? one : 1);
      const start = key === "POSITION" ? translation[axis] : 0;
      for (let i = 0; i < count; i += 1) values[i * size + axis] = source[i * step + axis] * unit + start;
    }
    geometry.setAttribute(NAMES[key], new BufferAttribute(values, size));
  }
  return geometry;
}

// Matières rendues dans Blender : une sphère éclairée en studio, lue selon l'orientation de la
// surface. Aucun calcul de lumière dans le navigateur. Les couleurs restent telles quelles : sans
// réglage, Three.js ne les convertit pas.
async function readMatcap(name) {
  const image = new Image();
  image.src = MATCAPS[name];
  await image.decode();
  const texture = new Texture(image);
  texture.needsUpdate = true;
  return texture;
}

// Chaque fichier n'est lu qu'une fois, même s'il sert aux deux équipes.
const files = new Map();
function fetchOnce(read, name) {
  if (!files.has(name)) {
    const file = read(name);
    // L'erreur sera signalée par l'objet qui attend ce fichier.
    file.catch(() => {});
    files.set(name, file);
  }
  return files.get(name);
}

// Tous les fichiers partent ensemble, sans attendre que chaque objet demande les siens.
export function preloadModels(models, matcaps) {
  for (const name of models) fetchOnce(readModel, name);
  for (const name of matcaps) fetchOnce(readMatcap, name);
}

export const useModel = (name) => use(fetchOnce(readModel, name));
export const useMatcap = (name) => use(fetchOnce(readMatcap, name));
