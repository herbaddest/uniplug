export type ProductCondition = 'Brand New' | 'Like New' | 'Good' | 'Fair' | 'Refurbished';
export type ProductAvailability = 'available' | 'sold' | 'unavailable';
export type ListingType = 'product' | 'service';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone_number?: string | null;
  whatsapp_number?: string | null;
  allow_whatsapp: boolean;
  allow_phone_calls: boolean;
  avatar_key?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
  terms_accepted_at?: string | null;
  terms_version?: string | null;
  is_verified_seller?: boolean;
  rating?: number; // 1.0 to 5.0
  reviews_count?: number;
  is_suspended: boolean;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export type PublicProfile = Pick<Profile,
  'id' | 'full_name' | 'avatar_key' | 'avatar_url' | 'bio' | 'is_verified_seller' | 'rating' | 'reviews_count' | 'created_at'
>;

export interface Review {
  id: string;
  seller_id: string;
  reviewer_id: string;
  reviewer_name?: string;
  reviewer_avatar?: string | null;
  rating: number; // 1 to 5
  comment: string;
  product_id?: string | null;
  product_title?: string | null;
  created_at: string;
  reviewer?: PublicProfile;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  description?: string;
  display_order: number;
  item_count?: number;
  type?: 'product' | 'service';
}

export interface Subcategory {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  display_order: number;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_key: string;
  image_url?: string;
  display_order: number;
  is_primary: boolean;
  created_at?: string;
}

export interface Product {
  id: string;
  seller_id: string;
  category_id: string;
  subcategory_id?: string | null;
  title: string;
  description: string;
  price: number; // in KSh (for services: starting price or base rate)
  condition?: ProductCondition | null; // applicable for products
  availability: ProductAvailability;
  listing_type: ListingType; // 'product' | 'service'
  area?: string | null;
  county: string;
  brand?: string | null;
  keywords: string[];
  views_count: number;
  enquiries_count: number;
  rating?: number;
  reviews_count?: number;
  is_featured: boolean;
  is_negotiable?: boolean;
  show_contact_directly?: boolean;
  service_pricing_type?: 'starting_at' | 'fixed' | 'hourly' | 'quote' | null;
  working_hours?: string | null;
  coverage_area?: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  seller?: PublicProfile;
  category?: Category;
  subcategory?: Subcategory;
  images: ProductImage[];
}

export interface Conversation {
  id: string;
  product_id?: string | null;
  buyer_id: string;
  seller_id: string;
  last_message_at: string;
  last_message_preview?: string | null;
  created_at: string;
  product?: Product;
  buyer?: PublicProfile;
  seller?: PublicProfile;
  unread_count?: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  image_key?: string | null;
  image_url?: string | null;
  is_read: boolean;
  created_at: string;
  sender?: Profile;
}

export interface WishlistItem {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
  product?: Product;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  link?: string | null;
  type: 'message' | 'enquiry' | 'listing_status' | 'announcement' | 'moderation';
  is_read: boolean;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  reported_type: 'product' | 'user' | 'conversation';
  target_id: string;
  reason: string;
  details?: string | null;
  status: 'pending' | 'reviewed' | 'dismissed' | 'action_taken';
  admin_notes?: string | null;
  created_at: string;
  resolved_at?: string | null;
  reporter?: PublicProfile;
  product?: Product;
}

export interface FilterOptions {
  category?: string;
  subcategory?: string;
  county?: string;
  area?: string;
  minPrice?: number;
  maxPrice?: number;
  condition?: ProductCondition[];
  availability?: ProductAvailability;
  search?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'popular' | 'rating';
  minRating?: number;
  negotiable?: boolean;
  listing_type?: 'product' | 'service' | 'all';
}

export interface PaginatedProducts {
  products: Product[];
  totalCount: number;
  totalPages: number;
  page: number;
  pageSize: number;
}
