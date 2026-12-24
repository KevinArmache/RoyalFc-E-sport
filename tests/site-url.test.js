import { describe, expect, it } from "vitest";
import { pickSiteUrl } from "@/lib/site-url";

describe("adresse publique du site", () => {
  it("garde l'adresse choisie, sans barre finale", () => {
    expect(pickSiteUrl("https://royalfc.example/", "projet.vercel.app")).toBe("https://royalfc.example");
  });

  it("prend l'adresse de production de Vercel quand rien n'est réglé", () => {
    expect(pickSiteUrl(undefined, "projet.vercel.app")).toBe("https://projet.vercel.app");
    expect(pickSiteUrl("", "projet.vercel.app")).toBe("https://projet.vercel.app");
  });

  it("ignore sur Vercel une adresse de développement recopiée par erreur", () => {
    for (const local of ["http://localhost:3000", "http://localhost", "https://127.0.0.1:3000/", "http://[::1]:3000"]) {
      expect(pickSiteUrl(local, "projet.vercel.app")).toBe("https://projet.vercel.app");
    }
  });

  it("garde l'adresse de développement hors de Vercel", () => {
    expect(pickSiteUrl("http://localhost:3100", undefined)).toBe("http://localhost:3100");
    expect(pickSiteUrl(undefined, undefined)).toBe("http://localhost:3000");
  });

  it("ne confond pas un vrai domaine qui commence par localhost", () => {
    expect(pickSiteUrl("https://localhost.example", "projet.vercel.app")).toBe("https://localhost.example");
  });
});
