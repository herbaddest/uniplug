BEGIN;

DROP VIEW IF EXISTS public.public_profiles;

CREATE VIEW public.public_profiles AS
SELECT
    id,
    full_name,
    avatar_key,
    bio,
    rating,
    reviews_count,
    is_verified_seller,
    created_at
FROM public.profiles
WHERE is_suspended = false;

REVOKE ALL ON public.public_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_profiles TO anon, authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
