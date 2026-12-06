-- ====================================================================
-- CAMPUS MARKETPLACE - SUPABASE POSTGRESQL COMPLETE DATABASE SCHEMA
-- ====================================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Drop existing tables (in correct dependency order) if re-running
DROP TABLE IF EXISTS announcements CASCADE;
DROP TABLE IF EXISTS blocked_users CASCADE;
DROP TABLE IF EXISTS reports CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS wishlist CASCADE;
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS conversations CASCADE;
DROP TABLE IF EXISTS product_images CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS subcategories CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS universities CASCADE;

-- 1. UNIVERSITIES TABLE
CREATE TABLE universities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    short_code TEXT NOT NULL UNIQUE,
    city TEXT NOT NULL,
    country TEXT NOT NULL DEFAULT 'Kenya',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. PROFILES TABLE (Universal account: buyers and sellers use the exact same account)
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone_number TEXT,
    whatsapp_number TEXT,
    allow_whatsapp BOOLEAN NOT NULL DEFAULT true,
    allow_phone_calls BOOLEAN NOT NULL DEFAULT true,
    avatar_url TEXT,
    bio TEXT,
    university_id UUID REFERENCES universities(id) ON DELETE SET NULL,
    campus_location TEXT, -- e.g. "Main Campus / Hostels Hall 4"
    is_verified_seller BOOLEAN NOT NULL DEFAULT true,
    is_verified_student BOOLEAN NOT NULL DEFAULT true,
    rating NUMERIC(3,1) NOT NULL DEFAULT 5.0,
    reviews_count INTEGER NOT NULL DEFAULT 0,
    is_suspended BOOLEAN NOT NULL DEFAULT false,
    is_admin BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. CATEGORIES TABLE
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    icon TEXT NOT NULL, -- Lucide icon identifier
    description TEXT,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. SUBCATEGORIES TABLE
CREATE TABLE subcategories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(category_id, slug)
);

-- 5. PRODUCTS / LISTINGS TABLE
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    university_id UUID REFERENCES universities(id) ON DELETE SET NULL,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    subcategory_id UUID REFERENCES subcategories(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    price INTEGER NOT NULL CHECK (price >= 0), -- Price in KSh (or base service fee)
    condition TEXT CHECK (condition IN ('Brand New', 'Like New', 'Good', 'Fair', 'Refurbished')),
    availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'sold', 'unavailable')),
    listing_type TEXT NOT NULL DEFAULT 'product' CHECK (listing_type IN ('product', 'service')),
    area TEXT,
    county TEXT,
    pickup_location TEXT NOT NULL, -- e.g. "Westlands, Nairobi"
    brand TEXT,
    keywords TEXT[] DEFAULT '{}',
    views_count INTEGER NOT NULL DEFAULT 0,
    enquiries_count INTEGER NOT NULL DEFAULT 0,
    is_featured BOOLEAN NOT NULL DEFAULT false,
    is_student_business BOOLEAN NOT NULL DEFAULT false,
    service_pricing_type TEXT CHECK (service_pricing_type IN ('starting_at', 'fixed', 'hourly')),
    working_hours TEXT,
    coverage_area TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. PRODUCT IMAGES TABLE
CREATE TABLE product_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    display_order INT NOT NULL DEFAULT 0,
    is_primary BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. CONVERSATIONS TABLE (Internal 1-to-1 buyer-seller chat)
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    buyer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_message_preview TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_buyer_seller_product UNIQUE(product_id, buyer_id, seller_id)
);

-- 8. MESSAGES TABLE
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    image_url TEXT,
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. WISHLIST TABLE
CREATE TABLE wishlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, product_id)
);

-- 10. NOTIFICATIONS TABLE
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

-- 11. REPORTS TABLE (Safety & Moderation)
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

-- 12. BLOCKED USERS TABLE
CREATE TABLE blocked_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    blocked_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, blocked_user_id)
);

