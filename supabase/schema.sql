-- ====================================================================
-- UNIPLUG KENYA MARKETPLACE - SUPABASE POSTGRESQL SCHEMA
-- ====================================================================

BEGIN;

SET LOCAL search_path = public, extensions;

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";


-- ====================================================================
-- 3. TABLES
-- ====================================================================

-- PROFILES (Users)
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone_number TEXT,
    whatsapp_number TEXT,
    allow_whatsapp BOOLEAN NOT NULL DEFAULT true,
    allow_phone_calls BOOLEAN NOT NULL DEFAULT true,
    avatar_key TEXT,
    bio TEXT,
    terms_accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    terms_version TEXT NOT NULL DEFAULT '1.0',
    is_verified_seller BOOLEAN NOT NULL DEFAULT true,
    rating NUMERIC(3,1) NOT NULL DEFAULT 5.0,
    reviews_count INTEGER NOT NULL DEFAULT 0,
    is_suspended BOOLEAN NOT NULL DEFAULT false,
    is_admin BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CATEGORIES
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    icon TEXT NOT NULL,
    description TEXT,
    display_order INT NOT NULL DEFAULT 0,
    type TEXT NOT NULL DEFAULT 'product' CHECK (type IN ('product', 'service')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- SUBCATEGORIES
CREATE TABLE subcategories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(category_id, slug)
);

-- PRODUCTS & SERVICES
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    subcategory_id UUID REFERENCES subcategories(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    price INTEGER NOT NULL CHECK (price >= 0),
    condition TEXT CHECK (condition IN ('Brand New', 'Like New', 'Good', 'Fair', 'Refurbished')),
    availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'sold', 'unavailable')),
    listing_type TEXT NOT NULL DEFAULT 'product' CHECK (listing_type IN ('product', 'service')),
    area TEXT,
    county TEXT NOT NULL,
    brand TEXT,
    keywords TEXT[] DEFAULT '{}',
    views_count INTEGER NOT NULL DEFAULT 0,
    enquiries_count INTEGER NOT NULL DEFAULT 0,
    is_featured BOOLEAN NOT NULL DEFAULT false,
    is_negotiable BOOLEAN NOT NULL DEFAULT false,
    service_pricing_type TEXT CHECK (service_pricing_type IN ('starting_at', 'fixed', 'hourly', 'quote')),
    working_hours TEXT,
    coverage_area TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PRODUCT IMAGES (Stored in Cloudflare R2; image_key references R2 object)
CREATE TABLE product_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    image_key TEXT NOT NULL,
    display_order INT NOT NULL DEFAULT 0,
    is_primary BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CONVERSATIONS (1-to-1 buyer-seller chat)
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    buyer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_message_preview TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_buyer_seller_product UNIQUE(product_id, buyer_id, seller_id),
    CONSTRAINT no_self_conversation CHECK (buyer_id != seller_id)
);

-- MESSAGES
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    image_key TEXT,
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- WISHLIST
CREATE TABLE wishlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, product_id)
);

-- NOTIFICATIONS
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link TEXT,
    type TEXT NOT NULL CHECK (type IN ('message', 'enquiry', 'listing_status', 'announcement', 'moderation')),
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- REPORTS (Safety & Moderation)
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    reported_type TEXT NOT NULL CHECK (reported_type IN ('product', 'user', 'conversation')),
    target_id UUID NOT NULL,
    reason TEXT NOT NULL,
    details TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'dismissed', 'action_taken')),
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- BLOCKED USERS
CREATE TABLE blocked_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    blocked_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, blocked_user_id),
    CONSTRAINT no_self_block CHECK (user_id != blocked_user_id)
);

-- REVIEWS (Only from users who had a conversation with that seller; never on themselves)
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT no_self_review CHECK (seller_id != reviewer_id),
    UNIQUE(reviewer_id, product_id)
);

-- ====================================================================
-- 4. PUBLIC SELLER VIEW (Safe contact number exposure)
-- ====================================================================
-- Phone and WhatsApp are exposed only if seller opted in (allow_phone_calls / allow_whatsapp).
-- Email is never publicly readable in the seller view.
CREATE OR REPLACE VIEW public_profiles AS
SELECT
    id,
    full_name,
    avatar_key,
    bio,
    rating,
    reviews_count,
    is_verified_seller,
    created_at,
    CASE WHEN allow_whatsapp = true THEN whatsapp_number ELSE NULL END AS whatsapp_number,
    CASE WHEN allow_phone_calls = true THEN phone_number ELSE NULL END AS phone_number,
    allow_whatsapp,
    allow_phone_calls
