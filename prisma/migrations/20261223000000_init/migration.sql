-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('super_admin', 'admin', 'editor');

-- CreateEnum
CREATE TYPE "MediaKind" AS ENUM ('IMAGE', 'VIDEO');

-- CreateEnum
CREATE TYPE "Team" AS ENUM ('FOOTBALL', 'ESPORT');

-- CreateEnum
CREATE TYPE "ContentVersion" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "MatchStatus" AS ENUM ('SCHEDULED', 'LIVE', 'FINISHED', 'POSTPONED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TournamentStatus" AS ENUM ('UPCOMING', 'ONGOING', 'FINISHED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "StreamPlatform" AS ENUM ('TWITCH', 'YOUTUBE', 'KICK', 'TIKTOK', 'FACEBOOK', 'OTHER');

-- CreateEnum
CREATE TYPE "SponsorTier" AS ENUM ('MAIN', 'OFFICIAL', 'PARTNER');

-- CreateEnum
CREATE TYPE "ThemeMode" AS ENUM ('LIGHT', 'DARK');

-- CreateEnum
CREATE TYPE "InboxStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'DONE');

-- CreateTable
CREATE TABLE "user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "role" "Role" NOT NULL DEFAULT 'editor',
    "banned" BOOLEAN NOT NULL DEFAULT false,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMPTZ(3),
    "refreshTokenExpiresAt" TIMESTAMPTZ(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invitation" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "acceptedAt" TIMESTAMPTZ(3),
    "revokedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "invitedById" TEXT,

    CONSTRAINT "invitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_limit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "rate_limit_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "media" (
    "id" TEXT NOT NULL,
    "kind" "MediaKind" NOT NULL,
    "url" TEXT NOT NULL,
    "pathname" TEXT NOT NULL,
    "alt" TEXT NOT NULL DEFAULT '',
    "width" INTEGER,
    "height" INTEGER,
    "size" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "posterUrl" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "uploadedById" TEXT,

    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "team" "Team" NOT NULL,
    "gameId" TEXT,
    "name" TEXT NOT NULL,
    "nickname" TEXT,
    "number" INTEGER,
    "role" TEXT,
    "photoId" TEXT,
    "bio" TEXT,
    "stats" JSONB NOT NULL DEFAULT '[]',
    "socials" JSONB NOT NULL DEFAULT '[]',
    "isCaptain" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "player_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "staff_member" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "team" "Team" NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "photoId" TEXT,
    "bio" TEXT,

    CONSTRAINT "staff_member_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "match" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "team" "Team" NOT NULL,
    "gameId" TEXT,
    "tournamentId" TEXT,
    "competition" TEXT,
    "season" TEXT,
    "round" TEXT,
    "startsAt" TIMESTAMPTZ(3),
    "venue" TEXT,
    "isHome" BOOLEAN NOT NULL DEFAULT true,
    "opponentName" TEXT NOT NULL,
    "opponentLogoId" TEXT,
    "status" "MatchStatus" NOT NULL DEFAULT 'SCHEDULED',
    "scoreFor" INTEGER,
    "scoreAgainst" INTEGER,
    "details" JSONB NOT NULL DEFAULT '[]',
    "summary" TEXT,

    CONSTRAINT "match_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "standing_row" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "competition" TEXT NOT NULL,
    "season" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "teamName" TEXT NOT NULL,
    "logoId" TEXT,
    "played" INTEGER NOT NULL DEFAULT 0,
    "won" INTEGER NOT NULL DEFAULT 0,
    "drawn" INTEGER NOT NULL DEFAULT 0,
    "lost" INTEGER NOT NULL DEFAULT 0,
    "goalsFor" INTEGER NOT NULL DEFAULT 0,
    "goalsAgainst" INTEGER NOT NULL DEFAULT 0,
    "points" INTEGER NOT NULL DEFAULT 0,
    "isClub" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "standing_row_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "trophy" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "team" "Team" NOT NULL,
    "title" TEXT NOT NULL,
    "season" TEXT,
    "result" TEXT,
    "description" TEXT,
    "imageId" TEXT,

    CONSTRAINT "trophy_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "game" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "coverId" TEXT,
    "description" TEXT,

    CONSTRAINT "game_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "tournament" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "gameId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "organizer" TEXT,
    "startsAt" TIMESTAMPTZ(3),
    "endsAt" TIMESTAMPTZ(3),
    "location" TEXT,
    "status" "TournamentStatus" NOT NULL DEFAULT 'UPCOMING',
    "result" TEXT,
    "url" TEXT,

    CONSTRAINT "tournament_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "stream" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "platform" "StreamPlatform" NOT NULL,
    "url" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "playerId" TEXT,
    "gameId" TEXT,
    "startsAt" TIMESTAMPTZ(3),
    "isLive" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "stream_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "clip" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "title" TEXT NOT NULL,
    "url" TEXT,
    "videoId" TEXT,
    "posterId" TEXT,
    "gameId" TEXT,
    "playerId" TEXT,

    CONSTRAINT "clip_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "article" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "team" "Team" NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL DEFAULT '',
    "body" JSONB NOT NULL DEFAULT '{}',
    "coverId" TEXT,
    "displayDate" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "seoTitle" TEXT,
    "seoDescription" TEXT,

    CONSTRAINT "article_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "gallery_item" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "team" "Team" NOT NULL,
    "mediaId" TEXT NOT NULL,
    "caption" TEXT,
    "takenAt" TIMESTAMPTZ(3),

    CONSTRAINT "gallery_item_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "recruitment_offer" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "team" "Team" NOT NULL,
    "gameId" TEXT,
    "title" TEXT NOT NULL,
    "role" TEXT,
    "description" TEXT,
    "requirements" TEXT,
    "closesAt" TIMESTAMPTZ(3),
    "isOpen" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "recruitment_offer_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "sponsor" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "team" "Team",
    "name" TEXT NOT NULL,
    "logoId" TEXT,
    "url" TEXT,
    "tier" "SponsorTier" NOT NULL DEFAULT 'PARTNER',

    CONSTRAINT "sponsor_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "page_section" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "page" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "content" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "page_section_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "menu_item" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "menu" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "href" TEXT NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "newTab" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "menu_item_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "theme_palette" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "team" "Team" NOT NULL,
    "mode" "ThemeMode" NOT NULL,
    "colors" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "theme_palette_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "page_seo" (
    "id" TEXT NOT NULL,
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "page" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "ogImageId" TEXT,
    "noindex" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "page_seo_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "site_settings" (
    "id" TEXT NOT NULL DEFAULT 'site',
    "version" "ContentVersion" NOT NULL DEFAULT 'DRAFT',
    "hasChanges" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isExample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "updatedById" TEXT,
    "publishedAt" TIMESTAMPTZ(3),
    "name" TEXT NOT NULL DEFAULT 'Royal FC & E-sport',
    "footballLogoId" TEXT,
    "footballLogoDarkId" TEXT,
    "esportLogoId" TEXT,
    "esportLogoLightId" TEXT,
    "contactEmail" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "socials" JSONB NOT NULL DEFAULT '[]',
    "labels" JSONB NOT NULL DEFAULT '{}',
    "timezone" TEXT NOT NULL DEFAULT 'Africa/Kinshasa',

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id","version")
);

-- CreateTable
CREATE TABLE "contact_message" (
    "id" TEXT NOT NULL,
    "team" "Team",
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" "InboxStatus" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "handledById" TEXT,

    CONSTRAINT "contact_message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application" (
    "id" TEXT NOT NULL,
    "team" "Team" NOT NULL,
    "offerTitle" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "role" TEXT,
    "message" TEXT NOT NULL,
    "links" JSONB NOT NULL DEFAULT '[]',
    "isMinor" BOOLEAN NOT NULL DEFAULT false,
    "guardianName" TEXT,
    "guardianContact" TEXT,
    "consentAt" TIMESTAMPTZ(3) NOT NULL,
    "status" "InboxStatus" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "handledById" TEXT,

    CONSTRAINT "application_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "session_token_key" ON "session"("token");

-- CreateIndex
CREATE INDEX "session_userId_idx" ON "session"("userId");

-- CreateIndex
CREATE INDEX "account_userId_idx" ON "account"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "account_providerId_accountId_key" ON "account"("providerId", "accountId");

-- CreateIndex
CREATE INDEX "verification_identifier_idx" ON "verification"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "invitation_tokenHash_key" ON "invitation"("tokenHash");

-- CreateIndex
CREATE INDEX "invitation_email_idx" ON "invitation"("email");

-- CreateIndex
CREATE INDEX "rate_limit_resetAt_idx" ON "rate_limit"("resetAt");

-- CreateIndex
CREATE UNIQUE INDEX "media_url_key" ON "media"("url");

-- CreateIndex
CREATE UNIQUE INDEX "media_pathname_key" ON "media"("pathname");

-- CreateIndex
CREATE INDEX "media_createdAt_idx" ON "media"("createdAt");

-- CreateIndex
CREATE INDEX "player_version_team_position_idx" ON "player"("version", "team", "position");

-- CreateIndex
CREATE INDEX "player_gameId_version_idx" ON "player"("gameId", "version");

-- CreateIndex
CREATE INDEX "player_photoId_idx" ON "player"("photoId");

-- CreateIndex
CREATE INDEX "staff_member_version_team_position_idx" ON "staff_member"("version", "team", "position");

-- CreateIndex
CREATE INDEX "staff_member_photoId_idx" ON "staff_member"("photoId");

-- CreateIndex
CREATE INDEX "match_version_team_startsAt_idx" ON "match"("version", "team", "startsAt");

-- CreateIndex
CREATE INDEX "match_gameId_version_idx" ON "match"("gameId", "version");

-- CreateIndex
CREATE INDEX "match_tournamentId_version_idx" ON "match"("tournamentId", "version");

-- CreateIndex
CREATE INDEX "match_opponentLogoId_idx" ON "match"("opponentLogoId");

-- CreateIndex
CREATE INDEX "standing_row_version_competition_season_rank_idx" ON "standing_row"("version", "competition", "season", "rank");

-- CreateIndex
CREATE INDEX "standing_row_logoId_idx" ON "standing_row"("logoId");

-- CreateIndex
CREATE INDEX "trophy_version_team_position_idx" ON "trophy"("version", "team", "position");

-- CreateIndex
CREATE INDEX "trophy_imageId_idx" ON "trophy"("imageId");

-- CreateIndex
CREATE INDEX "game_version_position_idx" ON "game"("version", "position");

-- CreateIndex
CREATE INDEX "game_coverId_idx" ON "game"("coverId");

-- CreateIndex
CREATE UNIQUE INDEX "game_version_slug_key" ON "game"("version", "slug");

-- CreateIndex
CREATE INDEX "tournament_version_startsAt_idx" ON "tournament"("version", "startsAt");

-- CreateIndex
CREATE INDEX "tournament_gameId_version_idx" ON "tournament"("gameId", "version");

-- CreateIndex
CREATE INDEX "stream_version_position_idx" ON "stream"("version", "position");

-- CreateIndex
CREATE INDEX "stream_playerId_version_idx" ON "stream"("playerId", "version");

-- CreateIndex
CREATE INDEX "stream_gameId_version_idx" ON "stream"("gameId", "version");

-- CreateIndex
CREATE INDEX "clip_version_position_idx" ON "clip"("version", "position");

-- CreateIndex
CREATE INDEX "clip_videoId_idx" ON "clip"("videoId");

-- CreateIndex
CREATE INDEX "clip_posterId_idx" ON "clip"("posterId");

-- CreateIndex
CREATE INDEX "clip_gameId_version_idx" ON "clip"("gameId", "version");

-- CreateIndex
CREATE INDEX "clip_playerId_version_idx" ON "clip"("playerId", "version");

-- CreateIndex
CREATE INDEX "article_version_team_displayDate_idx" ON "article"("version", "team", "displayDate");

-- CreateIndex
CREATE INDEX "article_coverId_idx" ON "article"("coverId");

-- CreateIndex
CREATE UNIQUE INDEX "article_version_team_slug_key" ON "article"("version", "team", "slug");

-- CreateIndex
CREATE INDEX "gallery_item_version_team_position_idx" ON "gallery_item"("version", "team", "position");

-- CreateIndex
CREATE INDEX "gallery_item_mediaId_idx" ON "gallery_item"("mediaId");

-- CreateIndex
CREATE INDEX "recruitment_offer_version_team_position_idx" ON "recruitment_offer"("version", "team", "position");

-- CreateIndex
CREATE INDEX "recruitment_offer_gameId_version_idx" ON "recruitment_offer"("gameId", "version");

-- CreateIndex
CREATE INDEX "sponsor_version_position_idx" ON "sponsor"("version", "position");

-- CreateIndex
CREATE INDEX "sponsor_logoId_idx" ON "sponsor"("logoId");

-- CreateIndex
CREATE INDEX "page_section_version_page_position_idx" ON "page_section"("version", "page", "position");

-- CreateIndex
CREATE INDEX "menu_item_version_menu_position_idx" ON "menu_item"("version", "menu", "position");

-- CreateIndex
CREATE UNIQUE INDEX "theme_palette_version_team_mode_key" ON "theme_palette"("version", "team", "mode");

-- CreateIndex
CREATE INDEX "page_seo_ogImageId_idx" ON "page_seo"("ogImageId");

-- CreateIndex
CREATE UNIQUE INDEX "page_seo_version_page_key" ON "page_seo"("version", "page");

-- CreateIndex
CREATE INDEX "contact_message_status_createdAt_idx" ON "contact_message"("status", "createdAt");

-- CreateIndex
CREATE INDEX "application_status_createdAt_idx" ON "application"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media" ADD CONSTRAINT "media_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player" ADD CONSTRAINT "player_gameId_version_fkey" FOREIGN KEY ("gameId", "version") REFERENCES "game"("id", "version") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "player" ADD CONSTRAINT "player_photoId_fkey" FOREIGN KEY ("photoId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_member" ADD CONSTRAINT "staff_member_photoId_fkey" FOREIGN KEY ("photoId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match" ADD CONSTRAINT "match_gameId_version_fkey" FOREIGN KEY ("gameId", "version") REFERENCES "game"("id", "version") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "match" ADD CONSTRAINT "match_tournamentId_version_fkey" FOREIGN KEY ("tournamentId", "version") REFERENCES "tournament"("id", "version") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "match" ADD CONSTRAINT "match_opponentLogoId_fkey" FOREIGN KEY ("opponentLogoId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "standing_row" ADD CONSTRAINT "standing_row_logoId_fkey" FOREIGN KEY ("logoId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trophy" ADD CONSTRAINT "trophy_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game" ADD CONSTRAINT "game_coverId_fkey" FOREIGN KEY ("coverId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tournament" ADD CONSTRAINT "tournament_gameId_version_fkey" FOREIGN KEY ("gameId", "version") REFERENCES "game"("id", "version") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "stream" ADD CONSTRAINT "stream_playerId_version_fkey" FOREIGN KEY ("playerId", "version") REFERENCES "player"("id", "version") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "stream" ADD CONSTRAINT "stream_gameId_version_fkey" FOREIGN KEY ("gameId", "version") REFERENCES "game"("id", "version") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "clip" ADD CONSTRAINT "clip_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clip" ADD CONSTRAINT "clip_posterId_fkey" FOREIGN KEY ("posterId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clip" ADD CONSTRAINT "clip_gameId_version_fkey" FOREIGN KEY ("gameId", "version") REFERENCES "game"("id", "version") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "clip" ADD CONSTRAINT "clip_playerId_version_fkey" FOREIGN KEY ("playerId", "version") REFERENCES "player"("id", "version") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "article" ADD CONSTRAINT "article_coverId_fkey" FOREIGN KEY ("coverId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gallery_item" ADD CONSTRAINT "gallery_item_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recruitment_offer" ADD CONSTRAINT "recruitment_offer_gameId_version_fkey" FOREIGN KEY ("gameId", "version") REFERENCES "game"("id", "version") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "sponsor" ADD CONSTRAINT "sponsor_logoId_fkey" FOREIGN KEY ("logoId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "page_seo" ADD CONSTRAINT "page_seo_ogImageId_fkey" FOREIGN KEY ("ogImageId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_footballLogoId_fkey" FOREIGN KEY ("footballLogoId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_footballLogoDarkId_fkey" FOREIGN KEY ("footballLogoDarkId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_esportLogoId_fkey" FOREIGN KEY ("esportLogoId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_esportLogoLightId_fkey" FOREIGN KEY ("esportLogoLightId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_message" ADD CONSTRAINT "contact_message_handledById_fkey" FOREIGN KEY ("handledById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application" ADD CONSTRAINT "application_handledById_fkey" FOREIGN KEY ("handledById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

