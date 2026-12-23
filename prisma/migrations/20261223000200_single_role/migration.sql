-- Un seul rôle : administrateur. Toute personne connectée au dashboard a les mêmes droits.
--
-- Remplace les rôles éditeur, admin et super admin de la migration précédente. Il ne reste que
-- deux cas : visiteur, ou administrateur (session valide d'un compte non suspendu).
-- Ce fichier réécrit toutes les règles du rôle rfc_app : il décrit à lui seul ses droits.

-- ---------------------------------------------------------------------------
-- Retrait des anciennes règles
-- ---------------------------------------------------------------------------

DO $$
DECLARE
  rule record;
BEGIN
  FOR rule IN
    SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public' AND 'rfc_app' = ANY (roles)
  LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', rule.policyname, rule.tablename);
  END LOOP;
END
$$;

DROP POLICY auth_member_insert ON public."user";
DROP TRIGGER guard_page_section ON public.page_section;
DROP FUNCTION app.guard_page_section();
DROP PROCEDURE app.protect_content(regclass);
DROP PROCEDURE app.protect_config(regclass);
-- Servait à montrer les noms aux éditeurs sans les adresses : un administrateur voit les deux.
DROP VIEW app.member_name;

CREATE OR REPLACE FUNCTION app.is_admin() RETURNS boolean
LANGUAGE sql STABLE SET search_path = ''
AS $$ SELECT app.actor_id() IS NOT NULL $$;

DROP FUNCTION app.is_editor();
DROP FUNCTION app.is_super_admin();
DROP FUNCTION app.actor_role();

ALTER TABLE public."user" DROP COLUMN "role";
ALTER TABLE public.invitation DROP COLUMN "role";
DROP TYPE public."Role";

-- ---------------------------------------------------------------------------
-- Contenus et configuration du site : un visiteur lit la version publiée, un administrateur
-- fait tout. À appeler aussi dans la migration de tout nouveau type de contenu :
--   CALL app.protect_content('public.ma_table');
-- ---------------------------------------------------------------------------

CREATE PROCEDURE app.protect_content(target regclass)
LANGUAGE plpgsql
AS $$
BEGIN
  EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', target);
  EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %s TO rfc_app', target);
  EXECUTE format(
    'CREATE POLICY public_read ON %s FOR SELECT TO rfc_app USING ("version" = ''PUBLISHED'')', target);
  EXECUTE format(
    'CREATE POLICY admin_all ON %s TO rfc_app
       USING ((SELECT app.is_admin())) WITH CHECK ((SELECT app.is_admin()))', target);
END
$$;
REVOKE ALL ON PROCEDURE app.protect_content(regclass) FROM PUBLIC;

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
CALL app.protect_content('public.page_section');
CALL app.protect_content('public.menu_item');
CALL app.protect_content('public.theme_palette');
CALL app.protect_content('public.page_seo');
CALL app.protect_content('public.site_settings');

-- ---------------------------------------------------------------------------
-- Médiathèque : un visiteur ne voit que les médias utilisés par un contenu publié.
-- ---------------------------------------------------------------------------

CREATE POLICY public_read ON public.media FOR SELECT TO rfc_app USING ("isPublic");
CREATE POLICY admin_all ON public.media TO rfc_app
  USING ((SELECT app.is_admin())) WITH CHECK ((SELECT app.is_admin()));

-- ---------------------------------------------------------------------------
-- Messages et candidatures : tout le monde écrit, seuls les administrateurs lisent.
-- ---------------------------------------------------------------------------

CREATE POLICY public_send ON public.contact_message FOR INSERT TO rfc_app
  WITH CHECK (status = 'NEW' AND "handledById" IS NULL);
CREATE POLICY admin_all ON public.contact_message TO rfc_app
  USING ((SELECT app.is_admin())) WITH CHECK ((SELECT app.is_admin()));

CREATE POLICY public_send ON public.application FOR INSERT TO rfc_app
  WITH CHECK (status = 'NEW' AND "handledById" IS NULL);
CREATE POLICY admin_all ON public.application TO rfc_app
  USING ((SELECT app.is_admin())) WITH CHECK ((SELECT app.is_admin()));

-- ---------------------------------------------------------------------------
-- Administrateurs et invitations
-- ---------------------------------------------------------------------------

CREATE POLICY admin_read ON public."user" FOR SELECT TO rfc_app
  USING ((SELECT app.is_admin()));
CREATE POLICY admin_update ON public."user" FOR UPDATE TO rfc_app
  USING ((SELECT app.is_admin())) WITH CHECK ((SELECT app.is_admin()));
CREATE POLICY admin_remove ON public."user" FOR DELETE TO rfc_app
  USING ((SELECT app.is_admin()) AND id <> (SELECT app.actor_id()));

CREATE POLICY admin_all ON public.invitation TO rfc_app
  USING ((SELECT app.is_admin())) WITH CHECK ((SELECT app.is_admin()));

-- Suspendre, réactiver ou retirer un compte : jamais le sien, il reste donc toujours un
-- administrateur. Le verrou fait passer ces changements un par un : deux administrateurs ne
-- peuvent pas se retirer l'un l'autre au même instant.
-- Nom et photo : chacun ne change que les siens.
CREATE OR REPLACE FUNCTION app.guard_member() RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF current_user = 'rfc_app' THEN
    IF TG_OP = 'DELETE' OR NEW.banned IS DISTINCT FROM OLD.banned THEN
      PERFORM pg_advisory_xact_lock(hashtext('rfc:members'));
      IF NOT app.is_admin() OR OLD.id = app.actor_id() THEN
        RAISE EXCEPTION 'Changement réservé à un autre administrateur' USING ERRCODE = '42501';
      END IF;
    END IF;
    IF TG_OP = 'UPDATE'
       AND (NEW.name, NEW.image) IS DISTINCT FROM (OLD.name, OLD.image)
       AND OLD.id IS DISTINCT FROM app.actor_id()
    THEN
      RAISE EXCEPTION 'Chacun ne change que son propre nom' USING ERRCODE = '42501';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END
$$;

-- Inscription publique impossible, même si elle était réactivée par erreur dans le code : un
-- compte ne peut naître que d'une invitation en cours.
CREATE POLICY auth_member_insert ON public."user" FOR INSERT TO rfc_auth
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.invitation i
    WHERE i.email = "user".email
      AND i."acceptedAt" IS NULL
      AND i."revokedAt" IS NULL
      AND i."expiresAt" > now()
  ));