FROM profiles
WHERE is_suspended = false;

GRANT SELECT ON public_profiles TO anon, authenticated;

-- ====================================================================
-- 5. INDEXES
-- ====================================================================
-- Products indexes
CREATE INDEX idx_products_created_at ON products(created_at DESC);
CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_county ON products(county);
CREATE INDEX idx_products_availability ON products(availability);
CREATE INDEX idx_products_seller_id ON products(seller_id);

-- Conversations indexes
CREATE INDEX idx_conversations_buyer_id ON conversations(buyer_id);
CREATE INDEX idx_conversations_seller_id ON conversations(seller_id);

-- Messages indexes
CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_created_at ON messages(created_at ASC);

-- Other indexes
CREATE INDEX idx_product_images_product_id ON product_images(product_id);
CREATE INDEX idx_reviews_seller_id ON reviews(seller_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_wishlist_user_id ON wishlist(user_id);

-- ====================================================================
-- 6. TRIGGERS & FUNCTIONS
-- ====================================================================

-- Automatically create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (
        id,
        full_name,
        email,
        phone_number,
        whatsapp_number,
        allow_whatsapp,
        allow_phone_calls,
        terms_accepted_at,
        terms_version
    )
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.email,
        NEW.raw_user_meta_data->>'phone_number',
        COALESCE(NEW.raw_user_meta_data->>'whatsapp_number', NEW.raw_user_meta_data->>'phone_number'),
        COALESCE((NEW.raw_user_meta_data->>'allow_whatsapp')::boolean, true),
        COALESCE((NEW.raw_user_meta_data->>'allow_phone_calls')::boolean, true),
        NOW(),
        COALESCE(NEW.raw_user_meta_data->>'terms_version', '1.0')
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Prevent users from modifying is_admin, is_suspended, rating, reviews_count
CREATE OR REPLACE FUNCTION public.protect_profile_fields()
RETURNS TRIGGER AS $$
BEGIN
    IF (auth.jwt() ->> 'role') != 'service_role' THEN
        NEW.is_admin := OLD.is_admin;
        NEW.is_suspended := OLD.is_suspended;
        NEW.rating := OLD.rating;
        NEW.reviews_count := OLD.reviews_count;
    END IF;
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_profile_fields ON profiles;
CREATE TRIGGER trg_protect_profile_fields
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION public.protect_profile_fields();

-- Update seller rating on review insertion
CREATE OR REPLACE FUNCTION public.update_seller_rating()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE profiles
    SET
        rating = (SELECT ROUND(AVG(rating)::numeric, 1) FROM reviews WHERE seller_id = NEW.seller_id),
        reviews_count = (SELECT COUNT(*) FROM reviews WHERE seller_id = NEW.seller_id),
        updated_at = NOW()
    WHERE id = NEW.seller_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_update_seller_rating ON reviews;
CREATE TRIGGER trg_update_seller_rating
    AFTER INSERT OR UPDATE ON reviews
    FOR EACH ROW EXECUTE FUNCTION public.update_seller_rating();

-- Increment product views safely
CREATE OR REPLACE FUNCTION public.increment_product_views(p_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE products
    SET views_count = views_count + 1
    WHERE id = p_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ====================================================================
-- 7. ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE subcategories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocked_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- 1. PROFILES POLICIES
-- Users can read their own full profile (with email and private settings)
CREATE POLICY "Users can view own full profile"
ON profiles FOR SELECT
USING (auth.uid() = id);

-- Users can insert their own profile
CREATE POLICY "Users can insert own profile"
ON profiles FOR INSERT
WITH CHECK (auth.uid() = id);

-- Users can update only their own profile
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
USING (auth.uid() = id);

-- 2. CATEGORIES POLICIES (Public read-only)
CREATE POLICY "Anyone can view categories"
ON categories FOR SELECT
USING (true);

-- 3. SUBCATEGORIES POLICIES (Public read-only)
CREATE POLICY "Anyone can view subcategories"
ON subcategories FOR SELECT
USING (true);

-- 4. PRODUCTS POLICIES
-- Public can view available listings; sellers can view their own listings regardless of status
CREATE POLICY "Anyone can view available products"
ON products FOR SELECT
USING (availability = 'available' OR auth.uid() = seller_id);

-- Sellers can create listings
CREATE POLICY "Authenticated users can create products"
ON products FOR INSERT
WITH CHECK (auth.uid() = seller_id);

-- Sellers can update their own listings
CREATE POLICY "Sellers can update own products"
ON products FOR UPDATE
USING (auth.uid() = seller_id);

-- Sellers can delete their own listings
CREATE POLICY "Sellers can delete own products"
ON products FOR DELETE
USING (auth.uid() = seller_id);

-- 5. PRODUCT IMAGES POLICIES
CREATE POLICY "Anyone can view product images"
ON product_images FOR SELECT
USING (true);

CREATE POLICY "Product owners can insert product images"
ON product_images FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM products
        WHERE products.id = product_images.product_id
          AND products.seller_id = auth.uid()
    )
);

