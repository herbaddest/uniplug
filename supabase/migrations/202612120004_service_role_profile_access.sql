BEGIN;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO service_role;

COMMIT;
