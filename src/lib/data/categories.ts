import { Category, Subcategory } from '@/types';

export const INITIAL_CATEGORIES: Category[] = [
  // --- PHYSICAL PRODUCT CATEGORIES ---
  {
    id: 'c1000000-0000-0000-0000-000000000001',
    name: 'Phones & Accessories',
    slug: 'phones-accessories',
    icon: 'Smartphone',
    description: 'Smartphones, cases, power banks, chargers & earbuds',
    display_order: 1,
    type: 'product',
  },
  {
    id: 'c1000000-0000-0000-0000-000000000002',
    name: 'Laptops & Technology',
    slug: 'laptops-technology',
    icon: 'Laptop',
    description: 'Laptops, keyboards, monitors, hard drives & accessories',
    display_order: 2,
    type: 'product',
  },
  {
    id: 'c1000000-0000-0000-0000-000000000003',
    name: 'Books & Stationery',
    slug: 'books-stationery',
    icon: 'BookOpen',
    description: 'Course textbooks, past papers, drawing sets & novels',
    display_order: 3,
    type: 'product',
  },
  {
    id: 'c1000000-0000-0000-0000-000000000004',
    name: 'Clothes & Shoes',
    slug: 'clothes-shoes',
    icon: 'Shirt',
    description: 'Hoodies, jackets, sneakers, casual wear, thrift & bags',
    display_order: 4,
    type: 'product',
  },
  {
    id: 'c1000000-0000-0000-0000-000000000005',
    name: 'Room Essentials',
    slug: 'room-essentials',
    icon: 'Home',
    description: 'Mattresses, kettles, hotplates, laundry baskets & bedding',
    display_order: 5,
    type: 'product',
  },
  {
    id: 'c1000000-0000-0000-0000-000000000006',
    name: 'Furniture',
    slug: 'furniture',
    icon: 'Armchair',
    description: 'Study desks, ergonomic study chairs, bookshelves & shoe racks',
    display_order: 6,
    type: 'product',
  },
  {
    id: 'c1000000-0000-0000-0000-000000000007',
    name: 'Electronics',
    slug: 'electronics',
    icon: 'Tv',
    description: 'Bluetooth speakers, small TVs, irons, extension cords & gaming',
    display_order: 7,
    type: 'product',
  },
  {
    id: 'c1000000-0000-0000-0000-000000000008',
    name: 'Other Items',
    slug: 'other-items',
    icon: 'Package',
    description: 'Bicycles, gym gear, lab coats, instruments & tools',
    display_order: 8,
    type: 'product',
  },

  // --- SERVICE & SKILL CATEGORIES ---
  {
    id: 'e1000000-0000-0000-0000-000000000001',
    name: 'Hair, Braids & Barber',
    slug: 'hair-braids-barber',
    icon: 'Scissors',
    description: 'Knotless braids, dreadlocks, hair cuts, styling & barber services',
    display_order: 9,
    type: 'service',
  },
  {
    id: 'e1000000-0000-0000-0000-000000000002',
    name: 'Makeup, Nails & Lashes',
    slug: 'makeup-nails-lashes',
    icon: 'Sparkles',
    description: 'Event makeup, gel nails, acrylics, lash extensions & manicures',
    display_order: 10,
    type: 'service',
  },
  {
    id: 'e1000000-0000-0000-0000-000000000003',
    name: 'Photography & Media',
    slug: 'photography-media',
    icon: 'Camera',
    description: 'Portraits, graduation shoots, event video & product photography',
    display_order: 11,
    type: 'service',
  },
  {
    id: 'e1000000-0000-0000-0000-000000000004',
    name: 'Tech & Device Repair',
    slug: 'tech-repairs',
    icon: 'Wrench',
    description: 'Laptop screens, OS installation, phone repairs & hardware servicing',
    display_order: 12,
    type: 'service',
  },
  {
    id: 'e1000000-0000-0000-0000-000000000005',
    name: 'Tutoring & Academic',
    slug: 'tutoring-academic',
    icon: 'GraduationCap',
    description: 'Math, calculus, programming, revision coaching & writing assistance',
    display_order: 13,
    type: 'service',
  },
  {
    id: 'e1000000-0000-0000-0000-000000000006',
    name: 'Graphic Design & Print',
    slug: 'design-printing',
    icon: 'Paintbrush',
    description: 'Logos, flyers, poster design, hoodie printing & custom merchandise',
    display_order: 14,
    type: 'service',
  },
];

