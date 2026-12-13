-- Anclora Identity subjects are the canonical Advisor user IDs; they do not exist in the
-- legacy Supabase auth.users table, so the former foreign key blocks first sign-in.
-- Applied to production Neon on 2026-12-13 (billowing-bird-21062992) in a single
-- transaction; verified afterwards: no foreign key references the auth schema, all 14
-- foreign keys to public.users have no orphans, and the existing user rows are unchanged.
-- Idempotent. The policy rewrite block in 20261027_identity_data_api_cutover.sql was NOT
-- applied to production (its policies already use auth.uid(), which the Data API accepts).
ALTER TABLE IF EXISTS public.users DROP CONSTRAINT IF EXISTS users_id_fkey;
