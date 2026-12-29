-- Pet Desk Pro — accès bêta sans carte bancaire (préparé le 29/12/2026, NON APPLIQUÉ)
-- Projet : uouccgyeujtmbeeneuwq (celui appelé par site/assets/js/petdesk.js, fonction petdesk v15).
-- À appliquer UNIQUEMENT après l'OK de Marc, AVANT de déployer la nouvelle version de la fonction petdesk.
-- Additif et rejouable : ajoute 4 colonnes, ne modifie et ne supprime aucune ligne existante.
-- Les lignes actuelles gardent is_beta = false, donc leur comportement ne change pas.
--
-- Offre bêta (simplifiée par Marc le 29/12/2026) : 30 jours gratuits à partir de la PREMIÈRE connexion,
-- date de fin contrôlée côté serveur, révocation possible. Pas de prolongation.
--
-- Sécurité
--  * Le code bêta n'est jamais stocké en clair : seulement sha256(code) dans license_hash (comme les clés
--    Gumroad) + les 4 derniers caractères. 24 caractères base32 aléatoires = 120 bits, non devinable.
--  * Format du code : PDB-XXXXXX-XXXXXX-XXXXXX-XXXXXX (préfixe PDB- distinct des clés Gumroad et des sièges PDS-).
--  * RLS déjà actif sur petdesk_accounts, aucune policy anon/authenticated : rien n'est lisible depuis le navigateur.

alter table public.petdesk_accounts
  add column if not exists is_beta            boolean not null default false,
  add column if not exists beta_label         text check (beta_label is null or char_length(beta_label) <= 80),
  add column if not exists beta_activated_at  timestamptz,
  add column if not exists beta_revoked_at    timestamptz;

comment on column public.petdesk_accounts.is_beta is 'Beta access without Gumroad (30 days from first login). Never re-verified against Gumroad.';
comment on column public.petdesk_accounts.beta_label is 'Internal label of the invited pro (e.g. company name). Never returned to the browser.';
comment on column public.petdesk_accounts.beta_activated_at is 'First successful beta login; access_until = this + 30 days.';
comment on column public.petdesk_accounts.beta_revoked_at is 'Set by Marc to cut a beta access immediately.';

-- Un compte bêta n'a pas de produit Gumroad : marqueur fixe 'beta'.
-- Un compte bêta n'est jamais interne, et un compte bêta Agency (pro) n'est jamais en essai (contrainte existante).
alter table public.petdesk_accounts drop constraint if exists petdesk_accounts_beta_shape;
alter table public.petdesk_accounts add constraint petdesk_accounts_beta_shape
  check (not is_beta or (gumroad_product_id = 'beta' and not is_internal and beta_label is not null));

-- Un compte bêta pas encore activé n'a pas de date de fin ; une fois activé, il en a toujours une.
alter table public.petdesk_accounts drop constraint if exists petdesk_accounts_beta_until;
alter table public.petdesk_accounts add constraint petdesk_accounts_beta_until
  check (not is_beta or (beta_activated_at is null) = (access_until is null));

-- ---------------------------------------------------------------------------
-- Mode d'emploi SQL (à exécuter par Marc dans le SQL Editor Supabase, rôle postgres).
-- Le code en clair n'est JAMAIS écrit dans la base ni dans une requête : on n'insère que son sha256.
-- Générer le code et son empreinte hors base, par exemple sur la box :
--   python3 - <<'PY'
--   import secrets, hashlib
--   a = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
--   c = "PDB-" + "-".join("".join(secrets.choice(a) for _ in range(6)) for _ in range(4))
--   print("code (à transmettre au pro, ne pas conserver ailleurs) :", c)
--   print("sha256 :", hashlib.sha256(c.encode()).hexdigest(), " last4 :", c[-4:])
--   PY
--
-- 1) CRÉER un accès (remplacer <sha256>, <last4>, <libellé> ; plan 'starter' = Solo, 'pro' = Agency · Team)
-- insert into public.petdesk_accounts
--   (license_hash, license_last4, plan, gumroad_product_id, status, seats, is_beta, beta_label, session_nonce)
-- values ('<sha256>', '<last4>', 'starter', 'beta', 'active', 1, true, '<libellé>', null);
--   Agency · Team : plan 'pro', seats 5 (le pro peut alors créer jusqu'à 4 clés de siège d'équipe).
--
-- 2) LISTER les accès bêta (sans empreinte complète)
-- select beta_label, plan, right(license_hash, 8) as hash_tail, beta_activated_at, access_until, beta_revoked_at, status
--   from public.petdesk_accounts where is_beta order by created_at;
--
-- 3) COUPER un accès (révocation immédiate côté serveur ; la session ouverte tombe au prochain appel)
-- update public.petdesk_accounts
--    set beta_revoked_at = now(), status = 'ended', session_nonce = null, updated_at = now()
--  where is_beta and beta_label = '<libellé>';
-- update public.petdesk_seats set revoked_at = now(), session_nonce = null
--  where revoked_at is null and account_id in (select id from public.petdesk_accounts where is_beta and beta_label = '<libellé>');
--
-- 4) RÉTABLIR un accès coupé par erreur, seulement si les 30 jours ne sont pas écoulés
-- update public.petdesk_accounts set beta_revoked_at = null, status = 'active', updated_at = now()
--  where is_beta and beta_label = '<libellé>' and (access_until is null or access_until > now());
--
-- Les dossiers clients restent en base après la fin ou la révocation (rien n'est supprimé).
-- ---------------------------------------------------------------------------

-- Retour arrière (seulement si la bêta est abandonnée ; supprime les colonnes bêta) :
-- alter table public.petdesk_accounts drop constraint if exists petdesk_accounts_beta_shape;
-- alter table public.petdesk_accounts drop constraint if exists petdesk_accounts_beta_until;
-- alter table public.petdesk_accounts drop column if exists is_beta, drop column if exists beta_label,
--   drop column if exists beta_activated_at, drop column if exists beta_revoked_at;