CREATE POLICY "Product owners can delete product images"
ON product_images FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM products
        WHERE products.id = product_images.product_id
          AND products.seller_id = auth.uid()
    )
);

-- 6. CONVERSATIONS POLICIES (Visible only to the two participants)
CREATE POLICY "Participants can view conversations"
ON conversations FOR SELECT
USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

CREATE POLICY "Buyers can start conversations"
ON conversations FOR INSERT
WITH CHECK (auth.uid() = buyer_id AND buyer_id != seller_id);

CREATE POLICY "Participants can update conversations"
ON conversations FOR UPDATE
USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

-- 7. MESSAGES POLICIES (Visible only to the two participants)
CREATE POLICY "Participants can view messages"
ON messages FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM conversations c
        WHERE c.id = messages.conversation_id
          AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
);

CREATE POLICY "Participants can send messages"
ON messages FOR INSERT
WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
        SELECT 1 FROM conversations c
        WHERE c.id = messages.conversation_id
          AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
);

-- 8. WISHLIST POLICIES
CREATE POLICY "Users can view own wishlist"
ON wishlist FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own wishlist"
ON wishlist FOR ALL
USING (auth.uid() = user_id);

-- 9. NOTIFICATIONS POLICIES
CREATE POLICY "Users can view own notifications"
ON notifications FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
ON notifications FOR UPDATE
USING (auth.uid() = user_id);

-- 10. REPORTS POLICIES
CREATE POLICY "Users can submit reports"
ON reports FOR INSERT
WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Admins can view reports"
ON reports FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid() AND profiles.is_admin = true
    )
);

-- 11. BLOCKED USERS POLICIES
CREATE POLICY "Users can view own blocked users"
ON blocked_users FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own blocked users"
ON blocked_users FOR ALL
USING (auth.uid() = user_id);

-- 12. REVIEWS POLICIES
-- Reviews are publicly readable
CREATE POLICY "Anyone can view reviews"
ON reviews FOR SELECT
USING (true);

-- Reviews can only be left by a user who had a conversation with that seller, never on themselves
CREATE POLICY "Users who had a conversation with seller can review"
ON reviews FOR INSERT
WITH CHECK (
    auth.uid() = reviewer_id
    AND reviewer_id != seller_id
    AND EXISTS (
        SELECT 1 FROM conversations c
        WHERE (c.buyer_id = auth.uid() AND c.seller_id = reviews.seller_id)
           OR (c.seller_id = auth.uid() AND c.buyer_id = reviews.seller_id)
    )
);

