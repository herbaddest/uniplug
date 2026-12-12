BEGIN;

-- The old posting-form checkbox was not persisted. Do not guess consent for
-- existing listings; sellers can opt in on the edit page.
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS show_contact_directly boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.create_marketplace_listing(listing jsonb, photo_keys text[])
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    seller uuid := auth.uid();
    draft public.products%ROWTYPE;
    listing_id uuid;
BEGIN
    IF seller IS NULL OR NOT public.is_marketplace_active(seller) THEN
        RAISE EXCEPTION 'An active account is required to post a listing.' USING ERRCODE = '42501';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = seller AND NULLIF(btrim(phone_number), '') IS NOT NULL) THEN
        RAISE EXCEPTION 'Complete your profile with a phone number before posting a listing.' USING ERRCODE = '42501';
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

    SELECT * INTO draft FROM jsonb_populate_record(NULL::public.products, listing);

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
        area, county, brand, keywords, is_negotiable, service_pricing_type, working_hours, coverage_area, show_contact_directly
    ) VALUES (
        seller, draft.category_id, draft.subcategory_id, btrim(draft.title), btrim(draft.description),
        draft.price, draft.condition, draft.listing_type, btrim(draft.area), btrim(draft.county),
        draft.brand, COALESCE(draft.keywords, '{}'), COALESCE(draft.is_negotiable, false),
        draft.service_pricing_type, draft.working_hours, draft.coverage_area, COALESCE(draft.show_contact_directly, false)
    ) RETURNING id INTO listing_id;

    INSERT INTO public.product_images (product_id, image_key, display_order, is_primary)
    SELECT listing_id, photo.key, (photo.position - 1)::integer, photo.position = 1
    FROM unnest(photo_keys) WITH ORDINALITY AS photo(key, position);

    RETURN listing_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_marketplace_listing(jsonb, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_marketplace_listing(jsonb, text[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.protect_listing_contact_consent()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated')
     AND NEW.show_contact_directly IS DISTINCT FROM OLD.show_contact_directly
     AND auth.uid() IS DISTINCT FROM OLD.seller_id THEN
    RAISE EXCEPTION 'Only the seller can change listing contact consent.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_protect_listing_contact_consent ON public.products;
CREATE TRIGGER trg_protect_listing_contact_consent BEFORE UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.protect_listing_contact_consent();

NOTIFY pgrst, 'reload schema';
COMMIT;
