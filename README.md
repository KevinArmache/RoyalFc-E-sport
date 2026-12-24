# Royal FC & E-sport

Un site pour les deux équipes de Royal FC : le football en blanc et noir, l'e-sport en noir et jaune.
Tout le contenu se modifie depuis le dashboard, sans toucher au code.

En ligne : https://royal-fc-e-sport.vercel.app

## Ce qu'il contient

- **Le site public** : une page d'entrée partagée en deux, une histoire en 3D par équipe qui avance avec
  le défilement, et les sous-pages (effectif, calendrier, classement, palmarès, streams, actualités,
  galerie, recrutement, sponsors, contact).
- **Le dashboard** (`/admin`) : contenus, textes et images des pages, couleurs, menus, SEO, médiathèque,
  messages, candidatures et administrateurs. On enregistre un brouillon, on regarde l'aperçu, on publie.

## Technique

Next.js 16 en JavaScript, Tailwind CSS 4, Prisma 7 sur une base Neon, Better Auth, Vercel Blob pour les
images, Resend pour les e-mails, Three.js avec React Three Fiber, GSAP et Lenis.

Prisma reste en 7.10.1 : la version 8 demande TypeScript. Le site vise Chrome, Edge et Firefox 111,
Safari 15.4 et les versions suivantes (`browserslist` dans `package.json`).

## Installer

Il faut Node 22.15 ou plus récent, pnpm, une base [Neon](https://neon.tech) et un store Vercel Blob public.

1. `pnpm install`
2. Copier `.env.example` vers `.env.local` et remplir les valeurs. Chaque variable y est expliquée.
3. `pnpm db:migrate` crée les tables et les règles d'accès.
4. `pnpm db:roles` active les deux comptes de base de données du site.
5. `pnpm db:seed` crée le premier administrateur.
6. `pnpm db:examples`, facultatif, remplit le site avec un contenu provisoire marqué « Exemple ».
7. `pnpm dev`, puis http://localhost:3000

## Commandes

| Commande | Effet |
|---|---|
| `pnpm dev` | Site en développement |
| `pnpm build` puis `pnpm start` | Version de production, en local |
| `pnpm lint` | Contrôle du code |
| `pnpm test` | Tests, sur une base Postgres en mémoire : la vraie base n'est jamais touchée |
| `pnpm db:migrate` | Applique les migrations à la base de `DIRECT_URL` |
| `pnpm db:examples --images` | Renvoie seulement les images d'exemple refaites |

Sous Windows, `pnpm test` échoue si le terminal est ouvert dans `c:\` avec une minuscule : passer par
`cd C:\...`.

## Organisation

| Dossier | Contenu |
|---|---|
| `src/app/(site)` | Pages publiques |
| `src/app/(auth)`, `src/app/admin` | Connexion et dashboard |
| `src/cms` | Description des contenus : champs, validation, textes par défaut, exemples |
| `src/actions` | Server Actions |
| `src/components` | `ui` (shadcn), `site`, `story` (les chapitres), `team`, `esport`, `fx` (animations), `admin` |
| `src/three` | Scènes 3D |
| `src/assets` | Modèles compressés, matières et images de remplacement de la 3D |
| `assets` | Sources : Blender, logos, polices, images d'exemple |
| `prisma` | Schéma, migrations, données de départ |

Ajouter un type de contenu : une table dans `prisma/schema.prisma`, sa migration, puis sa description dans
`src/cms/collections.js`. Refaire un modèle 3D : voir [assets/3d/README.md](assets/3d/README.md).

## Droits d'accès

Il n'y a qu'un rôle, administrateur, donné sur invitation. L'inscription publique est fermée. Chaque
écriture est contrôlée trois fois : par la page, par la Server Action, puis par la base elle-même (RLS).

- `rfc_app`, le compte du site, est soumis à ces règles et ne voit pas les mots de passe.
- `rfc_auth` est réservé à Better Auth.
- `neondb_owner` contourne les règles. Il ne sert qu'aux migrations et aux données de départ, et le site
  refuse de démarrer avec lui.

## Mettre en ligne

Vercel publie la branche `main` à chaque envoi. Dans les réglages du projet, il faut :

| Variable | Valeur |
|---|---|
| `DATABASE_URL`, `AUTH_DATABASE_URL` | Les adresses « -pooler » de Neon |
| `BETTER_AUTH_SECRET` | Une clé différente de celle du développement |
| `BLOB_READ_WRITE_TOKEN`, `BLOB_STORE_ID` | Ajoutées par Vercel quand on relie le store |
| `NEXT_PUBLIC_APP_URL` | Le nom de domaine, avec `https://`. Sans elle, l'adresse Vercel du projet |
| `RESEND_API_KEY`, `EMAIL_FROM` | Facultatives : sans elles, le dashboard donne le lien d'invitation à copier |

`DIRECT_URL` et les variables `SEED_ADMIN_…` restent sur l'ordinateur de développement.

Les fonctions tournent à Cleveland (`cle1` dans `vercel.json`), à côté de la base Neon de l'Ohio. Si la base
change de région, changer aussi cette valeur.

Une migration s'applique à la main, avant de publier le code qui en a besoin.
