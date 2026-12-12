BEGIN;

CREATE TABLE IF NOT EXISTS public.rate_limits (
    key_hash text PRIMARY KEY,
    hits integer NOT NULL,
    reset_at timestamptz NOT NULL
);
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rate_limits FROM PUBLIC, anon, authenticated;
CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at ON public.rate_limits (reset_at);

CREATE OR REPLACE FUNCTION public.consume_rate_limit(bucket_key text, max_hits integer, window_seconds integer)
RETURNS boolean LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
    current_hits integer;
BEGIN
    DELETE FROM public.rate_limits WHERE key_hash IN (
        SELECT key_hash FROM public.rate_limits
        WHERE reset_at < now()
        ORDER BY reset_at LIMIT 32 FOR UPDATE SKIP LOCKED
    );

    INSERT INTO public.rate_limits AS limits (key_hash, hits, reset_at)
    VALUES (bucket_key, 1, now() + make_interval(secs => window_seconds))
    ON CONFLICT (key_hash) DO UPDATE SET
        hits = CASE WHEN limits.reset_at <= now() THEN 1 ELSE limits.hits + 1 END,
        reset_at = CASE WHEN limits.reset_at <= now() THEN EXCLUDED.reset_at ELSE limits.reset_at END
    RETURNING hits INTO current_hits;

    RETURN current_hits <= max_hits;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.consume_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(text, integer, integer) TO service_role;

COMMIT;
