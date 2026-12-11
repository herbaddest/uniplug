-- ====================================================================
-- MIGRATION: Align category & subcategory IDs with src/lib/data/categories.ts
-- The app uses fixed IDs from categories.ts. This makes the database match:
-- rows with the same name/slug but a different ID are merged into the app's
-- ID, listings are moved over, and the old duplicates are removed.
-- Safe to run more than once. Run in the Supabase SQL Editor.
-- ====================================================================

BEGIN;

CREATE TEMP TABLE app_categories (
  id UUID PRIMARY KEY, name TEXT, slug TEXT, icon TEXT, description TEXT, display_order INT, type TEXT
) ON COMMIT DROP;
INSERT INTO app_categories VALUES
  ('c1000000-0000-0000-0000-000000000001'::uuid, 'Phones & Accessories', 'phones-accessories', 'Smartphone', 'Smartphones, cases, power banks, chargers & earbuds', 1, 'product'),
  ('c1000000-0000-0000-0000-000000000002'::uuid, 'Laptops & Technology', 'laptops-technology', 'Laptop', 'Laptops, keyboards, monitors, hard drives & accessories', 2, 'product'),
  ('c1000000-0000-0000-0000-000000000003'::uuid, 'Books & Stationery', 'books-stationery', 'BookOpen', 'Course textbooks, past papers, drawing sets & novels', 3, 'product'),
  ('c1000000-0000-0000-0000-000000000004'::uuid, 'Clothes & Shoes', 'clothes-shoes', 'Shirt', 'Hoodies, jackets, sneakers, casual wear, thrift & bags', 4, 'product'),
  ('c1000000-0000-0000-0000-000000000005'::uuid, 'Room Essentials', 'room-essentials', 'Home', 'Mattresses, kettles, hotplates, laundry baskets & bedding', 5, 'product'),
  ('c1000000-0000-0000-0000-000000000006'::uuid, 'Furniture', 'furniture', 'Armchair', 'Study desks, ergonomic study chairs, bookshelves & shoe racks', 6, 'product'),
  ('c1000000-0000-0000-0000-000000000007'::uuid, 'Electronics', 'electronics', 'Tv', 'Bluetooth speakers, small TVs, irons, extension cords & gaming', 7, 'product'),
  ('c1000000-0000-0000-0000-000000000008'::uuid, 'Other Items', 'other-items', 'Package', 'Bicycles, gym gear, lab coats, instruments & tools', 8, 'product'),
  ('c1000000-0000-0000-0000-000000000009'::uuid, 'Beauty & Personal Care', 'beauty-personal-care', 'Sparkles', 'Wigs, skincare, makeup, fragrances and nail products', 9, 'product'),
  ('e2000000-0000-0000-0000-000000000001'::uuid, 'Hair & Braiding', 'hair-braiding', 'Scissors', 'Knotless braids, dreadlocks, hair cuts, styling & barber services', 10, 'service'),
  ('e2000000-0000-0000-0000-000000000002'::uuid, 'Makeup & Nails', 'makeup-nails', 'Sparkles', 'Event makeup, gel nails, acrylics, lash extensions & manicures', 11, 'service'),
  ('e2000000-0000-0000-0000-000000000003'::uuid, 'Barber', 'barber', 'Scissors', 'Professional barber services, fades, cuts and grooming', 12, 'service'),
  ('e2000000-0000-0000-0000-000000000004'::uuid, 'Cleaning & Laundry', 'cleaning-laundry', 'Sparkles', 'Home cleaning, deep cleaning, laundry and ironing services', 13, 'service'),
  ('e2000000-0000-0000-0000-000000000005'::uuid, 'Photography & Video', 'photography-video', 'Camera', 'Portraits, graduations, events, video production & editing', 14, 'service'),
  ('e2000000-0000-0000-0000-000000000006'::uuid, 'Tutoring', 'tutoring', 'GraduationCap', 'Math, science, languages, exam prep & academic coaching', 15, 'service'),
  ('e2000000-0000-0000-0000-000000000007'::uuid, 'Phone & Laptop Repair', 'phone-laptop-repair', 'Wrench', 'Screen replacement, battery, motherboard, software repair', 16, 'service'),
  ('e2000000-0000-0000-0000-000000000008'::uuid, 'Graphic Design & Printing', 'graphic-design-printing', 'Paintbrush', 'Logos, flyers, poster design, printing and branding', 17, 'service'),
  ('e2000000-0000-0000-0000-000000000009'::uuid, 'Moving & Transport', 'moving-transport', 'Package', 'Household moving, furniture transport, boda delivery', 18, 'service'),
  ('e2000000-0000-0000-0000-000000000010'::uuid, 'Handyman', 'handyman', 'Wrench', 'Plumbing, electrical, painting, furniture assembly & repairs', 19, 'service');

