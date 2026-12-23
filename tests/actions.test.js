import { beforeEach, describe, expect, it, vi } from "vitest";

// Règles des Server Actions, sans base : ce qu'elles acceptent, refusent et enregistrent.

const saved = vi.hoisted(() => ({ contact: [], application: [], limits: [], blocked: null, admin: 0 }));

vi.mock("@/lib/db", () => ({
  db: {
    contactMessage: { createMany: async ({ data }) => saved.contact.push(...data) },
    application: { createMany: async ({ data }) => saved.application.push(...data) },
  },
}));
vi.mock("@/lib/rate-limit", () => ({
  clientIp: async () => "192.0.2.1",
  checkRateLimits: async (subjects) => {
    saved.limits.push(subjects);
    return saved.blocked;
  },
}));
vi.mock("@/lib/team-content", () => ({ getOpenOffers: async () => [{ id: "offre", title: "Gardien exemple" }] }));
vi.mock("@/lib/admin-action", () => ({
  UNAVAILABLE: "Un problème est survenu.",
  asAdmin: async () => {
    saved.admin += 1;
    return { message: "arrêt du test" };
  },
}));
vi.mock("@/lib/dal", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {}, updateTag: () => {}, revalidateTag: () => {} }));

const { sendApplicationAction, sendContactAction } = await import("@/actions/public-forms");
const { addSectionAction, reorderSectionsAction, setSectionVisibleAction } = await import("@/actions/site");

const form = (values) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};
const CONTACT = { team: "", name: "Visiteur exemple", email: "Visiteur@Example.com ", subject: "Match amical", message: "Un message assez long." };
const APPLICATION = { team: "FOOTBALL", offer: "offre", name: "Candidat exemple", email: "candidat@example.com", phone: "", role: "", link: "", message: "Une présentation assez longue.", consent: "on" };

beforeEach(() => {
  Object.assign(saved, { contact: [], application: [], limits: [], blocked: null, admin: 0 });
});

describe("message de contact", () => {
  it("enregistre un message propre", async () => {
    expect(await sendContactAction(null, form(CONTACT))).toHaveProperty("success");
    expect(saved.contact).toEqual([{ team: null, name: "Visiteur exemple", email: "visiteur@example.com", subject: "Match amical", message: "Un message assez long." }]);
    expect(saved.limits).toEqual([{ contactSender: "visiteur@example.com", contactIp: "192.0.2.1" }]);
  });

  it("signale chaque erreur et rend la saisie", async () => {
    const answer = await sendContactAction(null, form({ ...CONTACT, email: "x", subject: "", message: "court" }));
    expect(Object.keys(answer.errors).sort()).toEqual(["email", "message", "subject"]);
    expect(answer.values).toMatchObject({ name: "Visiteur exemple", message: "court" });
    expect(saved.contact).toEqual([]);
  });

  it("ignore un robot sans le lui dire, et n'enregistre aucun champ en plus", async () => {
    expect(await sendContactAction(null, form({ ...CONTACT, website: "http://spam.example" }))).toHaveProperty("success");
    expect(saved.contact).toEqual([]);
    await sendContactAction(null, form({ ...CONTACT, status: "DONE", id: "choisi", handledById: "x" }));
    expect(Object.keys(saved.contact[0]).sort()).toEqual(["email", "message", "name", "subject", "team"]);
  });

  it("s'arrête quand la limite est atteinte", async () => {
    saved.blocked = "Trop de tentatives.";
    expect(await sendContactAction(null, form(CONTACT))).toMatchObject({ message: "Trop de tentatives.", values: { subject: "Match amical" } });
    expect(saved.contact).toEqual([]);
  });
});

describe("candidature", () => {
  it("prend le titre de l'offre publiée, jamais celui du formulaire", async () => {
    await sendApplicationAction(null, form({ ...APPLICATION, offerTitle: "Titre inventé" }));
    await sendApplicationAction(null, form({ ...APPLICATION, offer: "offre-fermee" }));
    expect(saved.application.map(({ offerTitle }) => offerTitle)).toEqual(["Gardien exemple", null]);
    expect(saved.application[0]).toMatchObject({ isMinor: false, guardianName: null, phone: null, links: [], consentAt: expect.any(Date) });
  });

  it("exige l'accord, une adresse web et un vrai numéro", async () => {
    const { consent, ...rest } = APPLICATION;
    expect(consent).toBe("on");
    const answer = await sendApplicationAction(null, form({ ...rest, link: "javascript:alert(1)", phone: "appelez-moi" }));
    expect(Object.keys(answer.errors).sort()).toEqual(["consent", "link", "phone"]);
  });

  it("exige un représentant légal pour un mineur, avec les autres erreurs", async () => {
    const answer = await sendApplicationAction(null, form({ ...APPLICATION, minor: "on", guardianName: " ", link: "x" }));
    expect(Object.keys(answer.errors).sort()).toEqual(["guardianContact", "guardianName", "link"]);
    await sendApplicationAction(null, form({ ...APPLICATION, minor: "on", guardianName: "Parent exemple", guardianContact: "+243 990 000 000" }));
    expect(saved.application).toEqual([expect.objectContaining({ isMinor: true, guardianName: "Parent exemple" })]);
    // Champs remplis puis case décochée : ces coordonnées ne sont pas gardées.
    await sendApplicationAction(null, form({ ...APPLICATION, guardianName: "Parent exemple", guardianContact: "+243 990 000 000" }));
    expect(saved.application[1]).toMatchObject({ isMinor: false, guardianName: null, guardianContact: null });
  });
});

it("les sections d'une sous-page ne se masquent, ne se déplacent et ne s'ajoutent pas", async () => {
  for (const page of ["home", "contact", "football-squad", "inconnue"]) {
    expect(await setSectionVisibleAction(page, "contact-intro", false)).toHaveProperty("message");
    expect(await reorderSectionsAction(page, ["contact-intro"])).toHaveProperty("message");
    expect(await addSectionAction(page)).toHaveProperty("message");
  }
  expect(saved.admin).toBe(0);
  await setSectionVisibleAction("football", "football-hero", false);
  expect(saved.admin).toBe(1);
});
