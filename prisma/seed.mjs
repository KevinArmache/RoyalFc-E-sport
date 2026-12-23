// Données de départ : pnpm db:seed
// Utilise le propriétaire de la base (DIRECT_URL), seul autorisé à créer un compte sans
// invitation. Peut être relancé sans risque : un compte existant n'est jamais modifié.
import process from "node:process";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { hashPassword } from "better-auth/crypto";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Variables déjà présentes dans l'environnement.
}

if (!process.env.DIRECT_URL) throw new Error("Variable DIRECT_URL absente (voir .env.example).");

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString: process.env.DIRECT_URL }),
});

// Premier administrateur. Aucun identifiant dans le dépôt : ils viennent de l'environnement. Sans
// mot de passe fourni, un mot de passe est généré et affiché une seule fois.
async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) {
    console.log("Administrateur : SEED_ADMIN_EMAIL absent, aucun compte créé");
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("Administrateur : le compte existe déjà, rien n'est modifié");
    return;
  }

  const provided = process.env.SEED_ADMIN_PASSWORD;
  const password = provided || randomBytes(18).toString("base64url");
  const hash = await hashPassword(password);

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        name: process.env.SEED_ADMIN_NAME?.trim() || "Administrateur",
        emailVerified: true,
        // Le dashboard rappelle de choisir un nouveau mot de passe.
        mustChangePassword: true,
      },
    });
    await tx.account.create({
      data: { userId: user.id, accountId: user.id, providerId: "credential", password: hash },
    });
  });

  console.log("Administrateur : compte créé");
  if (!provided) console.log(`Mot de passe généré, à changer après la connexion : ${password}`);
}

try {
  await seedAdmin();
} finally {
  await prisma.$disconnect();
}