CREATE TEMP TABLE app_subcategories (
  id UUID PRIMARY KEY, category_id UUID, name TEXT, slug TEXT, display_order INT
) ON COMMIT DROP;
INSERT INTO app_subcategories VALUES
  ('d1000000-0000-0000-0000-000001000001'::uuid, 'c1000000-0000-0000-0000-000000000001'::uuid, 'Smartphones', 'smartphones', 1),
  ('d1000000-0000-0000-0000-000001000002'::uuid, 'c1000000-0000-0000-0000-000000000001'::uuid, 'Phone Cases & Covers', 'cases-covers', 2),
  ('d1000000-0000-0000-0000-000001000003'::uuid, 'c1000000-0000-0000-0000-000000000001'::uuid, 'Chargers & Cables', 'chargers-cables', 3),
  ('d1000000-0000-0000-0000-000001000004'::uuid, 'c1000000-0000-0000-0000-000000000001'::uuid, 'Earphones & Headsets', 'earphones-headsets', 4),
  ('d1000000-0000-0000-0000-000001000005'::uuid, 'c1000000-0000-0000-0000-000000000001'::uuid, 'Power Banks', 'power-banks', 5),
  ('d1000000-0000-0000-0000-000002000001'::uuid, 'c1000000-0000-0000-0000-000000000002'::uuid, 'Laptops & MacBooks', 'laptops-macbooks', 1),
  ('d1000000-0000-0000-0000-000002000002'::uuid, 'c1000000-0000-0000-0000-000000000002'::uuid, 'Monitors & Displays', 'monitors-displays', 2),
  ('d1000000-0000-0000-0000-000002000003'::uuid, 'c1000000-0000-0000-0000-000000000002'::uuid, 'Keyboards & Mice', 'keyboards-mice', 3),
  ('d1000000-0000-0000-0000-000002000004'::uuid, 'c1000000-0000-0000-0000-000000000002'::uuid, 'Storage & Flash Drives', 'storage-drives', 4),
  ('d1000000-0000-0000-0000-000002000005'::uuid, 'c1000000-0000-0000-0000-000000000002'::uuid, 'Laptop Bags & Sleeves', 'laptop-bags', 5),
  ('d1000000-0000-0000-0000-000003000001'::uuid, 'c1000000-0000-0000-0000-000000000003'::uuid, 'Course Textbooks', 'course-textbooks', 1),
  ('d1000000-0000-0000-0000-000003000002'::uuid, 'c1000000-0000-0000-0000-000000000003'::uuid, 'Past Papers & Notes', 'past-papers-notes', 2),
  ('d1000000-0000-0000-0000-000003000003'::uuid, 'c1000000-0000-0000-0000-000000000003'::uuid, 'Novels & Literature', 'novels-literature', 3),
  ('d1000000-0000-0000-0000-000003000004'::uuid, 'c1000000-0000-0000-0000-000000000003'::uuid, 'Scientific Calculators & Tools', 'calculators-tools', 4),
  ('d1000000-0000-0000-0000-000004000001'::uuid, 'c1000000-0000-0000-0000-000000000004'::uuid, 'Hoodies & Jackets', 'hoodies-jackets', 1),
  ('d1000000-0000-0000-0000-000004000002'::uuid, 'c1000000-0000-0000-0000-000000000004'::uuid, 'Sneakers & Casual Shoes', 'sneakers-shoes', 2),
  ('d1000000-0000-0000-0000-000004000003'::uuid, 'c1000000-0000-0000-0000-000000000004'::uuid, 'T-Shirts & Tops', 'tshirts-tops', 3),
  ('d1000000-0000-0000-0000-000004000004'::uuid, 'c1000000-0000-0000-0000-000000000004'::uuid, 'Backpacks & Bags', 'backpacks-bags', 4),
  ('d1000000-0000-0000-0000-000005000001'::uuid, 'c1000000-0000-0000-0000-000000000005'::uuid, 'Bedding & Mattresses', 'bedding-mattresses', 1),
  ('d1000000-0000-0000-0000-000005000002'::uuid, 'c1000000-0000-0000-0000-000000000005'::uuid, 'Electric Kettles & Hotplates', 'kettles-hotplates', 2),
  ('d1000000-0000-0000-0000-000005000003'::uuid, 'c1000000-0000-0000-0000-000000000005'::uuid, 'Laundry & Storage Bins', 'laundry-bins', 3),
  ('d1000000-0000-0000-0000-000005000004'::uuid, 'c1000000-0000-0000-0000-000000000005'::uuid, 'Curtains & Mirrors', 'curtains-mirrors', 4),
  ('d1000000-0000-0000-0000-000006000001'::uuid, 'c1000000-0000-0000-0000-000000000006'::uuid, 'Study Tables & Desks', 'tables-desks', 1),
  ('d1000000-0000-0000-0000-000006000002'::uuid, 'c1000000-0000-0000-0000-000000000006'::uuid, 'Desk Chairs', 'desk-chairs', 2),
  ('d1000000-0000-0000-0000-000006000003'::uuid, 'c1000000-0000-0000-0000-000000000006'::uuid, 'Shoe Racks & Organizers', 'shoe-racks', 3),
  ('d1000000-0000-0000-0000-000007000001'::uuid, 'c1000000-0000-0000-0000-000000000007'::uuid, 'Bluetooth Speakers & Audio', 'speakers-audio', 1),
  ('d1000000-0000-0000-0000-000007000002'::uuid, 'c1000000-0000-0000-0000-000000000007'::uuid, 'Gaming Consoles & Controllers', 'gaming', 2),
  ('d1000000-0000-0000-0000-000007000003'::uuid, 'c1000000-0000-0000-0000-000000000007'::uuid, 'Flat Irons & Hair Care', 'irons-hair', 3),
  ('d1000000-0000-0000-0000-000007000004'::uuid, 'c1000000-0000-0000-0000-000000000007'::uuid, 'Extensions & Adapters', 'extensions', 4),
  ('d1000000-0000-0000-0000-000008000001'::uuid, 'c1000000-0000-0000-0000-000000000008'::uuid, 'Bicycles & Skates', 'bicycles', 1),
  ('d1000000-0000-0000-0000-000008000002'::uuid, 'c1000000-0000-0000-0000-000000000008'::uuid, 'Lab Coats & Medical Gear', 'lab-medical', 2),
  ('d1000000-0000-0000-0000-000008000003'::uuid, 'c1000000-0000-0000-0000-000000000008'::uuid, 'Sports & Fitness Gear', 'sports-fitness', 3),
  ('d1000000-0000-0000-0000-000008000004'::uuid, 'c1000000-0000-0000-0000-000000000008'::uuid, 'Musical Instruments', 'instruments', 4),
  ('d1000000-0000-0000-0000-000009000001'::uuid, 'c1000000-0000-0000-0000-000000000009'::uuid, 'Wigs & Extensions', 'wigs-extensions', 1),
  ('d1000000-0000-0000-0000-000009000002'::uuid, 'c1000000-0000-0000-0000-000000000009'::uuid, 'Skincare', 'skincare', 2),
  ('d1000000-0000-0000-0000-000009000003'::uuid, 'c1000000-0000-0000-0000-000000000009'::uuid, 'Makeup', 'makeup', 3),
  ('d1000000-0000-0000-0000-000009000004'::uuid, 'c1000000-0000-0000-0000-000000000009'::uuid, 'Fragrances', 'fragrances', 4),
  ('d1000000-0000-0000-0000-000009000005'::uuid, 'c1000000-0000-0000-0000-000000000009'::uuid, 'Nail Products', 'nail-products', 5);

