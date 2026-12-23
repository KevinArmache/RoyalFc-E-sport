import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { TEAMS } from "@/lib/teams";

// Images affichées quand un lien du site est partagé (WhatsApp, Facebook, X...).

export const OG_SIZE = { width: 1200, height: 630 };

// Fichiers lus au chargement du module : les images sont ainsi générées une fois, au build.
const root = process.cwd();
const [semiBold, extraBold, footballLogo, esportLogo] = await Promise.all([
  readFile(join(root, "assets/fonts/Geist-SemiBold.ttf")),
  readFile(join(root, "assets/fonts/Geist-ExtraBold.ttf")),
  readFile(join(root, "public/logos/football.svg"), "base64"),
  readFile(join(root, "public/logos/esport.svg"), "base64"),
]);

const options = {
  ...OG_SIZE,
  fonts: [
    { name: "Geist", data: semiBold, weight: 600, style: "normal" },
    { name: "Geist", data: extraBold, weight: 800, style: "normal" },
  ],
};

// Couleurs par défaut de chaque section, reprises de globals.css, avec le logo qui leur convient.
const LOOKS = {
  football: {
    background: "#ffffff",
    text: "#0a0a0a",
    accent: "#0a0a0a",
    muted: "#5c5c5c",
    logo: { ...TEAMS.football.logo.light, data: footballLogo },
  },
  esport: {
    background: "#141210",
    text: "#f7f5f0",
    accent: "#ffc93c",
    muted: "#a39a8a",
    logo: { ...TEAMS.esport.logo.dark, data: esportLogo },
  },
};

function Logo({ team, height }) {
  const { logo } = LOOKS[team];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- next/image n'existe pas dans une image générée
    <img
      src={`data:image/svg+xml;base64,${logo.data}`}
      width={Math.round((height * logo.width) / logo.height)}
      height={height}
      alt=""
    />
  );
}

// Le club entier : les deux équipes côte à côte, le nom à cheval sur les deux, comme sur l'accueil.
export function clubShareImage() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", fontFamily: "Geist" }}>
        <Half team="football" word="Royal FC" align="flex-end" color={LOOKS.football.text} />
        <Half team="esport" word="& E-sport" align="flex-start" color={LOOKS.esport.accent} />
      </div>
    ),
    options,
  );
}

function Half({ team, word, align, color }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        width: "50%",
        height: "100%",
        padding: "48px 22px 40px",
        background: LOOKS[team].background,
      }}
    >
      <Logo team={team} height={390} />
      <div style={{ display: "flex", alignSelf: align, color, fontSize: 104, fontWeight: 800, lineHeight: 1, letterSpacing: -4 }}>
        {word}
      </div>
    </div>
  );
}

// Une équipe : son nom et ce que contient la page, à côté de son logo.
export function teamShareImage(team, caption) {
  const { background, text, accent, muted } = LOOKS[team];

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "0 80px",
          background,
          fontFamily: "Geist",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", color: text, fontSize: 132, fontWeight: 800, lineHeight: 1, letterSpacing: -5 }}>
            Royal FC
          </div>
          <div style={{ display: "flex", color: accent, fontSize: 132, fontWeight: 800, lineHeight: 1, letterSpacing: -5 }}>
            {TEAMS[team].label}
          </div>
          <div style={{ display: "flex", marginTop: 36, color: muted, fontSize: 34, fontWeight: 600 }}>{caption}</div>
        </div>
        <Logo team={team} height={500} />
      </div>
    ),
    options,
  );
}
