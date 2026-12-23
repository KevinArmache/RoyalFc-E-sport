import { handleUpload } from "@vercel/blob/client";
import { IMAGE_TYPES, MAX_IMAGE_SIZE, MAX_VIDEO_SIZE, VIDEO_TYPES } from "@/cms/media-rules";
import { getSession } from "@/lib/dal";

// Autorise un envoi direct du navigateur vers Vercel Blob. Le fichier ne passe pas par le site :
// seuls un administrateur connecté, les types et les tailles prévus obtiennent une autorisation.
export async function POST(request) {
  if (!(await getSession())) return Response.json({ error: "Connexion nécessaire." }, { status: 401 });

  try {
    const result = await handleUpload({
      request,
      body: await request.json(),
      onBeforeGenerateToken: async (pathname) => {
        const video = pathname.startsWith("videos/");
        if (!video && !pathname.startsWith("images/")) throw new Error("Dossier inconnu.");
        return {
          allowedContentTypes: video ? VIDEO_TYPES : IMAGE_TYPES,
          maximumSizeInBytes: video ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE,
          addRandomSuffix: true,
          validUntil: Date.now() + 10 * 60 * 1000,
        };
      },
    });
    return Response.json(result);
  } catch (error) {
    console.error("[médiathèque] Envoi refusé", error);
    return Response.json({ error: "Envoi refusé." }, { status: 400 });
  }
}
