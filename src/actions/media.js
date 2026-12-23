"use server";

import { refresh, updateTag } from "next/cache";
import { del, head } from "@vercel/blob";
import { z } from "zod";
import { kindOf, MAX_IMAGE_SIZE, MAX_VIDEO_SIZE } from "@/cms/media-rules";
import { isBlobUrl } from "@/cms/rich-text";
import { MEDIA_TAG } from "@/cms/tables";
import { asAdmin, SIGNED_OUT } from "@/lib/admin-action";
import { mediaSelect } from "@/lib/content";
import { getSession } from "@/lib/dal";
import { idSchema } from "@/lib/validation";

const UNKNOWN = "Ce fichier n'existe plus.";
const altSchema = z.string().trim().max(200);
const dimension = z.number().int().positive().max(20_000).nullable();

// Ajoute à la médiathèque un fichier que le navigateur vient d'envoyer à Vercel Blob. Taille et
// type sont relus auprès de Blob : ce que dit le navigateur n'est pas cru.
export async function registerMediaAction(input) {
  if (!(await getSession())) return { message: SIGNED_OUT };
  const parsed = z
    .object({ url: z.string().refine(isBlobUrl), alt: altSchema, width: dimension, height: dimension })
    .safeParse(input);
  if (!parsed.success) return { message: "Fichier refusé." };

  let blob;
  try {
    // Réussit uniquement pour un fichier de notre propre espace.
    blob = await head(parsed.data.url);
  } catch (error) {
    console.error("[médiathèque] Fichier introuvable dans Blob", error);
    return { message: "Le fichier envoyé est introuvable. Réessayez." };
  }
  const kind = kindOf(blob.contentType);
  if (!kind || blob.size > (kind === "VIDEO" ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE)) {
    await del(blob.url);
    return { message: "Ce type de fichier ou cette taille n'est pas accepté." };
  }

  const { alt, width, height } = parsed.data;
  const result = await asAdmin("ajout de média", async (tx, session) => ({
    success: "Fichier ajouté.",
    media: await tx.media.create({
      data: {
        kind, url: blob.url, pathname: blob.pathname, size: blob.size, mimeType: blob.contentType,
        alt, width, height, uploadedById: session.user.id,
      },
      select: mediaSelect,
    }),
  }));
  refresh();
  return result;
}

// Fichiers proposés dans la fenêtre de choix d'un formulaire.
export async function listMediaAction(kind) {
  const type = z.enum(["IMAGE", "VIDEO"]).safeParse(kind);
  if (!type.success) return { message: UNKNOWN };
  return asAdmin("liste des médias", async (tx) => ({
    medias: await tx.media.findMany({ where: { kind: type.data }, orderBy: { createdAt: "desc" }, take: 200, select: mediaSelect }),
  }));
}

export async function updateMediaAction(mediaId, alt) {
  const id = idSchema.safeParse(mediaId);
  const text = altSchema.safeParse(alt);
  if (!id.success || !text.success) return { message: "200 caractères au maximum." };

  const result = await asAdmin("description de média", async (tx) => {
    const { count } = await tx.media.updateMany({ where: { id: id.data }, data: { alt: text.data } });
    return count ? { success: "Description enregistrée." } : { message: UNKNOWN };
  });
  // La description suit l'image partout où elle est déjà affichée.
  if (result.success) updateTag(MEDIA_TAG);
  refresh();
  return result;
}

export async function deleteMediaAction(mediaId) {
  const id = idSchema.safeParse(mediaId);
  if (!id.success) return { message: UNKNOWN };

  const result = await asAdmin("suppression de média", async (tx) => {
    // Les relations sont protégées par la base. Les images placées dans un texte ou une section
    // sont dans du JSON : elles se cherchent ici.
    const [{ used }] = await tx.$queryRaw`
      SELECT EXISTS (SELECT 1 FROM page_section WHERE position(${id.data}::text in content::text) > 0)
          OR EXISTS (SELECT 1 FROM article WHERE position(${id.data}::text in body::text) > 0) AS used`;
    if (used) return { message: "Ce fichier est utilisé dans une page ou une actualité. Retirez-le d'abord." };
    const media = await tx.media.findUnique({ where: { id: id.data }, select: { url: true } });
    if (!media) return { message: UNKNOWN };
    await tx.media.delete({ where: { id: id.data }, select: { id: true } });
    return { success: "Fichier supprimé.", url: media.url };
  });

  if (result.success) {
    try {
      await del(result.url);
    } catch (error) {
      // Déjà retiré de la médiathèque : il ne reste qu'un fichier orphelin dans Blob.
      console.error("[médiathèque] Suppression dans Blob impossible", error);
    }
  }
  refresh();
  if (result.message?.startsWith("Ce contenu est relié")) {
    return { message: "Ce fichier est utilisé par un contenu. Remplacez-le d'abord." };
  }
  return { success: result.success, message: result.message };
}