-- Old service categories that were renamed in the app
CREATE TEMP TABLE category_aliases (old_slug TEXT, new_slug TEXT) ON COMMIT DROP;
INSERT INTO category_aliases VALUES
  ('hair-braids-barber', 'hair-braiding'),
  ('makeup-nails-lashes', 'makeup-nails'),
  ('photography-media', 'photography-video'),
  ('tech-repairs', 'phone-laptop-repair'),
  ('tutoring-academic', 'tutoring'),
  ('design-printing', 'graphic-design-printing');

-- 1. Map existing duplicate categories to the app's IDs
CREATE TEMP TABLE category_map (old_id UUID PRIMARY KEY, new_id UUID) ON COMMIT DROP;
INSERT INTO category_map
SELECT DISTINCT ON (c.id) c.id, a.id
FROM categories c
JOIN app_categories a
  ON a.slug = c.slug
  OR a.name = c.name
  OR a.slug = (SELECT al.new_slug FROM category_aliases al WHERE al.old_slug = c.slug)
WHERE c.id NOT IN (SELECT id FROM app_categories)
ORDER BY c.id, (a.slug = c.slug) DESC, (a.name = c.name) DESC;

-- 2. Move duplicates out of the way of the unique name/slug constraints
UPDATE categories c
SET name = c.name || ' (old ' || left(c.id::text, 8) || ')',
    slug = c.slug || '-old-' || left(c.id::text, 8)
