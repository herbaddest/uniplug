BEGIN;

-- All product creation and photo insertion must go through the validated RPC.
REVOKE INSERT ON public.products, public.product_images FROM PUBLIC, anon, authenticated;
REVOKE DELETE ON public.product_images FROM PUBLIC, anon, authenticated;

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

REVOKE ALL ON FUNCTION public.create_marketplace_listing(jsonb, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_marketplace_listing(jsonb, text[]) TO authenticated;

-- Keep edited listings within the same basic integrity rules as new ones.
CREATE OR REPLACE FUNCTION public.validate_marketplace_product_update()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    IF NEW.title IS DISTINCT FROM OLD.title AND char_length(btrim(COALESCE(NEW.title, ''))) NOT BETWEEN 5 AND 100
       OR NEW.description IS DISTINCT FROM OLD.description AND char_length(btrim(COALESCE(NEW.description, ''))) NOT BETWEEN 15 AND 2000
       OR NEW.price IS DISTINCT FROM OLD.price AND NEW.price <= 0
       OR NEW.county IS DISTINCT FROM OLD.county AND btrim(COALESCE(NEW.county, '')) = ''
       OR NEW.area IS DISTINCT FROM OLD.area AND btrim(COALESCE(NEW.area, '')) = '' THEN
        RAISE EXCEPTION 'Enter a valid title, description, price, county, and area.' USING ERRCODE = '22023';
    END IF;
    IF (NEW.category_id, NEW.subcategory_id, NEW.listing_type) IS DISTINCT FROM (OLD.category_id, OLD.subcategory_id, OLD.listing_type)
       AND (NOT EXISTS (SELECT 1 FROM public.categories WHERE id = NEW.category_id AND type = NEW.listing_type)
         OR (NEW.subcategory_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.subcategories WHERE id = NEW.subcategory_id AND category_id = NEW.category_id))) THEN
        RAISE EXCEPTION 'Choose a category and subcategory for this listing type.' USING ERRCODE = '22023';
    END IF;
    IF current_user IN ('anon', 'authenticated') AND NOT public.is_admin()
       AND (NEW.views_count, NEW.enquiries_count, NEW.created_at) IS DISTINCT FROM (OLD.views_count, OLD.enquiries_count, OLD.created_at) THEN
        RAISE EXCEPTION 'Listing metrics cannot be edited.' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_validate_marketplace_product_update ON public.products;
CREATE TRIGGER trg_validate_marketplace_product_update BEFORE UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.validate_marketplace_product_update();

-- Reviews must be for the actual listing discussed, by its buyer; the existing
-- unique (reviewer_id, product_id) constraint prevents repeat reviews.
DROP POLICY IF EXISTS "Users who had a conversation with seller can review" ON public.reviews;
CREATE POLICY "Users who had a conversation with seller can review" ON public.reviews FOR INSERT TO authenticated
WITH CHECK (
    auth.uid() = reviewer_id AND product_id IS NOT NULL
    AND public.can_marketplace_chat(reviewer_id, seller_id)
    AND EXISTS (
        SELECT 1 FROM public.conversations c
        WHERE c.product_id = reviews.product_id AND c.buyer_id = reviewer_id AND c.seller_id = reviews.seller_id
    )
);

CREATE OR REPLACE FUNCTION public.post_marketplace_announcement(announcement text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE inserted integer;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin permission required' USING ERRCODE = '42501';
    END IF;
    IF char_length(btrim(COALESCE(announcement, ''))) NOT BETWEEN 1 AND 2000 THEN
        RAISE EXCEPTION 'Announcement must be between 1 and 2000 characters.' USING ERRCODE = '22023';
    END IF;
    INSERT INTO public.notifications (user_id, title, message, type)
    SELECT id, 'Official Campus Marketplace Announcement', btrim(announcement), 'announcement'
    FROM public.profiles WHERE NOT is_suspended;
    GET DIAGNOSTICS inserted = ROW_COUNT;
    RETURN inserted;
END;
$$;
REVOKE ALL ON FUNCTION public.post_marketplace_announcement(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.post_marketplace_announcement(text) TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
