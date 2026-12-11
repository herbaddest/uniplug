BEGIN;
SET LOCAL search_path = public, extensions;

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_negotiable boolean NOT NULL DEFAULT false;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS idx_products_title_trgm ON public.products USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_description_trgm ON public.products USING gin (description gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_categories_name_trgm ON public.categories USING gin (name gin_trgm_ops);

CREATE TEMP TABLE category_aliases (old_slug text PRIMARY KEY, new_slug text NOT NULL) ON COMMIT DROP;
INSERT INTO category_aliases VALUES
  ('hair-braids-barber', 'hair-braiding'),
  ('makeup-nails-lashes', 'makeup-nails'),
  ('photography-media', 'photography-video'),
  ('tech-repairs', 'phone-laptop-repair'),
  ('tutoring-academic', 'tutoring'),
  ('design-printing', 'graphic-design-printing');

UPDATE public.categories AS legacy
SET slug = alias.new_slug
FROM category_aliases AS alias
WHERE legacy.slug = alias.old_slug AND legacy.type = 'service'
  AND NOT EXISTS (SELECT 1 FROM public.categories WHERE slug = alias.new_slug);

INSERT INTO public.categories (slug, name, icon, description, display_order, type) VALUES
  ('phones-accessories', 'Phones & Accessories', 'Smartphone', 'Smartphones, cases, power banks, chargers & earbuds', 1, 'product'),
  ('laptops-technology', 'Laptops & Technology', 'Laptop', 'Laptops, keyboards, monitors, hard drives & accessories', 2, 'product'),
  ('books-stationery', 'Books & Stationery', 'BookOpen', 'Course textbooks, past papers, drawing sets & novels', 3, 'product'),
  ('clothes-shoes', 'Clothes & Shoes', 'Shirt', 'Hoodies, jackets, sneakers, casual wear, thrift & bags', 4, 'product'),
  ('room-essentials', 'Room Essentials', 'Home', 'Mattresses, kettles, hotplates, laundry baskets & bedding', 5, 'product'),
  ('furniture', 'Furniture', 'Armchair', 'Study desks, ergonomic study chairs, bookshelves & shoe racks', 6, 'product'),
  ('electronics', 'Electronics', 'Tv', 'Bluetooth speakers, small TVs, irons, extension cords & gaming', 7, 'product'),
  ('other-items', 'Other Items', 'Package', 'Bicycles, gym gear, lab coats, instruments & tools', 8, 'product'),
  ('beauty-personal-care', 'Beauty & Personal Care', 'Sparkles', 'Wigs, skincare, makeup, fragrances and nail products', 9, 'product'),
  ('hair-braiding', 'Hair & Braiding', 'Scissors', 'Knotless braids, dreadlocks, hair cuts, styling & barber services', 10, 'service'),
  ('makeup-nails', 'Makeup & Nails', 'Sparkles', 'Event makeup, gel nails, acrylics, lash extensions & manicures', 11, 'service'),
  ('barber', 'Barber', 'Scissors', 'Professional barber services, fades, cuts and grooming', 12, 'service'),
  ('cleaning-laundry', 'Cleaning & Laundry', 'Sparkles', 'Home cleaning, deep cleaning, laundry and ironing services', 13, 'service'),
  ('photography-video', 'Photography & Video', 'Camera', 'Portraits, graduations, events, video production & editing', 14, 'service'),
  ('tutoring', 'Tutoring', 'GraduationCap', 'Math, science, languages, exam prep & academic coaching', 15, 'service'),
  ('phone-laptop-repair', 'Phone & Laptop Repair', 'Wrench', 'Screen replacement, battery, motherboard, software repair', 16, 'service'),
  ('graphic-design-printing', 'Graphic Design & Printing', 'Paintbrush', 'Logos, flyers, poster design, printing and branding', 17, 'service'),
  ('moving-transport', 'Moving & Transport', 'Package', 'Household moving, furniture transport, boda delivery', 18, 'service'),
  ('handyman', 'Handyman', 'Wrench', 'Plumbing, electrical, painting, furniture assembly & repairs', 19, 'service')
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name, icon = EXCLUDED.icon, description = EXCLUDED.description,
  display_order = EXCLUDED.display_order, type = EXCLUDED.type;

CREATE TEMP TABLE merged_categories ON COMMIT DROP AS
SELECT legacy.id AS old_id, canonical.id AS new_id
FROM category_aliases AS alias
JOIN public.categories AS legacy ON legacy.slug = alias.old_slug AND legacy.type = 'service'
JOIN public.categories AS canonical ON canonical.slug = alias.new_slug;

INSERT INTO public.subcategories (category_id, name, slug, display_order)
SELECT mapping.new_id, subcategory.name, subcategory.slug, subcategory.display_order
FROM merged_categories AS mapping
JOIN public.subcategories AS subcategory ON subcategory.category_id = mapping.old_id
ON CONFLICT (category_id, slug) DO NOTHING;

UPDATE public.products AS product
SET category_id = mapping.new_id,
    subcategory_id = (
      SELECT replacement.id
      FROM public.subcategories AS original
      JOIN public.subcategories AS replacement ON replacement.category_id = mapping.new_id AND replacement.slug = original.slug
      WHERE original.id = product.subcategory_id
    )
FROM merged_categories AS mapping
WHERE product.category_id = mapping.old_id;

DELETE FROM public.categories WHERE id IN (SELECT old_id FROM merged_categories);

INSERT INTO public.subcategories (category_id, name, slug, display_order)
SELECT category.id, seed.name, seed.slug, seed.display_order
FROM (VALUES
  ('phones-accessories', 'Smartphones', 'smartphones', 1),
  ('phones-accessories', 'Phone Cases & Covers', 'cases-covers', 2),
  ('phones-accessories', 'Chargers & Cables', 'chargers-cables', 3),
  ('phones-accessories', 'Earphones & Headsets', 'earphones-headsets', 4),
  ('phones-accessories', 'Power Banks', 'power-banks', 5),
  ('laptops-technology', 'Laptops & MacBooks', 'laptops-macbooks', 1),
  ('laptops-technology', 'Monitors & Displays', 'monitors-displays', 2),
  ('laptops-technology', 'Keyboards & Mice', 'keyboards-mice', 3),
  ('laptops-technology', 'Storage & Flash Drives', 'storage-drives', 4),
  ('laptops-technology', 'Laptop Bags & Sleeves', 'laptop-bags', 5),
  ('books-stationery', 'Course Textbooks', 'course-textbooks', 1),
  ('books-stationery', 'Past Papers & Notes', 'past-papers-notes', 2),
  ('books-stationery', 'Novels & Literature', 'novels-literature', 3),
  ('books-stationery', 'Scientific Calculators & Tools', 'calculators-tools', 4),
  ('clothes-shoes', 'Hoodies & Jackets', 'hoodies-jackets', 1),
  ('clothes-shoes', 'Sneakers & Casual Shoes', 'sneakers-shoes', 2),
  ('clothes-shoes', 'T-Shirts & Tops', 'tshirts-tops', 3),
  ('clothes-shoes', 'Backpacks & Bags', 'backpacks-bags', 4),
  ('room-essentials', 'Bedding & Mattresses', 'bedding-mattresses', 1),
  ('room-essentials', 'Electric Kettles & Hotplates', 'kettles-hotplates', 2),
  ('room-essentials', 'Laundry & Storage Bins', 'laundry-bins', 3),
  ('room-essentials', 'Curtains & Mirrors', 'curtains-mirrors', 4),
  ('furniture', 'Study Tables & Desks', 'tables-desks', 1),
  ('furniture', 'Desk Chairs', 'desk-chairs', 2),
  ('furniture', 'Shoe Racks & Organizers', 'shoe-racks', 3),
  ('electronics', 'Bluetooth Speakers & Audio', 'speakers-audio', 1),
  ('electronics', 'Gaming Consoles & Controllers', 'gaming', 2),
  ('electronics', 'Flat Irons & Hair Care', 'irons-hair', 3),
  ('electronics', 'Extensions & Adapters', 'extensions', 4),
  ('other-items', 'Bicycles & Skates', 'bicycles', 1),
  ('other-items', 'Lab Coats & Medical Gear', 'lab-medical', 2),
  ('other-items', 'Sports & Fitness Gear', 'sports-fitness', 3),
  ('other-items', 'Musical Instruments', 'instruments', 4),
  ('beauty-personal-care', 'Wigs & Extensions', 'wigs-extensions', 1),
  ('beauty-personal-care', 'Skincare', 'skincare', 2),
  ('beauty-personal-care', 'Makeup', 'makeup', 3),
  ('beauty-personal-care', 'Fragrances', 'fragrances', 4),
  ('beauty-personal-care', 'Nail Products', 'nail-products', 5)
) AS seed (category_slug, name, slug, display_order)
JOIN public.categories AS category ON category.slug = seed.category_slug
ON CONFLICT (category_id, slug) DO UPDATE SET name = EXCLUDED.name, display_order = EXCLUDED.display_order;

NOTIFY pgrst, 'reload schema';
COMMIT;