WHERE c.id IN (SELECT old_id FROM category_map);

-- 3. Insert or update the app's categories
INSERT INTO categories (id, name, slug, icon, description, display_order, type)
SELECT id, name, slug, icon, NULLIF(description, ''), display_order, type FROM app_categories
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  icon = EXCLUDED.icon,
  description = EXCLUDED.description,
  display_order = EXCLUDED.display_order,
  type = EXCLUDED.type;

-- 4. Map existing duplicate subcategories to the app's IDs
CREATE TEMP TABLE subcategory_map (old_id UUID PRIMARY KEY, new_id UUID) ON COMMIT DROP;
INSERT INTO subcategory_map
SELECT DISTINCT ON (s.id) s.id, a.id
FROM subcategories s
LEFT JOIN category_map m ON m.old_id = s.category_id
JOIN app_subcategories a
  ON a.category_id = COALESCE(m.new_id, s.category_id)
 AND a.slug = s.slug
WHERE s.id NOT IN (SELECT id FROM app_subcategories)
ORDER BY s.id;

UPDATE subcategories s
SET slug = s.slug || '-old-' || left(s.id::text, 8)
WHERE s.id IN (SELECT old_id FROM subcategory_map);

-- 5. Insert or update the app's subcategories
INSERT INTO subcategories (id, category_id, name, slug, display_order)
SELECT id, category_id, name, slug, display_order FROM app_subcategories
ON CONFLICT (id) DO UPDATE SET
  category_id = EXCLUDED.category_id,
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  display_order = EXCLUDED.display_order;

-- 6. Move listings to the app's IDs
UPDATE products p SET subcategory_id = m.new_id
FROM subcategory_map m WHERE p.subcategory_id = m.old_id;

UPDATE products p SET category_id = m.new_id
FROM category_map m WHERE p.category_id = m.old_id;

-- Subcategories left under removed categories no longer apply
UPDATE products p SET subcategory_id = NULL
WHERE p.subcategory_id IN (
  SELECT s.id FROM subcategories s WHERE s.category_id IN (SELECT old_id FROM category_map)
);

-- 7. Remove the old duplicates
DELETE FROM subcategories WHERE id IN (SELECT old_id FROM subcategory_map);
DELETE FROM categories WHERE id IN (SELECT old_id FROM category_map);

COMMIT;

NOTIFY pgrst, 'reload schema';

-- Check: should return no rows
-- SELECT id, name, slug FROM categories WHERE slug LIKE '%-old-%';
