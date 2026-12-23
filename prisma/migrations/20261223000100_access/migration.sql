-- Droits d'accès : rôles Postgres, contrôle de la session et politiques RLS.
--
-- Trois rôles se partagent la base :
--   neondb_owner  propriétaire, contourne les RLS : migrations et seed seulement ;
--   rfc_app       le site : soumis aux RLS, sans accès aux mots de passe ni aux sessions ;
--   rfc_auth      Better Auth : comptes, sessions et acceptation des invitations.
--
-- Le site transmet le jeton de session dans app.session_token au début de chaque transaction.
-- La base retrouve elle-même le membre et son rôle : une erreur dans le code du site ne donne
-- aucun droit.

-- ---------------------------------------------------------------------------
-- Rôles. Créés sans connexion possible : scripts/setup-db-roles.mjs pose les mots de passe.
-- ---------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rfc_app') THEN
    CREATE ROLE rfc_app NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rfc_auth') THEN
    CREATE ROLE rfc_auth NOLOGIN;
  END IF;
END
$$;

CREATE SCHEMA app;
GRANT USAGE ON SCHEMA public, app TO rfc_app, rfc_auth;

-- ---------------------------------------------------------------------------
-- Qui agit ? Session valide, non expirée, compte non suspendu. Sinon : visiteur (null).
-- ---------------------------------------------------------------------------

CREATE FUNCTION app.actor_id() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT u.id
  FROM public."session" s
  JOIN public."user" u ON u.id = s."userId"
  WHERE s.token = nullif(current_setting('app.session_token', true), '')
    AND s."expiresAt" > now()
    AND NOT u.banned
$$;

CREATE FUNCTION app.actor_role() RETURNS public."Role"
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT u.role FROM public."user" u WHERE u.id = app.actor_id()
$$;

CREATE FUNCTION app.is_editor() RETURNS boolean
LANGUAGE sql STABLE SET search_path = ''
AS $$ SELECT coalesce(app.actor_role() IN ('editor', 'admin', 'super_admin'), false) $$;

CREATE FUNCTION app.is_admin() RETURNS boolean
LANGUAGE sql STABLE SET search_path = ''
AS $$ SELECT coalesce(app.actor_role() IN ('admin', 'super_admin'), false) $$;

CREATE FUNCTION app.is_super_admin() RETURNS boolean
LANGUAGE sql STABLE SET search_path = ''
AS $$ SELECT coalesce(app.actor_role() = 'super_admin', false) $$;

-- ---------------------------------------------------------------------------
-- Contenus versionnés. À appeler aussi dans la migration de tout nouveau type de contenu :
--   CALL app.protect_content('public.ma_table');
-- ---------------------------------------------------------------------------

