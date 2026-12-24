import { afterEach, describe, expect, it, vi } from "vitest";
import { appearanceConfig, appearanceScript, applyAppearance, themeOf } from "@/lib/theme";

// Le strict nécessaire d'un navigateur : <html>, la préférence de l'appareil et le stockage.
function openBrowser({ stored = {}, prefersDark = false, storageBlocked = false } = {}) {
  const html = { dataset: {} };
  const check = () => {
    if (storageBlocked) throw new Error("Stockage bloqué");
  };
  vi.stubGlobal("document", { documentElement: html });
  vi.stubGlobal("window", { matchMedia: () => ({ matches: prefersDark }) });
  vi.stubGlobal("localStorage", {
    getItem: (key) => (check(), stored[key] ?? null),
    setItem: (key, value) => (check(), (stored[key] = value)),
  });
  return (pathname) => {
    applyAppearance(pathname, appearanceConfig);
    return `${html.dataset.section} ${html.dataset.theme}`;
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("couleurs de la page", () => {
  it("sont blanches pour le football et noires pour l'e-sport par défaut", () => {
    const visit = openBrowser();
    expect(visit("/football")).toBe("football light");
    expect(visit("/esport/players")).toBe("esport dark");
  });

  it("retiennent un choix différent pour chaque section", () => {
    const visit = openBrowser({ stored: { "rfc-theme-football": "dark", "rfc-theme-esport": "light" } });
    expect(visit("/football")).toBe("football dark");
    expect(visit("/esport")).toBe("esport light");
  });

  it("suivent la dernière section visitée sur les pages communes", () => {
    const visit = openBrowser();
    expect(visit("/contact")).toBe("football light");
    visit("/esport");
    expect(visit("/contact")).toBe("esport dark");
    visit("/football");
    expect(visit("/sponsors")).toBe("football light");
  });

  it("sont toujours celles du football clair sur la page d'entrée", () => {
    const visit = openBrowser({ stored: { "rfc-theme-football": "dark" } });
    visit("/esport");
    expect(visit("/")).toBe("football light");
    // La dernière section visitée reste l'e-sport.
    expect(visit("/contact")).toBe("esport dark");
  });

  it("sont connues avant d'entrer dans une section", () => {
    openBrowser({ stored: { "rfc-theme-football": "dark", "rfc-theme-esport": "rose" } });
    expect([themeOf("football"), themeOf("esport")]).toEqual(["dark", "dark"]);
    openBrowser({ storageBlocked: true });
    expect([themeOf("football"), themeOf("esport")]).toEqual(["light", "dark"]);
  });

  it("suivent l'appareil dans le dashboard et les pages de connexion", () => {
    expect(openBrowser({ prefersDark: true })("/admin/members")).toBe("admin dark");
    expect(openBrowser()("/login")).toBe("admin light");
    expect(openBrowser({ stored: { "rfc-theme-admin": "dark" } })("/invite/jeton")).toBe("admin dark");
  });

  it("restent justes quand le stockage est bloqué ou abîmé", () => {
    expect(openBrowser({ storageBlocked: true })("/esport")).toBe("esport dark");
    expect(openBrowser({ stored: { "rfc-theme-football": "rose" } })("/football")).toBe("football light");
  });

  it("sont les mêmes dans le script du <head>", () => {
    openBrowser();
    vi.stubGlobal("location", { pathname: "/esport" });
    new Function(appearanceScript)();
    expect(document.documentElement.dataset).toEqual({ section: "esport", theme: "dark" });
  });
});
