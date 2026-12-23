"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { asAdmin } from "@/lib/admin-action";
import { idSchema } from "@/lib/validation";

const GONE = "Ce message n'existe plus.";
const requestSchema = z.object({ kind: z.enum(["contactMessage", "application"]), id: idSchema });
const statusSchema = z.enum(["NEW", "IN_PROGRESS", "DONE"]);

export async function setInboxStatusAction(kind, id, status) {
  const request = requestSchema.safeParse({ kind, id });
  const next = statusSchema.safeParse(status);
  if (!request.success || !next.success) return { message: GONE };

  const result = await asAdmin("suivi de message", async (tx, session) => {
    const { count } = await tx[request.data.kind].updateMany({
      where: { id: request.data.id },
      data: { status: next.data, handledById: next.data === "NEW" ? null : session.user.id },
    });
    return count ? { success: "Suivi mis à jour." } : { message: GONE };
  });
  refresh();
  return result;
}

export async function deleteInboxAction(kind, id) {
  const request = requestSchema.safeParse({ kind, id });
  if (!request.success) return { message: GONE };

  const result = await asAdmin("suppression de message", async (tx) => {
    const { count } = await tx[request.data.kind].deleteMany({ where: { id: request.data.id } });
    return count ? { success: "Message supprimé." } : { message: GONE };
  });
  refresh();
  return result;
}