-- 13. ANNOUNCEMENTS TABLE
CREATE TABLE announcements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. REVIEWS TABLE (Ratings & Reviews for Verified Sellers)
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- INDEXES FOR PERFORMANCE AND FAST SEARCH
-- ====================================================================
CREATE INDEX idx_products_title ON products USING gin(to_tsvector('english', title));
CREATE INDEX idx_products_description ON products USING gin(to_tsvector('english', description));
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_subcategory ON products(subcategory_id);
CREATE INDEX idx_products_seller ON products(seller_id);
CREATE INDEX idx_products_university ON products(university_id);
CREATE INDEX idx_products_availability ON products(availability);
CREATE INDEX idx_products_price ON products(price);
CREATE INDEX idx_products_created_at ON products(created_at DESC);

CREATE INDEX idx_product_images_product_id ON product_images(product_id);
CREATE INDEX idx_conversations_buyer_id ON conversations(buyer_id);
CREATE INDEX idx_conversations_seller_id ON conversations(seller_id);
CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_wishlist_user_id ON wishlist(user_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE universities ENABLE ROW LEVEL SECURITY;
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
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() AND is_admin = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles: Public read, owner update
CREATE POLICY "Public profiles are viewable by everyone" 
    ON profiles FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" 
    ON profiles FOR UPDATE USING (auth.uid() = id);

-- Universities & Categories: Public read, Admin manage
CREATE POLICY "Universities are viewable by everyone" 
    ON universities FOR SELECT USING (true);

CREATE POLICY "Categories are viewable by everyone" 
    ON categories FOR SELECT USING (true);

CREATE POLICY "Subcategories are viewable by everyone" 
    ON subcategories FOR SELECT USING (true);

CREATE POLICY "Admins can manage categories" 
    ON categories FOR ALL USING (is_admin());

CREATE POLICY "Admins can manage subcategories" 
    ON subcategories FOR ALL USING (is_admin());

-- Products: Viewable by everyone if not suspended/admin view all
CREATE POLICY "Available products are viewable by everyone" 
    ON products FOR SELECT USING (
        availability IN ('available', 'sold', 'unavailable')
    );

CREATE POLICY "Authenticated users can create products" 
    ON products FOR INSERT WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Users can update their own products or admin" 
    ON products FOR UPDATE USING (auth.uid() = seller_id OR is_admin());

CREATE POLICY "Users can delete their own products or admin" 
    ON products FOR DELETE USING (auth.uid() = seller_id OR is_admin());

-- Product Images: Public read, owner write
CREATE POLICY "Product images are viewable by everyone" 
    ON product_images FOR SELECT USING (true);

CREATE POLICY "Sellers can insert images for their products" 
    ON product_images FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM products WHERE products.id = product_id AND products.seller_id = auth.uid())
    );

CREATE POLICY "Sellers can delete images of their products" 
    ON product_images FOR DELETE USING (
        EXISTS (SELECT 1 FROM products WHERE products.id = product_id AND products.seller_id = auth.uid())
    );

-- Conversations: Only participants can view and create
CREATE POLICY "Users can view conversations they participate in" 
    ON conversations FOR SELECT USING (
        auth.uid() = buyer_id OR auth.uid() = seller_id OR is_admin()
    );

CREATE POLICY "Users can create conversations where they are buyer or seller" 
    ON conversations FOR INSERT WITH CHECK (
        auth.uid() = buyer_id OR auth.uid() = seller_id
    );

CREATE POLICY "Participants can update conversations" 
    ON conversations FOR UPDATE USING (
        auth.uid() = buyer_id OR auth.uid() = seller_id
    );

-- Messages: Only conversation participants can view and insert
CREATE POLICY "Participants can view conversation messages" 
    ON messages FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM conversations c
            WHERE c.id = messages.conversation_id
            AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
        ) OR is_admin()
    );

CREATE POLICY "Participants can send messages" 
    ON messages FOR INSERT WITH CHECK (
        auth.uid() = sender_id AND
        EXISTS (
            SELECT 1 FROM conversations c
            WHERE c.id = messages.conversation_id
            AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
        )
    );

-- Wishlist: Owner only
CREATE POLICY "Users can view their own wishlist" 
    ON wishlist FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can add to their wishlist" 
    ON wishlist FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove from their wishlist" 
    ON wishlist FOR DELETE USING (auth.uid() = user_id);

-- Notifications: Recipient only
CREATE POLICY "Users can view their own notifications" 
    ON notifications FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their notifications" 
    ON notifications FOR UPDATE USING (auth.uid() = user_id);

