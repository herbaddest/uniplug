BEGIN;

REVOKE INSERT, UPDATE, DELETE ON public.public_profiles FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND is_admin AND NOT is_suspended
    );
$$;

CREATE OR REPLACE FUNCTION public.is_marketplace_active(account_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = account_id AND NOT is_suspended);
$$;

CREATE OR REPLACE FUNCTION public.protect_profile_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    IF current_user IN ('anon', 'authenticated') THEN
        NEW.is_admin := OLD.is_admin;
        NEW.is_suspended := OLD.is_suspended;
        NEW.rating := OLD.rating;
        NEW.reviews_count := OLD.reviews_count;
        NEW.is_verified_seller := OLD.is_verified_seller;
        NEW.terms_accepted_at := OLD.terms_accepted_at;
        NEW.created_at := OLD.created_at;
    END IF;
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_fields BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_fields();

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated
WITH CHECK (
    auth.uid() = id AND NOT is_admin AND NOT is_suspended
    AND rating = 5.0 AND reviews_count = 0 AND is_verified_seller
);

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT TO authenticated
USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.set_marketplace_suspension(target_id uuid, suspended boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin permission required' USING ERRCODE = '42501';
    END IF;
    UPDATE public.profiles SET is_suspended = suspended WHERE id = target_id AND NOT is_admin;
    RETURN FOUND;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.set_marketplace_suspension(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_marketplace_suspension(uuid, boolean) TO authenticated;

DROP POLICY IF EXISTS "Anyone can view available products" ON public.products;
CREATE POLICY "Anyone can view available products" ON public.products FOR SELECT
USING (
    (availability = 'available' AND public.is_marketplace_active(seller_id))
    OR auth.uid() = seller_id OR public.is_admin()
);

DROP POLICY IF EXISTS "Authenticated users can create products" ON public.products;
CREATE POLICY "Authenticated users can create products" ON public.products FOR INSERT TO authenticated
WITH CHECK (auth.uid() = seller_id AND public.is_marketplace_active(seller_id) AND NOT is_featured);

DROP POLICY IF EXISTS "Sellers can update own products" ON public.products;
CREATE POLICY "Sellers can update own products" ON public.products FOR UPDATE TO authenticated
USING ((auth.uid() = seller_id AND public.is_marketplace_active(seller_id)) OR public.is_admin())
WITH CHECK ((auth.uid() = seller_id AND public.is_marketplace_active(seller_id)) OR public.is_admin());

DROP POLICY IF EXISTS "Sellers can delete own products" ON public.products;
CREATE POLICY "Sellers can delete own products" ON public.products FOR DELETE TO authenticated
USING (auth.uid() = seller_id OR public.is_admin());

CREATE OR REPLACE FUNCTION public.protect_product_moderation_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    IF NEW.seller_id IS DISTINCT FROM OLD.seller_id THEN
        RAISE EXCEPTION 'Listing ownership is immutable' USING ERRCODE = '42501';
    END IF;
    IF current_user IN ('anon', 'authenticated')
       AND NEW.is_featured IS DISTINCT FROM OLD.is_featured AND NOT public.is_admin() THEN
        RAISE EXCEPTION 'Admin permission required to feature a listing' USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_protect_product_moderation_fields ON public.products;
CREATE TRIGGER trg_protect_product_moderation_fields BEFORE UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.protect_product_moderation_fields();

CREATE OR REPLACE FUNCTION public.can_marketplace_chat(buyer uuid, seller uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT auth.uid() IN (buyer, seller)
        AND public.is_marketplace_active(buyer) AND public.is_marketplace_active(seller)
        AND NOT EXISTS (
            SELECT 1 FROM public.blocked_users
            WHERE (user_id = buyer AND blocked_user_id = seller)
               OR (user_id = seller AND blocked_user_id = buyer)
        );
$$;
REVOKE EXECUTE ON FUNCTION public.can_marketplace_chat(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_marketplace_chat(uuid, uuid) TO authenticated;

DROP POLICY IF EXISTS "Buyers can start conversations" ON public.conversations;
CREATE POLICY "Buyers can start conversations" ON public.conversations FOR INSERT TO authenticated
WITH CHECK (
    auth.uid() = buyer_id AND public.can_marketplace_chat(buyer_id, seller_id)
    AND EXISTS (
        SELECT 1 FROM public.products
        WHERE id = conversations.product_id AND seller_id = conversations.seller_id AND availability = 'available'
    )
);

DROP POLICY IF EXISTS "Participants can update conversations" ON public.conversations;

DROP POLICY IF EXISTS "Participants can send messages" ON public.messages;
CREATE POLICY "Participants can send messages" ON public.messages FOR INSERT TO authenticated
WITH CHECK (
    auth.uid() = sender_id AND EXISTS (
        SELECT 1 FROM public.conversations
        WHERE id = messages.conversation_id AND public.can_marketplace_chat(buyer_id, seller_id)
    )
);

CREATE OR REPLACE FUNCTION public.update_conversation_preview()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    UPDATE public.conversations
    SET last_message_at = NEW.created_at, last_message_preview = NEW.content
    WHERE id = NEW.conversation_id;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_update_conversation_preview ON public.messages;
CREATE TRIGGER trg_update_conversation_preview AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.update_conversation_preview();

DROP POLICY IF EXISTS "Users can submit reports" ON public.reports;
CREATE POLICY "Users can submit reports" ON public.reports FOR INSERT TO authenticated
WITH CHECK (auth.uid() = reporter_id AND status = 'pending' AND admin_notes IS NULL AND resolved_at IS NULL);

DROP POLICY IF EXISTS "Admins can view reports" ON public.reports;
CREATE POLICY "Admins can view reports" ON public.reports FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update reports" ON public.reports;
CREATE POLICY "Admins can update reports" ON public.reports FOR UPDATE TO authenticated
USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE INDEX IF NOT EXISTS idx_product_images_image_key ON public.product_images (image_key);
CREATE INDEX IF NOT EXISTS idx_profiles_avatar_key ON public.profiles (avatar_key) WHERE avatar_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_messages_image_key ON public.messages (image_key) WHERE image_key IS NOT NULL;

CREATE OR REPLACE FUNCTION public.find_unreferenced_r2_keys(object_keys text[])
RETURNS text[] LANGUAGE sql STABLE SET search_path = '' AS $$
    SELECT ARRAY(
        SELECT DISTINCT candidate.key FROM unnest(object_keys) AS candidate(key)
        WHERE NOT EXISTS (SELECT 1 FROM public.product_images WHERE image_key = candidate.key)
          AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE avatar_key = candidate.key)
          AND NOT EXISTS (SELECT 1 FROM public.messages WHERE image_key = candidate.key)
    );
$$;
REVOKE EXECUTE ON FUNCTION public.find_unreferenced_r2_keys(text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.find_unreferenced_r2_keys(text[]) TO service_role;

COMMIT;
