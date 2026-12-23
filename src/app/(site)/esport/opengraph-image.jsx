import { OG_SIZE, teamShareImage } from "@/lib/og";

export const alt = "Logo de Royal FC E-sport";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function EsportShareImage() {
  return teamShareImage("esport", "Joueurs, tournois et streams");
}
