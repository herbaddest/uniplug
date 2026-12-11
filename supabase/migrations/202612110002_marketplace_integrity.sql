BEGIN;

ALTER TABLE public.profiles
  ALTER COLUMN allow_phone_calls SET DEFAULT false,
  ALTER COLUMN allow_whatsapp SET DEFAULT false;

-- The previous defaults did not distinguish consent from automatic sharing.
UPDATE public.profiles
SET allow_phone_calls = false, allow_whatsapp = false
WHERE allow_phone_calls OR allow_whatsapp;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, email, phone_number, whatsapp_number, terms_version)
    VALUES (
        NEW.id,
        COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(NEW.email, '@', 1)),
        NEW.email,
        NEW.raw_user_meta_data->>'phone_number',
        COALESCE(NEW.raw_user_meta_data->>'whatsapp_number', NEW.raw_user_meta_data->>'phone_number'),
        COALESCE(NEW.raw_user_meta_data->>'terms_version', '1.0')
    )
    ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;
    RETURN NEW;
END;
$$;

REVOKE INSERT ON public.profiles FROM PUBLIC, anon, authenticated;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;

REVOKE UPDATE ON public.reports FROM PUBLIC, anon, authenticated;
GRANT UPDATE (status, admin_notes, resolved_at) ON public.reports TO authenticated;

GRANT SELECT (image_key) ON public.product_images TO service_role;
GRANT SELECT (avatar_key) ON public.profiles TO service_role;
GRANT SELECT (image_key) ON public.messages TO service_role;

CREATE TABLE public.auth_email_requests (
    key_hash text PRIMARY KEY CHECK (key_hash ~ '^[a-f0-9]{64}$'),
    allowed_at timestamptz NOT NULL
);
ALTER TABLE public.auth_email_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.auth_email_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.auth_email_requests TO service_role;
CREATE INDEX idx_auth_email_requests_allowed_at ON public.auth_email_requests (allowed_at);

CREATE OR REPLACE FUNCTION public.reserve_auth_email_request(request_key text)
RETURNS boolean LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    DELETE FROM public.auth_email_requests WHERE key_hash IN (
        SELECT key_hash FROM public.auth_email_requests
        WHERE allowed_at < now() - interval '1 day'
        ORDER BY allowed_at LIMIT 32 FOR UPDATE SKIP LOCKED
    );

    INSERT INTO public.auth_email_requests (key_hash, allowed_at)
    VALUES (request_key, now() + interval '1 minute')
    ON CONFLICT (key_hash) DO UPDATE SET allowed_at = EXCLUDED.allowed_at
    WHERE public.auth_email_requests.allowed_at <= now();
    RETURN FOUND;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reserve_auth_email_request(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_auth_email_request(text) TO service_role;

CREATE OR REPLACE FUNCTION public.create_marketplace_listing(listing jsonb, photo_keys text[])
RETURNS uuid LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
    seller uuid := auth.uid();
    draft record;
    listing_id uuid;
BEGIN
    IF seller IS NULL OR NOT public.is_marketplace_active(seller) THEN
        RAISE EXCEPTION 'An active account is required to post a listing.' USING ERRCODE = '42501';
    END IF;
    IF photo_keys IS NULL OR cardinality(photo_keys) NOT BETWEEN 1 AND 5 THEN
        RAISE EXCEPTION 'Add between one and five photos.' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (
        SELECT 1 FROM unnest(photo_keys) AS photo(key)
        WHERE photo.key IS NULL OR photo.key !~ (
            '^listings/' || seller::text || '/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}[.]webp$'
        )
    ) OR cardinality(photo_keys) <> (SELECT count(DISTINCT key) FROM unnest(photo_keys) AS photo(key)) THEN
        RAISE EXCEPTION 'Listing photos must be separate uploads from your account.' USING ERRCODE = '22023';
    END IF;

    SELECT * INTO draft FROM jsonb_to_record(listing) AS fields (
        category_id uuid, subcategory_id uuid, title text, description text, price integer,
        condition text, listing_type text, area text, county text, brand text, keywords text[],
        is_negotiable boolean, service_pricing_type text, working_hours text, coverage_area text
    );

    IF NOT EXISTS (
        SELECT 1 FROM public.categories WHERE id = draft.category_id AND type = draft.listing_type
    ) OR (draft.subcategory_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.subcategories WHERE id = draft.subcategory_id AND category_id = draft.category_id
    )) THEN
        RAISE EXCEPTION 'Choose a category and subcategory for this listing type.' USING ERRCODE = '22023';
    END IF;

    IF char_length(btrim(COALESCE(draft.title, ''))) NOT BETWEEN 5 AND 100
       OR char_length(btrim(COALESCE(draft.description, ''))) NOT BETWEEN 15 AND 2000
       OR COALESCE(draft.price, 0) <= 0
       OR btrim(COALESCE(draft.county, '')) = ''
       OR btrim(COALESCE(draft.area, '')) = '' THEN
        RAISE EXCEPTION 'Enter a valid title, description, price, county, and area.' USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.products (
        seller_id, category_id, subcategory_id, title, description, price, condition, listing_type,
        area, county, brand, keywords, is_negotiable, service_pricing_type, working_hours, coverage_area
    ) VALUES (
        seller, draft.category_id, draft.subcategory_id, btrim(draft.title), btrim(draft.description),
        draft.price, draft.condition, draft.listing_type, btrim(draft.area), btrim(draft.county),
        draft.brand, COALESCE(draft.keywords, '{}'), COALESCE(draft.is_negotiable, false),
        draft.service_pricing_type, draft.working_hours, draft.coverage_area
    ) RETURNING id INTO listing_id;

    INSERT INTO public.product_images (product_id, image_key, display_order, is_primary)
    SELECT listing_id, photo.key, (photo.position - 1)::integer, photo.position = 1
    FROM unnest(photo_keys) WITH ORDINALITY AS photo(key, position);

    RETURN listing_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_marketplace_listing(jsonb, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_marketplace_listing(jsonb, text[]) TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
