-- Remove the former auth-schema foreign key. Identity UUIDs are the canonical user IDs;
-- the Neon Data API validates external JWTs (service key and Identity keys via the app JWKS).
-- Production received this change through 20261213_drop_legacy_users_auth_fk.sql.
ALTER TABLE IF EXISTS public.users DROP CONSTRAINT IF EXISTS users_id_fkey;

-- The previous policy-rewrite block was removed: it did not parse as written (unescaped quotes
-- inside the 'role' literal), its replacements did not change any expression, and the target
-- function auth.user_id() does not exist in production, whose 14 policies correctly use
-- auth.uid() (provided by the Data API). Do not rewrite policies without a new reviewed migration.
