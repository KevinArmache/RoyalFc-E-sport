// Active la connexion des deux rôles du site (rfc_app et rfc_auth) avec les mots de passe de
// .env.local. À lancer une fois après la première migration, puis à chaque changement de mot
// de passe : pnpm db:roles
import process from "node:process";
import { Pool } from "@neondatabase/serverless";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Variables déjà présentes dans l'environnement.
}

const ROLES = { rfc_app: "DATABASE_URL", rfc_auth: "AUTH_DATABASE_URL" };

function readUrl(name) {
  if (!process.env[name]) throw new Error(`Variable ${name} absente de .env.local (voir .env.example).`);
  return new URL(process.env[name]);
}

const owner = readUrl("DIRECT_URL");
const pool = new Pool({ connectionString: owner.toString(), max: 1 });

try {
  for (const [role, variable] of Object.entries(ROLES)) {
    const url = readUrl(variable);
    if (url.username !== role) throw new Error(`${variable} doit utiliser le rôle ${role}.`);
    if (url.pathname !== owner.pathname) throw new Error(`${variable} ne vise pas la même base que DIRECT_URL.`);
    const password = decodeURIComponent(url.password);
    if (password.length < 32) throw new Error(`Mot de passe de ${variable} trop court : 32 caractères au moins.`);

    const { rows } = await pool.query(
      `SELECT rolsuper, rolbypassrls, rolcreaterole, rolcreatedb,
              format('ALTER ROLE %I WITH LOGIN PASSWORD %L', rolname, $2::text) AS command
       FROM pg_roles WHERE rolname = $1`,
      [role, password],
    );
    if (rows.length === 0) throw new Error(`Rôle ${role} absent : lancez d'abord « pnpm db:migrate ».`);

    // Un rôle créé dans la console Neon contourne les règles d'accès : le site ne doit jamais
    // s'en servir.
    const { rolsuper, rolbypassrls, rolcreaterole, rolcreatedb, command } = rows[0];
    if (rolsuper || rolbypassrls || rolcreaterole || rolcreatedb) {
      throw new Error(`Rôle ${role} trop puissant : il contourne les règles d'accès.`);
    }

    await pool.query(command);
    console.log(`${role} : connexion active, droits limités vérifiés`);
  }
} finally {
  await pool.end();
}
