BEGIN;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.rate_limits TO service_role;

COMMIT;
