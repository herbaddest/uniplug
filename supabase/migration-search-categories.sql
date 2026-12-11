-- ====================================================================
-- MIGRATION: Negotiable flag, Search Trigram Indexes, New Categories
-- Run in Supabase SQL Editor. Keeps existing categories that have listings.
-- ====================================================================

-- 1. Add is_negotiable to products
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_negotiable BOOLEAN NOT NULL DEFAULT false;

-- 2. Enable pg_trgm for search suggestions
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 3. GIN trigram indexes for fuzzy search suggestions
CREATE INDEX IF NOT EXISTS idx_products_title_trgm ON products USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_categories_name_trgm ON categories USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_description_trgm ON products USING gin (description gin_trgm_ops);

-- 4. Add new Product category: Beauty & Personal Care (only if not exists)
INSERT INTO categories (id, name, slug, icon, description, display_order, type)
VALUES ('c1000000-0000-0000-0000-000000000009', 'Beauty & Personal Care', 'beauty-personal-care', 'Sparkles', 'Wigs, skincare, makeup, fragrances and nail products', 9, 'product')
ON CONFLICT DO NOTHING;

-- 5. Subcategories for Beauty & Personal Care
INSERT INTO subcategories (id, category_id, name, slug, display_order) VALUES
('d1000000-0000-0000-0000-000009000001', 'c1000000-0000-0000-0000-000000000009', 'Wigs & Extensions', 'wigs-extensions', 1),
('d1000000-0000-0000-0000-000009000002', 'c1000000-0000-0000-0000-000000000009', 'Skincare', 'skincare', 2),
('d1000000-0000-0000-0000-000009000003', 'c1000000-0000-0000-0000-000000000009', 'Makeup', 'makeup', 3),
('d1000000-0000-0000-0000-000009000004', 'c1000000-0000-0000-0000-000000000009', 'Fragrances', 'fragrances', 4),
('d1000000-0000-0000-0000-000009000005', 'c1000000-0000-0000-0000-000000000009', 'Nail Products', 'nail-products', 5)
ON CONFLICT DO NOTHING;

-- 6. Update / add Service categories
INSERT INTO categories (id, name, slug, icon, description, display_order, type) VALUES
('e2000000-0000-0000-0000-000000000001', 'Hair & Braiding', 'hair-braiding', 'Scissors', 'Knotless braids, dreadlocks, hair cuts, styling & barber services', 10, 'service'),
('e2000000-0000-0000-0000-000000000002', 'Makeup & Nails', 'makeup-nails', 'Sparkles', 'Event makeup, gel nails, acrylics, lash extensions & manicures', 11, 'service'),
('e2000000-0000-0000-0000-000000000003', 'Barber', 'barber', 'Scissors', 'Professional barber services, fades, cuts and grooming', 12, 'service'),
('e2000000-0000-0000-0000-000000000004', 'Cleaning & Laundry', 'cleaning-laundry', 'Sparkles', 'Home cleaning, deep cleaning, laundry and ironing services', 13, 'service'),
('e2000000-0000-0000-0000-000000000005', 'Photography & Video', 'photography-video', 'Camera', 'Portraits, graduations, events, video production & editing', 14, 'service'),
('e2000000-0000-0000-0000-000000000006', 'Tutoring', 'tutoring', 'GraduationCap', 'Math, science, languages, exam prep & academic coaching', 15, 'service'),
('e2000000-0000-0000-0000-000000000007', 'Phone & Laptop Repair', 'phone-laptop-repair', 'Wrench', 'Screen replacement, battery, motherboard, software repair', 16, 'service'),
('e2000000-0000-0000-0000-000000000008', 'Graphic Design & Printing', 'graphic-design-printing', 'Paintbrush', 'Logos, flyers, poster design, printing and branding', 17, 'service'),
('e2000000-0000-0000-0000-000000000009', 'Moving & Transport', 'moving-transport', 'Package', 'Household moving, furniture transport, boda delivery', 18, 'service'),
('e2000000-0000-0000-0000-000000000010', 'Handyman', 'handyman', 'Wrench', 'Plumbing, electrical, painting, furniture assembly & repairs', 19, 'service')
ON CONFLICT DO NOTHING;

-- 7. Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';

-- Allow 'quote' service pricing
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_service_pricing_type_check;
ALTER TABLE products ADD CONSTRAINT products_service_pricing_type_check
  CHECK (service_pricing_type IN ('starting_at', 'fixed', 'hourly', 'quote'));