-- ====================================================================
-- 8. SEED CATEGORIES AND SUBCATEGORIES ONLY (No users, listings or chats)
-- ====================================================================
INSERT INTO categories (id, name, slug, icon, description, display_order, type) VALUES
('c1000000-0000-0000-0000-000000000001', 'Phones & Accessories', 'phones-accessories', 'Smartphone', 'Smartphones, cases, power banks, chargers & earbuds', 1, 'product'),
('c1000000-0000-0000-0000-000000000002', 'Laptops & Technology', 'laptops-technology', 'Laptop', 'Laptops, keyboards, monitors, hard drives & accessories', 2, 'product'),
('c1000000-0000-0000-0000-000000000003', 'Books & Stationery', 'books-stationery', 'BookOpen', 'Course textbooks, past papers, drawing sets & novels', 3, 'product'),
('c1000000-0000-0000-0000-000000000004', 'Clothes & Shoes', 'clothes-shoes', 'Shirt', 'Hoodies, jackets, sneakers, casual wear, thrift & bags', 4, 'product'),
('c1000000-0000-0000-0000-000000000005', 'Room Essentials', 'room-essentials', 'Home', 'Mattresses, kettles, hotplates, laundry baskets & bedding', 5, 'product'),
('c1000000-0000-0000-0000-000000000006', 'Furniture', 'furniture', 'Armchair', 'Study desks, ergonomic study chairs, bookshelves & shoe racks', 6, 'product'),
('c1000000-0000-0000-0000-000000000007', 'Electronics', 'electronics', 'Tv', 'Bluetooth speakers, small TVs, irons, extension cords & gaming', 7, 'product'),
('c1000000-0000-0000-0000-000000000008', 'Other Items', 'other-items', 'Package', 'Bicycles, gym gear, lab coats, instruments & tools', 8, 'product'),
('e1000000-0000-0000-0000-000000000001', 'Hair, Braids & Barber', 'hair-braids-barber', 'Scissors', 'Knotless braids, dreadlocks, hair cuts, styling & barber services', 9, 'service'),
('e1000000-0000-0000-0000-000000000002', 'Makeup, Nails & Lashes', 'makeup-nails-lashes', 'Sparkles', 'Event makeup, gel nails, acrylics, lash extensions & manicures', 10, 'service'),
('e1000000-0000-0000-0000-000000000003', 'Photography & Media', 'photography-media', 'Camera', 'Portraits, graduation shoots, event video & product photography', 11, 'service'),
('e1000000-0000-0000-0000-000000000004', 'Tech & Device Repair', 'tech-repairs', 'Wrench', 'Laptop screens, OS installation, phone repairs & hardware servicing', 12, 'service'),
('e1000000-0000-0000-0000-000000000005', 'Tutoring & Academic', 'tutoring-academic', 'GraduationCap', 'Math, calculus, programming, revision coaching & writing assistance', 13, 'service'),
('e1000000-0000-0000-0000-000000000006', 'Graphic Design & Print', 'design-printing', 'Paintbrush', 'Logos, flyers, poster design, hoodie printing & custom merchandise', 14, 'service')
ON CONFLICT (id) DO NOTHING;

