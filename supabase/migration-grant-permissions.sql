-- ====================================================================
-- MIGRATION: GRANT TABLE PERMISSIONS FOR PRODUCT PUBLISHING
-- ====================================================================
-- Run this in the Supabase SQL Editor if you already ran the main schema.
-- This fixes "permission denied for table products" on INSERT.
--
-- RLS policies control ROW-level access.
-- GRANTs control TABLE-level access. Both are required.

-- Profiles: users manage their own row
GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;
GRANT SELECT ON profiles TO anon;

-- Categories & Subcategories: public read
GRANT SELECT ON categories TO anon, authenticated;
GRANT SELECT ON subcategories TO anon, authenticated;

-- Products: authenticated users create/read/update/delete per RLS
GRANT SELECT, INSERT, UPDATE, DELETE ON products TO authenticated;
GRANT SELECT ON products TO anon;

-- Product images: per-product ownership via RLS
GRANT SELECT, INSERT, DELETE ON product_images TO authenticated;
GRANT SELECT ON product_images TO anon;

-- Conversations: buyer/seller participants only via RLS
GRANT SELECT, INSERT, UPDATE ON conversations TO authenticated;

-- Messages: conversation participants only via RLS
GRANT SELECT, INSERT, UPDATE ON messages TO authenticated;

-- Wishlist: own items only via RLS
GRANT SELECT, INSERT, DELETE ON wishlist TO authenticated;

-- Notifications: own items only via RLS
GRANT SELECT, INSERT, UPDATE ON notifications TO authenticated;

-- Reports: users submit, admins view via RLS
GRANT SELECT, INSERT, UPDATE ON reports TO authenticated;
GRANT SELECT, UPDATE ON reports TO service_role;

-- Blocked users: own items only via RLS
GRANT SELECT, INSERT, DELETE ON blocked_users TO authenticated;

-- Reviews: public read, insert via RLS
GRANT SELECT, INSERT ON reviews TO authenticated;
GRANT SELECT ON reviews TO anon;

-- Public seller view: contact info gated by opt-in flags
GRANT SELECT ON public_profiles TO anon, authenticated;

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
