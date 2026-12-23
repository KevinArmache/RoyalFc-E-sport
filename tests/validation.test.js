import { describe, expect, it } from "vitest";
import { z } from "zod";
import { emailSchema, nameSchema, newPasswordSchema, parseForm } from "@/lib/validation";

function form(values) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("adresse e-mail", () => {
  const schema = z.object({ email: emailSchema });

  it("est nettoyée et mise en minuscules", () => {
    expect(parseForm(schema, form({ email: "  Jean@Exemple.COM " }))).toEqual({ data: { email: "jean@exemple.com" } });
  });

  it("est refusée avec un message clair", () => {
    expect(parseForm(schema, form({ email: "" })).errors.email).toBe("Indiquez une adresse e-mail.");
    expect(parseForm(schema, form({})).errors.email).toBe("Indiquez une adresse e-mail.");
    expect(parseForm(schema, form({ email: "jean@" })).errors.email).toBe("Adresse e-mail invalide.");
  });
});

describe("nouveau mot de passe", () => {
  const check = (password, confirmation = password) =>
    parseForm(newPasswordSchema, form({ password, confirmation })).errors ?? "accepté";

  it("est accepté à partir de 10 caractères avec un chiffre", () => {
    expect(check("motdepasse1")).toBe("accepté");
  });

  it("est refusé s'il est trop court, trop long ou sans chiffre", () => {
    expect(check("court1").password).toMatch(/au moins 10 caractères/);
    expect(check("a1".repeat(65)).password).toMatch(/128 caractères/);
    expect(check("motdepasselong").password).toMatch(/un chiffre/);
  });

  it("doit être saisi deux fois à l'identique", () => {
    expect(check("motdepasse1", "motdepasse2")).toEqual({ confirmation: "Les deux mots de passe sont différents." });
  });

  it("garde ses contrôles quand le formulaire demande aussi un nom", () => {
    const schema = newPasswordSchema.safeExtend({ name: nameSchema });
    const { errors } = parseForm(schema, form({ name: "Jean", password: "motdepasse1", confirmation: "autre" }));
    expect(errors).toEqual({ confirmation: "Les deux mots de passe sont différents." });
  });
});