INSERT INTO subcategories (id, category_id, name, slug, display_order) VALUES
('d1000000-0000-0000-0000-000001000001', 'c1000000-0000-0000-0000-000000000001', 'Smartphones', 'smartphones', 1),
('d1000000-0000-0000-0000-000001000002', 'c1000000-0000-0000-0000-000000000001', 'Phone Cases & Covers', 'cases-covers', 2),
('d1000000-0000-0000-0000-000001000003', 'c1000000-0000-0000-0000-000000000001', 'Chargers & Cables', 'chargers-cables', 3),
('d1000000-0000-0000-0000-000001000004', 'c1000000-0000-0000-0000-000000000001', 'Earphones & Headsets', 'earphones-headsets', 4),
('d1000000-0000-0000-0000-000001000005', 'c1000000-0000-0000-0000-000000000001', 'Power Banks', 'power-banks', 5),
('d1000000-0000-0000-0000-000002000001', 'c1000000-0000-0000-0000-000000000002', 'Laptops & MacBooks', 'laptops-macbooks', 1),
('d1000000-0000-0000-0000-000002000002', 'c1000000-0000-0000-0000-000000000002', 'Monitors & Displays', 'monitors-displays', 2),
('d1000000-0000-0000-0000-000002000003', 'c1000000-0000-0000-0000-000000000002', 'Keyboards & Mice', 'keyboards-mice', 3),
('d1000000-0000-0000-0000-000002000004', 'c1000000-0000-0000-0000-000000000002', 'Storage & Flash Drives', 'storage-drives', 4),
('d1000000-0000-0000-0000-000002000005', 'c1000000-0000-0000-0000-000000000002', 'Laptop Bags & Sleeves', 'laptop-bags', 5),
('d1000000-0000-0000-0000-000003000001', 'c1000000-0000-0000-0000-000000000003', 'Course Textbooks', 'course-textbooks', 1),
('d1000000-0000-0000-0000-000003000002', 'c1000000-0000-0000-0000-000000000003', 'Past Papers & Notes', 'past-papers-notes', 2),
('d1000000-0000-0000-0000-000003000003', 'c1000000-0000-0000-0000-000000000003', 'Novels & Literature', 'novels-literature', 3),
('d1000000-0000-0000-0000-000003000004', 'c1000000-0000-0000-0000-000000000003', 'Scientific Calculators & Tools', 'calculators-tools', 4),
('d1000000-0000-0000-0000-000004000001', 'c1000000-0000-0000-0000-000000000004', 'Hoodies & Jackets', 'hoodies-jackets', 1),
('d1000000-0000-0000-0000-000004000002', 'c1000000-0000-0000-0000-000000000004', 'Sneakers & Casual Shoes', 'sneakers-shoes', 2),
('d1000000-0000-0000-0000-000004000003', 'c1000000-0000-0000-0000-000000000004', 'T-Shirts & Tops', 'tshirts-tops', 3),
('d1000000-0000-0000-0000-000004000004', 'c1000000-0000-0000-0000-000000000004', 'Backpacks & Bags', 'backpacks-bags', 4),
('d1000000-0000-0000-0000-000005000001', 'c1000000-0000-0000-0000-000000000005', 'Bedding & Mattresses', 'bedding-mattresses', 1),
('d1000000-0000-0000-0000-000005000002', 'c1000000-0000-0000-0000-000000000005', 'Electric Kettles & Hotplates', 'kettles-hotplates', 2),
('d1000000-0000-0000-0000-000005000003', 'c1000000-0000-0000-0000-000000000005', 'Laundry & Storage Bins', 'laundry-bins', 3),
('d1000000-0000-0000-0000-000005000004', 'c1000000-0000-0000-0000-000000000005', 'Curtains & Mirrors', 'curtains-mirrors', 4),
('d1000000-0000-0000-0000-000006000001', 'c1000000-0000-0000-0000-000000000006', 'Study Tables & Desks', 'tables-desks', 1),
('d1000000-0000-0000-0000-000006000002', 'c1000000-0000-0000-0000-000000000006', 'Desk Chairs', 'desk-chairs', 2),
('d1000000-0000-0000-0000-000006000003', 'c1000000-0000-0000-0000-000000000006', 'Shoe Racks & Organizers', 'shoe-racks', 3),
('d1000000-0000-0000-0000-000007000001', 'c1000000-0000-0000-0000-000000000007', 'Bluetooth Speakers & Audio', 'speakers-audio', 1),
('d1000000-0000-0000-0000-000007000002', 'c1000000-0000-0000-0000-000000000007', 'Gaming Consoles & Controllers', 'gaming', 2),
('d1000000-0000-0000-0000-000007000003', 'c1000000-0000-0000-0000-000000000007', 'Flat Irons & Hair Care', 'irons-hair', 3),
('d1000000-0000-0000-0000-000007000004', 'c1000000-0000-0000-0000-000000000007', 'Extensions & Adapters', 'extensions', 4),
('d1000000-0000-0000-0000-000008000001', 'c1000000-0000-0000-0000-000000000008', 'Bicycles & Skates', 'bicycles', 1),
('d1000000-0000-0000-0000-000008000002', 'c1000000-0000-0000-0000-000000000008', 'Lab Coats & Medical Gear', 'lab-medical', 2),
('d1000000-0000-0000-0000-000008000003', 'c1000000-0000-0000-0000-000000000008', 'Sports & Fitness Gear', 'sports-fitness', 3),
('d1000000-0000-0000-0000-000008000004', 'c1000000-0000-0000-0000-000000000008', 'Musical Instruments', 'instruments', 4)
ON CONFLICT (category_id, slug) DO NOTHING;

-- ====================================================================
-- 9. GRANT TABLE PERMISSIONS (REQUIRED FOR RLS TO WORK)
-- ====================================================================
-- RLS policies control ROW-level access. GRANTs control TABLE-level access.
-- Without these, PostgreSQL denies all INSERT/UPDATE/DELETE with
-- "permission denied for table <name>" even when RLS policies allow it.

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

-- Reload PostgREST schema cache so new policies take effect immediately
NOTIFY pgrst, 'reload schema';

COMMIT;
