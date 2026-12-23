"use client";

import { useRef, useState } from "react";
import { registerMediaAction } from "@/actions/media";
import { slugify } from "@/cms/fields";
import { formatSize, kindOf, MAX_IMAGE_SIZE, MAX_VIDEO_SIZE } from "@/cms/media-rules";

const MAX_EDGE = 2400;

// Dimensions d'une image, et version WebP réduite si elle est plus légère que l'original. Les
// logos vectoriels et les images animées sont gardés tels quels.
async function prepareImage(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    // SVG dans certains navigateurs : envoyé sans dimensions.
    return { file, width: null, height: null };
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const original = { file, width: bitmap.width, height: bitmap.height };
  if (["image/svg+xml", "image/gif"].includes(file.type)) return original;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const webp = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.86));
  // Safari ancien ignore WebP et renvoie du PNG : l'original est alors conservé.
  if (webp?.type !== "image/webp" || (scale === 1 && webp.size >= file.size)) return original;
  return { file: new File([webp], "image.webp", { type: webp.type }), width, height };
}

// Refus expliqué, affiché tel quel. Toute autre erreur (réseau, Vercel Blob) a un message technique.
const refusal = (message) => Object.assign(new Error(message), { isRefusal: true });

async function send(source, signal, onProgress) {
  const kind = kindOf(source.type);
  if (!kind) throw refusal(`${source.name} : format non accepté.`);

  const { file, width, height } =
    kind === "IMAGE" ? await prepareImage(source) : { file: source, width: null, height: null };
  const limit = kind === "VIDEO" ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
  if (file.size > limit) throw refusal(`${source.name} dépasse ${formatSize(limit)}.`);

  const base = source.name.replace(/\.[^.]+$/, "");
  const extension = file.type === "image/svg+xml" ? "svg" : file.type.split("/")[1].replace("quicktime", "mov");
  const { upload } = await import("@vercel/blob/client");
  const blob = await upload(`${kind === "VIDEO" ? "videos" : "images"}/${slugify(base) || "fichier"}.${extension}`, file, {
    access: "public",
    handleUploadUrl: "/api/media/upload",
    contentType: file.type,
    multipart: kind === "VIDEO",
    abortSignal: signal,
    onUploadProgress: ({ percentage }) => onProgress(percentage),
  });

  const result = await registerMediaAction({ url: blob.url, alt: "", width, height });
  if (!result.media) throw refusal(`${source.name} : ${result.message}`);
  return result.media;
}

// Envoie des fichiers un par un. Renvoie les médias créés ; un échec n'arrête pas les suivants.
export function useUpload() {
  // null au repos, sinon le pourcentage de l'ensemble. Il ne recule pas quand un envoi coupé
  // reprend à zéro.
  const [progress, setProgress] = useState(null);
  const [errors, setErrors] = useState([]);
  const controllerRef = useRef(null);

  async function uploadFiles(files) {
    const list = [...files];
    if (list.length === 0) return [];
    const medias = [];
    const failures = [];
    const controller = new AbortController();
    controllerRef.current = controller;
    setErrors([]);
    setProgress(0);
    for (const [index, file] of list.entries()) {
      try {
        medias.push(
          await send(file, controller.signal, (percent) => {
            const total = Math.round(((index + percent / 100) / list.length) * 100);
            // Annulation : une avancée encore en route ne rouvre pas la barre.
            setProgress((current) => (current === null ? null : Math.max(current, total)));
          }),
        );
      } catch (error) {
        if (controller.signal.aborted) break;
        console.error(error);
        failures.push(error.isRefusal ? error.message : `${file.name} : envoi impossible. Vérifiez votre connexion, puis réessayez.`);
      }
    }
    setErrors(failures);
    setProgress(null);
    return controller.signal.aborted ? [] : medias;
  }

  return { uploadFiles, cancel: () => controllerRef.current.abort(), progress, errors };
}