-- Reports: Authenticated insert, Admin view and resolve
CREATE POLICY "Authenticated users can submit reports" 
    ON reports FOR INSERT WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Admins can view and update reports" 
    ON reports FOR ALL USING (is_admin());

-- Blocked users: Owner only
CREATE POLICY "Users can view their blocked list" 
    ON blocked_users FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can block other users" 
    ON blocked_users FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unblock users" 
    ON blocked_users FOR DELETE USING (auth.uid() = user_id);

-- Announcements: Public read, Admin manage
CREATE POLICY "Announcements are viewable by everyone" 
    ON announcements FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage announcements" 
    ON announcements FOR ALL USING (is_admin());

-- ====================================================================
-- TRIGGERS & FUNCTIONS
-- ====================================================================

-- Function to handle new user signup from auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, email, avatar_url, university_id, campus_location)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.email,
        NEW.raw_user_meta_data->>'avatar_url',
        (SELECT id FROM public.universities LIMIT 1),
        COALESCE(NEW.raw_user_meta_data->>'campus_location', 'Main Campus')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to safely increment product view counts
CREATE OR REPLACE FUNCTION increment_product_views(p_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE products
    SET views_count = views_count + 1
    WHERE id = p_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to increment product enquiry count
CREATE OR REPLACE FUNCTION increment_product_enquiries(p_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE products
    SET enquiries_count = enquiries_count + 1
    WHERE id = p_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ====================================================================
-- SEED DATA (UNIVERSITIES, THE 8 REQUIRED CATEGORIES & SUBCATEGORIES)
-- ====================================================================

-- Universities
INSERT INTO universities (id, name, short_code, city, country)
VALUES 
    ('11111111-1111-1111-1111-111111111111', 'University of Nairobi', 'UoN', 'Nairobi', 'Kenya'),
    ('22222222-2222-2222-2222-222222222222', 'Kenyatta University', 'KU', 'Nairobi', 'Kenya'),
    ('33333333-3333-3333-3333-333333333333', 'Strathmore University', 'SU', 'Nairobi', 'Kenya'),
    ('44444444-4444-4444-4444-444444444444', 'Jomo Kenyatta University of Agriculture and Technology', 'JKUAT', 'Juja', 'Kenya')
ON CONFLICT (short_code) DO NOTHING;

-- Categories (The 8 required core categories)
INSERT INTO categories (id, name, slug, icon, description, display_order)
VALUES
    ('c1000000-0000-0000-0000-000000000001', 'Phones & Accessories', 'phones-accessories', 'Smartphone', 'Smartphones, covers, cables, chargers, earbuds & power banks', 1),
    ('c1000000-0000-0000-0000-000000000002', 'Laptops & Technology', 'laptops-technology', 'Laptop', 'Laptops, desktops, mice, keyboards, drives, laptop bags & parts', 2),
    ('c1000000-0000-0000-0000-000000000003', 'Books & Stationery', 'books-stationery', 'BookOpen', 'Textbooks, revision past papers, novels, notebooks & art supplies', 3),
    ('c1000000-0000-0000-0000-000000000004', 'Clothes & Shoes', 'clothes-shoes', 'Shirt', 'Jackets, sneakers, campus casuals, boots, bags & accessories', 4),
    ('c1000000-0000-0000-0000-000000000005', 'Room Essentials', 'room-essentials', 'Home', 'Mattresses, bedding, kettles, organizers, mirrors, buckets & hotplates', 5),
    ('c1000000-0000-0000-0000-000000000006', 'Furniture', 'furniture', 'Armchair', 'Study desks, ergonomic study chairs, bookshelves, shoe racks & drawers', 6),
    ('c1000000-0000-0000-0000-000000000007', 'Electronics', 'electronics', 'Tv', 'Bluetooth speakers, small TVs, irons, extension leads & consoles', 7),
    ('c1000000-0000-0000-0000-000000000008', 'Other Items', 'other-items', 'Package', 'Bicycles, gym gear, musical instruments, lab coats & stationery', 8)
ON CONFLICT (slug) DO NOTHING;

-- Subcategories
INSERT INTO subcategories (category_id, name, slug, display_order)
VALUES
    -- Phones & Accessories
    ('c1000000-0000-0000-0000-000000000001', 'Smartphones', 'smartphones', 1),
    ('c1000000-0000-0000-0000-000000000001', 'Phone Cases & Covers', 'cases-covers', 2),
    ('c1000000-0000-0000-0000-000000000001', 'Chargers & Cables', 'chargers-cables', 3),
    ('c1000000-0000-0000-0000-000000000001', 'Earphones & Headsets', 'earphones-headsets', 4),
    ('c1000000-0000-0000-0000-000000000001', 'Power Banks', 'power-banks', 5),

    -- Laptops & Technology
    ('c1000000-0000-0000-0000-000000000002', 'Laptops & MacBooks', 'laptops-macbooks', 1),
    ('c1000000-0000-0000-0000-000000000002', 'Monitors & Displays', 'monitors-displays', 2),
    ('c1000000-0000-0000-0000-000000000002', 'Keyboards & Mice', 'keyboards-mice', 3),
    ('c1000000-0000-0000-0000-000000000002', 'Storage & Flash Drives', 'storage-drives', 4),
    ('c1000000-0000-0000-0000-000000000002', 'Laptop Bags & Sleeves', 'laptop-bags', 5),

    -- Books & Stationery
    ('c1000000-0000-0000-0000-000000000003', 'Course Textbooks', 'course-textbooks', 1),
    ('c1000000-0000-0000-0000-000000000003', 'Past Papers & Notes', 'past-papers-notes', 2),
    ('c1000000-0000-0000-0000-000000000003', 'Novels & Literature', 'novels-literature', 3),
    ('c1000000-0000-0000-0000-000000000003', 'Art & Architectural Drafting', 'art-drafting', 4),

    -- Clothes & Shoes
    ('c1000000-0000-0000-0000-000000000004', 'Hoodies & Jackets', 'hoodies-jackets', 1),
    ('c1000000-0000-0000-0000-000000000004', 'Sneakers & Casual Shoes', 'sneakers-shoes', 2),
    ('c1000000-0000-0000-0000-000000000004', 'T-Shirts & Tops', 'tshirts-tops', 3),
    ('c1000000-0000-0000-0000-000000000004', 'Backpacks & Bags', 'backpacks-bags', 4),

    -- Room Essentials
    ('c1000000-0000-0000-0000-000000000005', 'Bedding & Mattresses', 'bedding-mattresses', 1),
    ('c1000000-0000-0000-0000-000000000005', 'Electric Kettles & Hotplates', 'kettles-hotplates', 2),
    ('c1000000-0000-0000-0000-000000000005', 'Laundry & Storage Bins', 'laundry-bins', 3),
    ('c1000000-0000-0000-0000-000000000005', 'Curtains & Mirrors', 'curtains-mirrors', 4),

    -- Furniture
    ('c1000000-0000-0000-0000-000000000006', 'Study Tables & Desks', 'tables-desks', 1),
    ('c1000000-0000-0000-0000-000000000006', 'Desk Chairs', 'desk-chairs', 2),
    ('c1000000-0000-0000-0000-000000000006', 'Shoe Racks & Organizers', 'shoe-racks', 3),

    -- Electronics
    ('c1000000-0000-0000-0000-000000000007', 'Bluetooth Speakers & Audio', 'speakers-audio', 1),
    ('c1000000-0000-0000-0000-000000000007', 'Gaming Consoles & Controllers', 'gaming', 2),
    ('c1000000-0000-0000-0000-000000000007', 'Flat Irons & Hair Care', 'irons-hair', 3),
    ('c1000000-0000-0000-0000-000000000007', 'Extensions & Adapters', 'extensions', 4),

    -- Other Items
    ('c1000000-0000-0000-0000-000000000008', 'Bicycles & Skates', 'bicycles', 1),
    ('c1000000-0000-0000-0000-000000000008', 'Lab Coats & Stethoscopes', 'lab-medical', 2),
    ('c1000000-0000-0000-0000-000000000008', 'Sports & Fitness Gear', 'sports-fitness', 3),
    ('c1000000-0000-0000-0000-000000000008', 'Musical Instruments', 'instruments', 4)
ON CONFLICT (category_id, slug) DO NOTHING;

-- Initial Campus Announcement
INSERT INTO announcements (title, content, is_active)
VALUES (
    'Welcome to Campus Market!', 
    'Buy, sell, and discover verified student deals safely on campus. Remember to always meet in public locations like the Student Center or Library.',
    true
);
