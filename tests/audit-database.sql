-- Run after schema.sql and all migrations against a disposable PostgreSQL database.
BEGIN;
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated;
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
 ('00000000-0000-4000-8000-000000000001', 'seller@example.test', '{"full_name":"Seller","phone_number":"0712345678"}'),
 ('00000000-0000-4000-8000-000000000002', 'buyer@example.test', '{"full_name":"Buyer","phone_number":"0712345678"}'),
 ('00000000-0000-4000-8000-000000000003', 'admin@example.test', '{"full_name":"Admin","phone_number":"0712345678"}'),
 ('00000000-0000-4000-8000-000000000004', 'inactive@example.test', '{"full_name":"Inactive"}'),
 ('00000000-0000-4000-8000-000000000005', 'no-phone@example.test', '{"full_name":"No Phone"}');
UPDATE public.profiles SET is_admin = true WHERE id = '00000000-0000-4000-8000-000000000003';
UPDATE public.profiles SET is_suspended = true WHERE id = '00000000-0000-4000-8000-000000000004';
INSERT INTO public.products (id, seller_id, category_id, title, description, price, county, area)
SELECT '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', id,
       'Sample listing', 'A long enough description', 100, 'Nyeri', 'Town'
FROM public.categories WHERE type = 'product' LIMIT 1;
INSERT INTO public.conversations (id, product_id, buyer_id, seller_id)
VALUES ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
        '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
DO $$
DECLARE category uuid; result uuid;
BEGIN
 SELECT id INTO category FROM public.categories WHERE type = 'product' LIMIT 1;
 BEGIN
   INSERT INTO public.products (seller_id, category_id, title, description, price, county)
   VALUES (auth.uid(), category, 'Bypass', 'Bypass description', 1, 'Nyeri');
   RAISE EXCEPTION 'direct product insertion was allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
   INSERT INTO public.product_images (product_id, image_key) VALUES ('10000000-0000-4000-8000-000000000001', 'bad');
   RAISE EXCEPTION 'direct image insertion was allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 result := public.create_marketplace_listing(
   jsonb_build_object('category_id', category, 'title', 'Valid listing', 'description', 'A valid description here',
     'price', 100, 'county', 'Nyeri', 'area', 'Town', 'listing_type', 'product', 'show_contact_directly', true),
   ARRAY['listings/00000000-0000-4000-8000-000000000001/11111111-1111-4111-8111-111111111111.webp']);
 IF result IS NULL THEN RAISE EXCEPTION 'valid listing failed'; END IF;
 IF NOT (SELECT show_contact_directly FROM public.products WHERE id = result) THEN
   RAISE EXCEPTION 'listing contact opt-in was not saved';
 END IF;
 UPDATE public.products SET show_contact_directly = false WHERE id = result;
 IF (SELECT show_contact_directly FROM public.products WHERE id = result) THEN
   RAISE EXCEPTION 'seller could not turn contact opt-in off';
 END IF;
 BEGIN
   UPDATE public.products SET views_count = 999 WHERE id = result;
   RAISE EXCEPTION 'metric tampering was allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000005', true);
DO $$
DECLARE category uuid;
BEGIN
 SELECT id INTO category FROM public.categories WHERE type = 'product' LIMIT 1;
 BEGIN
   PERFORM public.create_marketplace_listing(
     jsonb_build_object('category_id', category, 'title', 'Valid listing', 'description', 'A valid description here',
       'price', 100, 'county', 'Nyeri', 'area', 'Town', 'listing_type', 'product'),
     ARRAY['listings/00000000-0000-4000-8000-000000000005/11111111-1111-4111-8111-111111111111.webp']);
   RAISE EXCEPTION 'listing without phone was allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
DO $$
BEGIN
 BEGIN
   INSERT INTO public.reviews (seller_id, reviewer_id, product_id, rating, comment)
   VALUES ('00000000-0000-4000-8000-000000000001', auth.uid(), NULL, 1, 'test');
   RAISE EXCEPTION 'null product review was allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 INSERT INTO public.reviews (seller_id, reviewer_id, product_id, rating, comment)
 VALUES ('00000000-0000-4000-8000-000000000001', auth.uid(), '10000000-0000-4000-8000-000000000001', 5, 'test');
 BEGIN
   INSERT INTO public.reviews (seller_id, reviewer_id, product_id, rating, comment)
   VALUES ('00000000-0000-4000-8000-000000000001', auth.uid(), '10000000-0000-4000-8000-000000000001', 1, 'repeat');
   RAISE EXCEPTION 'repeat review was allowed';
 EXCEPTION WHEN unique_violation THEN NULL; END;
 BEGIN
   PERFORM public.post_marketplace_announcement('Not an admin');
   RAISE EXCEPTION 'non-admin announcement was allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;

INSERT INTO public.blocked_users (user_id, blocked_user_id)
VALUES (auth.uid(), '00000000-0000-4000-8000-000000000001');
DO $$ BEGIN
 IF public.can_marketplace_chat(auth.uid(), '00000000-0000-4000-8000-000000000001') THEN
   RAISE EXCEPTION 'blocked chat was allowed';
 END IF;
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', true);
DO $$ BEGIN
 BEGIN
   UPDATE public.products SET show_contact_directly = true WHERE id = '10000000-0000-4000-8000-000000000001';
   RAISE EXCEPTION 'admin could change seller contact consent';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
DO $$ BEGIN
 IF public.post_marketplace_announcement('Test broadcast') <> 4 THEN
   RAISE EXCEPTION 'announcement did not reach active accounts';
 END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.notifications WHERE message = 'Test broadcast') <> 4 THEN
   RAISE EXCEPTION 'incorrect broadcast count';
 END IF;
END $$;
ROLLBACK;