CREATE PROCEDURE app.protect_content(target regclass)
LANGUAGE plpgsql
AS $$
BEGIN
  EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', target);
  EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %s TO rfc_app', target);
  EXECUTE format(
    'CREATE POLICY content_read ON %s FOR SELECT TO rfc_app
       USING ("version" = ''PUBLISHED'' OR (SELECT app.is_editor()))', target);
  EXECUTE format(
    'CREATE POLICY content_insert ON %s FOR INSERT TO rfc_app
       WITH CHECK ((SELECT app.is_editor()))', target);
  EXECUTE format(
    'CREATE POLICY content_update ON %s FOR UPDATE TO rfc_app
       USING ((SELECT app.is_editor())) WITH CHECK ((SELECT app.is_editor()))', target);
  -- Dépublier retire la version en ligne, un éditeur le peut. Supprimer le brouillon fait
  -- disparaître le contenu : admins seulement.
  EXECUTE format(
    'CREATE POLICY content_delete ON %s FOR DELETE TO rfc_app
       USING ((SELECT app.is_admin()) OR ("version" = ''PUBLISHED'' AND (SELECT app.is_editor())))', target);
END
$$;

CALL app.protect_content('public.player');
CALL app.protect_content('public.staff_member');
CALL app.protect_content('public.match');
CALL app.protect_content('public.standing_row');
CALL app.protect_content('public.trophy');
CALL app.protect_content('public.game');
CALL app.protect_content('public.tournament');
CALL app.protect_content('public.stream');
CALL app.protect_content('public.clip');
CALL app.protect_content('public.article');
CALL app.protect_content('public.gallery_item');
CALL app.protect_content('public.recruitment_offer');
CALL app.protect_content('public.sponsor');

-- ---------------------------------------------------------------------------
-- Configuration du site : couleurs, menus, SEO, réglages. Écriture réservée aux admins.
-- ---------------------------------------------------------------------------

CREATE PROCEDURE app.protect_config(target regclass)
LANGUAGE plpgsql
AS $$
BEGIN
  EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', target);
  EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %s TO rfc_app', target);
  EXECUTE format(
    'CREATE POLICY config_read ON %s FOR SELECT TO rfc_app
       USING ("version" = ''PUBLISHED'' OR (SELECT app.is_editor()))', target);
  EXECUTE format(
    'CREATE POLICY config_insert ON %s FOR INSERT TO rfc_app
       WITH CHECK ((SELECT app.is_admin()))', target);
  EXECUTE format(
    'CREATE POLICY config_update ON %s FOR UPDATE TO rfc_app
       USING ((SELECT app.is_admin())) WITH CHECK ((SELECT app.is_admin()))', target);
  EXECUTE format(
    'CREATE POLICY config_delete ON %s FOR DELETE TO rfc_app
       USING ((SELECT app.is_admin()))', target);
END
$$;

CALL app.protect_config('public.menu_item');
CALL app.protect_config('public.theme_palette');
CALL app.protect_config('public.page_seo');
CALL app.protect_config('public.site_settings');

-- ---------------------------------------------------------------------------
-- Sections de page : un éditeur change les textes et les images, pas la structure.
-- ---------------------------------------------------------------------------

ALTER TABLE public.page_section ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.page_section TO rfc_app;

CREATE POLICY section_read ON public.page_section FOR SELECT TO rfc_app
  USING ("version" = 'PUBLISHED' OR (SELECT app.is_editor()));
CREATE POLICY section_insert ON public.page_section FOR INSERT TO rfc_app
  WITH CHECK ((SELECT app.is_admin()));
CREATE POLICY section_update ON public.page_section FOR UPDATE TO rfc_app
  USING ((SELECT app.is_editor())) WITH CHECK ((SELECT app.is_editor()));
CREATE POLICY section_delete ON public.page_section FOR DELETE TO rfc_app
  USING ((SELECT app.is_admin()));

-- Une politique RLS ne compare pas l'ancienne et la nouvelle ligne : ce déclencheur le fait.
CREATE FUNCTION app.guard_page_section() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF current_user = 'rfc_app'
     AND (NEW.page, NEW.type, NEW.position, NEW.visible)
         IS DISTINCT FROM (OLD.page, OLD.type, OLD.position, OLD.visible)
     AND NOT app.is_admin()
  THEN
    RAISE EXCEPTION 'Ordre et visibilité des sections réservés aux admins' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END
$$;

CREATE TRIGGER guard_page_section BEFORE UPDATE ON public.page_section
  FOR EACH ROW EXECUTE FUNCTION app.guard_page_section();

-- ---------------------------------------------------------------------------
-- Médiathèque : un visiteur ne voit que les médias utilisés par un contenu publié.
-- ---------------------------------------------------------------------------

ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media TO rfc_app;

CREATE POLICY media_read ON public.media FOR SELECT TO rfc_app
  USING ("isPublic" OR (SELECT app.is_editor()));
CREATE POLICY media_insert ON public.media FOR INSERT TO rfc_app
  WITH CHECK ((SELECT app.is_editor()) AND "uploadedById" = (SELECT app.actor_id()));
CREATE POLICY media_update ON public.media FOR UPDATE TO rfc_app
  USING ((SELECT app.is_editor())) WITH CHECK ((SELECT app.is_editor()));
CREATE POLICY media_delete ON public.media FOR DELETE TO rfc_app
  USING ((SELECT app.is_admin()));

-- ---------------------------------------------------------------------------
-- Messages et candidatures : tout le monde écrit, seuls les admins lisent.
-- ---------------------------------------------------------------------------

DO $$
DECLARE
  target text;
BEGIN
  FOREACH target IN ARRAY ARRAY['contact_message', 'application'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', target);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO rfc_app', target);
    EXECUTE format(
      'CREATE POLICY inbox_insert ON public.%I FOR INSERT TO rfc_app
         WITH CHECK (status = ''NEW'' AND "handledById" IS NULL)', target);
    EXECUTE format(
      'CREATE POLICY inbox_read ON public.%I FOR SELECT TO rfc_app
         USING ((SELECT app.is_admin()))', target);
    EXECUTE format(
      'CREATE POLICY inbox_update ON public.%I FOR UPDATE TO rfc_app
         USING ((SELECT app.is_admin())) WITH CHECK ((SELECT app.is_admin()))', target);
    EXECUTE format(
      'CREATE POLICY inbox_delete ON public.%I FOR DELETE TO rfc_app
         USING ((SELECT app.is_admin()))', target);
  END LOOP;
END
$$;

-- ---------------------------------------------------------------------------
-- Membres. Chacun lit sa fiche et change son nom ; le reste revient aux super admins.
-- ---------------------------------------------------------------------------

ALTER TABLE public."user" ENABLE ROW LEVEL SECURITY;
GRANT SELECT, DELETE ON public."user" TO rfc_app;
GRANT UPDATE (name, image, role, banned, "updatedAt") ON public."user" TO rfc_app;

CREATE POLICY member_read ON public."user" FOR SELECT TO rfc_app
  USING (id = (SELECT app.actor_id()) OR (SELECT app.is_super_admin()));
CREATE POLICY member_update ON public."user" FOR UPDATE TO rfc_app
  USING (id = (SELECT app.actor_id()) OR (SELECT app.is_super_admin()))
  WITH CHECK (id = (SELECT app.actor_id()) OR (SELECT app.is_super_admin()));
CREATE POLICY member_delete ON public."user" FOR DELETE TO rfc_app
  USING ((SELECT app.is_super_admin()) AND id <> (SELECT app.actor_id()));

-- Rôle, suspension et retrait : jamais sur soi-même, il reste donc toujours un super admin.
-- Le verrou fait passer ces changements un par un : deux super admins ne peuvent pas se
-- retirer l'un l'autre au même instant.
CREATE FUNCTION app.guard_member() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF current_user = 'rfc_app'
     AND (TG_OP = 'DELETE' OR (NEW.role, NEW.banned) IS DISTINCT FROM (OLD.role, OLD.banned))
  THEN
    PERFORM pg_advisory_xact_lock(hashtext('rfc:members'));
    IF NOT app.is_super_admin() OR OLD.id = app.actor_id() THEN
      RAISE EXCEPTION 'Changement réservé à un autre super admin' USING ERRCODE = '42501';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END
$$;

CREATE TRIGGER guard_member BEFORE UPDATE OR DELETE ON public."user"
  FOR EACH ROW EXECUTE FUNCTION app.guard_member();

-- Un compte suspendu est déconnecté partout.
CREATE FUNCTION app.close_sessions() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  DELETE FROM public."session" WHERE "userId" = NEW.id;
  RETURN NULL;
END
$$;

CREATE TRIGGER close_sessions AFTER UPDATE OF banned ON public."user"
  FOR EACH ROW WHEN (NEW.banned AND NOT OLD.banned) EXECUTE FUNCTION app.close_sessions();

-- Noms des membres pour « modifié par », sans exposer les adresses e-mail.
CREATE VIEW app.member_name AS
  SELECT u.id, u.name FROM public."user" u WHERE app.is_editor();
GRANT SELECT ON app.member_name TO rfc_app;

ALTER TABLE public.invitation ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON public.invitation TO rfc_app;
GRANT UPDATE ("revokedAt") ON public.invitation TO rfc_app;

CREATE POLICY invitation_read ON public.invitation FOR SELECT TO rfc_app
  USING ((SELECT app.is_super_admin()));
CREATE POLICY invitation_insert ON public.invitation FOR INSERT TO rfc_app
  WITH CHECK (
    (SELECT app.is_super_admin())
    AND "invitedById" = (SELECT app.actor_id())
    AND "acceptedAt" IS NULL
  );
CREATE POLICY invitation_update ON public.invitation FOR UPDATE TO rfc_app
  USING ((SELECT app.is_super_admin())) WITH CHECK ((SELECT app.is_super_admin()));
CREATE POLICY invitation_delete ON public.invitation FOR DELETE TO rfc_app
  USING ((SELECT app.is_super_admin()));

-- ---------------------------------------------------------------------------
-- Better Auth
-- ---------------------------------------------------------------------------

ALTER TABLE public."session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public."session", public.account, public.verification TO rfc_auth;
GRANT SELECT, INSERT ON public."user" TO rfc_auth;
-- Ni le rôle ni la suspension : Better Auth ne peut pas changer les droits d'un compte.
GRANT UPDATE (name, email, "emailVerified", image, "mustChangePassword", "updatedAt") ON public."user" TO rfc_auth;
GRANT SELECT ON public.invitation TO rfc_auth;
GRANT UPDATE ("acceptedAt") ON public.invitation TO rfc_auth;

CREATE POLICY auth_session ON public."session" TO rfc_auth USING (true) WITH CHECK (true);
CREATE POLICY auth_account ON public.account TO rfc_auth USING (true) WITH CHECK (true);
CREATE POLICY auth_verification ON public.verification TO rfc_auth USING (true) WITH CHECK (true);
CREATE POLICY auth_member_read ON public."user" FOR SELECT TO rfc_auth USING (true);
CREATE POLICY auth_member_update ON public."user" FOR UPDATE TO rfc_auth USING (true) WITH CHECK (true);
CREATE POLICY auth_invitation_read ON public.invitation FOR SELECT TO rfc_auth USING (true);
CREATE POLICY auth_invitation_accept ON public.invitation FOR UPDATE TO rfc_auth USING (true) WITH CHECK (true);

-- Inscription publique impossible, même si elle était réactivée par erreur dans le code : un
-- compte ne peut naître que d'une invitation en cours, avec le rôle prévu par celle-ci.
CREATE POLICY auth_member_insert ON public."user" FOR INSERT TO rfc_auth
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.invitation i
    WHERE i.email = "user".email
      AND i.role = "user".role
      AND i."acceptedAt" IS NULL
      AND i."revokedAt" IS NULL
      AND i."expiresAt" > now()
  ));

-- ---------------------------------------------------------------------------
-- Limite de tentatives. La table n'est accessible que par ces deux fonctions.
-- ---------------------------------------------------------------------------

ALTER TABLE public.rate_limit ENABLE ROW LEVEL SECURITY;

-- Compte une tentative en une seule requête : deux appels simultanés ne lisent pas le même
-- compteur. La fenêtre repart de zéro une fois passée.
CREATE FUNCTION app.consume_rate_limit(p_key text, p_max integer, p_window_seconds integer)
RETURNS TABLE (allowed boolean, retry_after_seconds integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  current_count integer;
  current_reset timestamptz;
BEGIN
  IF random() < 0.01 THEN
    DELETE FROM public.rate_limit WHERE "resetAt" < now();
  END IF;

  INSERT INTO public.rate_limit AS r ("key", "count", "resetAt")
  VALUES (p_key, 1, now() + make_interval(secs => p_window_seconds))
  ON CONFLICT ("key") DO UPDATE SET
    "count" = CASE WHEN r."resetAt" <= now() THEN 1 ELSE r."count" + 1 END,
    "resetAt" = CASE WHEN r."resetAt" <= now() THEN excluded."resetAt" ELSE r."resetAt" END
  RETURNING r."count", r."resetAt" INTO current_count, current_reset;

  RETURN QUERY SELECT
    current_count <= p_max,
    greatest(0, ceil(extract(epoch FROM current_reset - now())))::integer;
END
$$;

CREATE FUNCTION app.reset_rate_limit(p_key text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = ''
AS $$ DELETE FROM public.rate_limit WHERE "key" = p_key $$;

-- ---------------------------------------------------------------------------
-- Règles vérifiées par la base, quel que soit le code appelant
-- ---------------------------------------------------------------------------

ALTER TABLE public."user" ADD CONSTRAINT user_email_lowercase CHECK (email = lower(email));
ALTER TABLE public.invitation ADD CONSTRAINT invitation_email_lowercase CHECK (email = lower(email));
ALTER TABLE public.application ADD CONSTRAINT application_guardian CHECK (
  NOT "isMinor"
  OR (length(btrim(coalesce("guardianName", ''))) > 0 AND length(btrim(coalesce("guardianContact", ''))) > 0)
);
ALTER TABLE public.match ADD CONSTRAINT match_scores CHECK (
  coalesce("scoreFor", 0) >= 0 AND coalesce("scoreAgainst", 0) >= 0
);
ALTER TABLE public.tournament ADD CONSTRAINT tournament_dates CHECK ("endsAt" >= "startsAt");
ALTER TABLE public.site_settings ADD CONSTRAINT site_settings_single CHECK (id = 'site');

-- ---------------------------------------------------------------------------
-- Fonctions : rien n'est ouvert par défaut.
-- ---------------------------------------------------------------------------

REVOKE ALL ON ALL ROUTINES IN SCHEMA app FROM PUBLIC;
GRANT EXECUTE ON FUNCTION
  app.actor_id(), app.actor_role(), app.is_editor(), app.is_admin(), app.is_super_admin()
  TO rfc_app;
GRANT EXECUTE ON FUNCTION
  app.consume_rate_limit(text, integer, integer), app.reset_rate_limit(text)
  TO rfc_app, rfc_auth;
