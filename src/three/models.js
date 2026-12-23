import { useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, TextureLoader } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Modèles de public/models, construits dans Blender (assets/3d). Compressés, leurs sommets sont
// des entiers mis à l'échelle par l'objet : ils sont remis en unités de la scène, dont les shaders
// ont besoin.
function bake(gltf) {
  let mesh = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((item) => {
    if (item.isMesh) mesh ??= item;
  });

  const geometry = new BufferGeometry();
  geometry.setIndex(mesh.geometry.index);
  for (const [name, source] of Object.entries(mesh.geometry.attributes)) {
    const { count, itemSize } = source;
    const values = new Float32Array(count * itemSize);
    for (let i = 0; i < count; i += 1) {
      for (let j = 0; j < itemSize; j += 1) values[i * itemSize + j] = source.getComponent(i, j);
    }
    geometry.setAttribute(name, new BufferAttribute(values, itemSize));
  }
  geometry.attributes.position.applyMatrix4(mesh.matrixWorld);
  return geometry;
}

const withMeshopt = (loader) => loader.setMeshoptDecoder(MeshoptDecoder);
const modelUrl = (name) => `/models/${name}.glb`;
const matcapUrl = (name) => `/models/${name}.webp`;

// Tous les fichiers partent ensemble, sans attendre que chaque objet demande les siens. matcaps :
// mêmes groupes que dans les appels à useMatcaps, sinon les images seraient chargées deux fois.
export function preloadModels(models, ...matcaps) {
  for (const name of models) useLoader.preload(GLTFLoader, modelUrl(name), withMeshopt);
  for (const names of matcaps) useLoader.preload(TextureLoader, names.map(matcapUrl));
}

export function useModel(name) {
  const gltf = useLoader(GLTFLoader, modelUrl(name), withMeshopt);
  return useMemo(() => bake(gltf), [gltf]);
}

// Matières rendues dans Blender : une sphère éclairée en studio, lue selon l'orientation de la
// surface. Aucun calcul de lumière dans le navigateur. Les couleurs restent telles quelles : sans
// réglage, Three.js ne les convertit pas.
export const useMatcaps = (...names) => useLoader(TextureLoader, names.map(matcapUrl));
