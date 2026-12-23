// Fichiers acceptés par la médiathèque, vérifiés dans le navigateur puis par le serveur.

const MB = 1024 * 1024;

export const IMAGE_TYPES = ["image/webp", "image/jpeg", "image/png", "image/avif", "image/gif", "image/svg+xml"];
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
export const MAX_IMAGE_SIZE = 10 * MB;
export const MAX_VIDEO_SIZE = 50 * MB;
// Espace gratuit de Vercel Blob.
export const STORAGE_LIMIT = 1024 * MB;

export const kindOf = (mimeType) =>
  IMAGE_TYPES.includes(mimeType) ? "IMAGE" : VIDEO_TYPES.includes(mimeType) ? "VIDEO" : null;

export const acceptOf = (kind) =>
  (kind === "VIDEO" ? VIDEO_TYPES : kind === "IMAGE" ? IMAGE_TYPES : [...IMAGE_TYPES, ...VIDEO_TYPES]).join(",");

export function formatSize(bytes) {
  if (bytes < MB) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / MB).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`;
}
