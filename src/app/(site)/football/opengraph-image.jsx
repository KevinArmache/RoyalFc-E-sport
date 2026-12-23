import { OG_SIZE, teamShareImage } from "@/lib/og";

export const alt = "Logo de Royal FC Football";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function FootballShareImage() {
  return teamShareImage("football", "Joueurs, matchs et actualités");
}