export const INITIAL_SUBCATEGORIES: Subcategory[] = [
  // Phones & Accessories
  { id: 'd1000000-0000-0000-0000-000001000001', category_id: 'c1000000-0000-0000-0000-000000000001', name: 'Smartphones', slug: 'smartphones', display_order: 1 },
  { id: 'd1000000-0000-0000-0000-000001000002', category_id: 'c1000000-0000-0000-0000-000000000001', name: 'Phone Cases & Covers', slug: 'cases-covers', display_order: 2 },
  { id: 'd1000000-0000-0000-0000-000001000003', category_id: 'c1000000-0000-0000-0000-000000000001', name: 'Chargers & Cables', slug: 'chargers-cables', display_order: 3 },
  { id: 'd1000000-0000-0000-0000-000001000004', category_id: 'c1000000-0000-0000-0000-000000000001', name: 'Earphones & Headsets', slug: 'earphones-headsets', display_order: 4 },
  { id: 'd1000000-0000-0000-0000-000001000005', category_id: 'c1000000-0000-0000-0000-000000000001', name: 'Power Banks', slug: 'power-banks', display_order: 5 },

  // Laptops & Technology
  { id: 'd1000000-0000-0000-0000-000002000001', category_id: 'c1000000-0000-0000-0000-000000000002', name: 'Laptops & MacBooks', slug: 'laptops-macbooks', display_order: 1 },
  { id: 'd1000000-0000-0000-0000-000002000002', category_id: 'c1000000-0000-0000-0000-000000000002', name: 'Monitors & Displays', slug: 'monitors-displays', display_order: 2 },
  { id: 'd1000000-0000-0000-0000-000002000003', category_id: 'c1000000-0000-0000-0000-000000000002', name: 'Keyboards & Mice', slug: 'keyboards-mice', display_order: 3 },
  { id: 'd1000000-0000-0000-0000-000002000004', category_id: 'c1000000-0000-0000-0000-000000000002', name: 'Storage & Flash Drives', slug: 'storage-drives', display_order: 4 },
  { id: 'd1000000-0000-0000-0000-000002000005', category_id: 'c1000000-0000-0000-0000-000000000002', name: 'Laptop Bags & Sleeves', slug: 'laptop-bags', display_order: 5 },

  // Books & Stationery
  { id: 'd1000000-0000-0000-0000-000003000001', category_id: 'c1000000-0000-0000-0000-000000000003', name: 'Course Textbooks', slug: 'course-textbooks', display_order: 1 },
  { id: 'd1000000-0000-0000-0000-000003000002', category_id: 'c1000000-0000-0000-0000-000000000003', name: 'Past Papers & Notes', slug: 'past-papers-notes', display_order: 2 },
  { id: 'd1000000-0000-0000-0000-000003000003', category_id: 'c1000000-0000-0000-0000-000000000003', name: 'Novels & Literature', slug: 'novels-literature', display_order: 3 },
  { id: 'd1000000-0000-0000-0000-000003000004', category_id: 'c1000000-0000-0000-0000-000000000003', name: 'Scientific Calculators & Tools', slug: 'calculators-tools', display_order: 4 },

  // Clothes & Shoes
  { id: 'd1000000-0000-0000-0000-000004000001', category_id: 'c1000000-0000-0000-0000-000000000004', name: 'Hoodies & Jackets', slug: 'hoodies-jackets', display_order: 1 },
  { id: 'd1000000-0000-0000-0000-000004000002', category_id: 'c1000000-0000-0000-0000-000000000004', name: 'Sneakers & Casual Shoes', slug: 'sneakers-shoes', display_order: 2 },
  { id: 'd1000000-0000-0000-0000-000004000003', category_id: 'c1000000-0000-0000-0000-000000000004', name: 'T-Shirts & Tops', slug: 'tshirts-tops', display_order: 3 },
  { id: 'd1000000-0000-0000-0000-000004000004', category_id: 'c1000000-0000-0000-0000-000000000004', name: 'Backpacks & Bags', slug: 'backpacks-bags', display_order: 4 },

  // Room Essentials
  { id: 'd1000000-0000-0000-0000-000005000001', category_id: 'c1000000-0000-0000-0000-000000000005', name: 'Bedding & Mattresses', slug: 'bedding-mattresses', display_order: 1 },
  { id: 'd1000000-0000-0000-0000-000005000002', category_id: 'c1000000-0000-0000-0000-000000000005', name: 'Electric Kettles & Hotplates', slug: 'kettles-hotplates', display_order: 2 },
  { id: 'd1000000-0000-0000-0000-000005000003', category_id: 'c1000000-0000-0000-0000-000000000005', name: 'Laundry & Storage Bins', slug: 'laundry-bins', display_order: 3 },
  { id: 'd1000000-0000-0000-0000-000005000004', category_id: 'c1000000-0000-0000-0000-000000000005', name: 'Curtains & Mirrors', slug: 'curtains-mirrors', display_order: 4 },

  // Furniture
  { id: 'd1000000-0000-0000-0000-000006000001', category_id: 'c1000000-0000-0000-0000-000000000006', name: 'Study Tables & Desks', slug: 'tables-desks', display_order: 1 },
  { id: 'd1000000-0000-0000-0000-000006000002', category_id: 'c1000000-0000-0000-0000-000000000006', name: 'Desk Chairs', slug: 'desk-chairs', display_order: 2 },
  { id: 'd1000000-0000-0000-0000-000006000003', category_id: 'c1000000-0000-0000-0000-000000000006', name: 'Shoe Racks & Organizers', slug: 'shoe-racks', display_order: 3 },

  // Electronics
  { id: 'd1000000-0000-0000-0000-000007000001', category_id: 'c1000000-0000-0000-0000-000000000007', name: 'Bluetooth Speakers & Audio', slug: 'speakers-audio', display_order: 1 },
  { id: 'd1000000-0000-0000-0000-000007000002', category_id: 'c1000000-0000-0000-0000-000000000007', name: 'Gaming Consoles & Controllers', slug: 'gaming', display_order: 2 },
  { id: 'd1000000-0000-0000-0000-000007000003', category_id: 'c1000000-0000-0000-0000-000000000007', name: 'Flat Irons & Hair Care', slug: 'irons-hair', display_order: 3 },
  { id: 'd1000000-0000-0000-0000-000007000004', category_id: 'c1000000-0000-0000-0000-000000000007', name: 'Extensions & Adapters', slug: 'extensions', display_order: 4 },

  // Other Items
  { id: 'd1000000-0000-0000-0000-000008000001', category_id: 'c1000000-0000-0000-0000-000000000008', name: 'Bicycles & Skates', slug: 'bicycles', display_order: 1 },
  { id: 'd1000000-0000-0000-0000-000008000002', category_id: 'c1000000-0000-0000-0000-000000000008', name: 'Lab Coats & Medical Gear', slug: 'lab-medical', display_order: 2 },
  { id: 'd1000000-0000-0000-0000-000008000003', category_id: 'c1000000-0000-0000-0000-000000000008', name: 'Sports & Fitness Gear', slug: 'sports-fitness', display_order: 3 },
  { id: 'd1000000-0000-0000-0000-000008000004', category_id: 'c1000000-0000-0000-0000-000000000008', name: 'Musical Instruments', slug: 'instruments', display_order: 4 },
];
