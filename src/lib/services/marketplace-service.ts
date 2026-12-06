import {
  Product,
  Category,
  Subcategory,
  FilterOptions,
  Conversation,
  Message,
  Notification,
  Report,
  Profile,
  Review,
} from '@/types';
import { INITIAL_CATEGORIES, INITIAL_SUBCATEGORIES } from '@/lib/data/categories';
import { MOCK_PRODUCTS, MOCK_USERS, MOCK_REVIEWS } from '@/lib/data/mock-products';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

const STORAGE_KEYS = {
  PRODUCTS: 'campus_market_products',
  CATEGORIES: 'campus_market_categories',
  WISHLIST: 'campus_market_wishlist',
  CONVERSATIONS: 'campus_market_conversations',
  MESSAGES: 'campus_market_messages',
  NOTIFICATIONS: 'campus_market_notifications',
  REPORTS: 'campus_market_reports',
  USERS: 'campus_market_users',
  REVIEWS: 'campus_market_reviews',
};

// Initialize localStorage fallback
function getLocalItem<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setLocalItem<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('LocalStorage error:', e);
  }
}

// In-memory / localStorage cache for seamless instant interaction
let localProducts: Product[] = [];
let localConversations: Conversation[] = [];
let localMessages: Record<string, Message[]> = {};
let localNotifications: Notification[] = [];
let localReports: Report[] = [];
let localUsers: Profile[] = [];
let localReviews: Review[] = [];

export function initLocalData() {
  if (typeof window === 'undefined') return;

  const storedReviews = getLocalItem<Review[]>(STORAGE_KEYS.REVIEWS, []);
  if (storedReviews.length > 0) {
    localReviews = storedReviews;
  } else {
    localReviews = [...MOCK_REVIEWS];
    setLocalItem(STORAGE_KEYS.REVIEWS, localReviews);
  }

  const storedProducts = getLocalItem<Product[]>(STORAGE_KEYS.PRODUCTS, []);
  if (storedProducts.length > 0) {
    const existingIds = new Set(storedProducts.map((p) => p.id));
    const missing = MOCK_PRODUCTS.filter((p) => !existingIds.has(p.id));
    localProducts = [...storedProducts, ...missing].map((p) => {
      const mock = MOCK_PRODUCTS.find((m) => m.id === p.id);
      return {
        ...p,
        area: mock?.area || p.area || 'CBD',
        county: mock?.county || p.county || 'Nairobi',
        pickup_location: mock?.pickup_location || p.pickup_location,
        coverage_area: mock?.coverage_area || p.coverage_area,
        images: mock?.images || p.images,
        is_featured: mock !== undefined ? mock.is_featured : p.is_featured,
        listing_type: p.listing_type || (p.id.startsWith('serv-') ? 'service' : 'product'),
        category:
          p.category ||
          INITIAL_CATEGORIES.find((c) => c.id === p.category_id || c.slug === p.category_id),
        subcategory:
          p.subcategory ||
          INITIAL_SUBCATEGORIES.find((s) => s.id === p.subcategory_id || s.slug === p.subcategory_id),
      };
    });
    setLocalItem(STORAGE_KEYS.PRODUCTS, localProducts);
  } else {
    localProducts = MOCK_PRODUCTS.map((p) => ({
      ...p,
      listing_type: p.listing_type || (p.id.startsWith('serv-') ? 'service' : 'product'),
      category:
        p.category ||
        INITIAL_CATEGORIES.find((c) => c.id === p.category_id || c.slug === p.category_id),
      subcategory:
        p.subcategory ||
        INITIAL_SUBCATEGORIES.find((s) => s.id === p.subcategory_id || s.slug === p.subcategory_id),
    }));
    setLocalItem(STORAGE_KEYS.PRODUCTS, localProducts);
  }

  const storedUsers = getLocalItem<Profile[]>(STORAGE_KEYS.USERS, []);
  if (storedUsers.length > 0) {
    localUsers = storedUsers;
  } else {
    localUsers = [...MOCK_USERS];
    setLocalItem(STORAGE_KEYS.USERS, localUsers);
  }

  const defaultConversations: Conversation[] = [
    {
      id: 'conv-001',
      product_id: 'prod-001',
      buyer_id: 'user-002',
      seller_id: 'user-001',
      last_message_at: '2026-02-28T14:30:00Z',
      last_message_preview: 'Is the HP EliteBook charger original?',
      created_at: '2026-02-28T14:00:00Z',
      product: localProducts.find((p) => p.id === 'prod-001'),
      buyer: localUsers.find((u) => u.id === 'user-002'),
      seller: localUsers.find((u) => u.id === 'user-001'),
      unread_count: 1,
    },
    {
      id: 'conv-002',
      product_id: 'prod-002',
      buyer_id: 'user-001',
      seller_id: 'user-003',
      last_message_at: '2026-03-01T10:00:00Z',
      last_message_preview: 'Hi Kevin, is the study desk still available for pickup today?',
      created_at: '2026-03-01T10:00:00Z',
      product: localProducts.find((p) => p.id === 'prod-002'),
      buyer: localUsers.find((u) => u.id === 'user-001'),
      seller: localUsers.find((u) => u.id === 'user-003'),
      unread_count: 0,
    },
    {
      id: 'conv-003',
      product_id: 'prod-003',
      buyer_id: 'user-004',
      seller_id: 'user-001',
      last_message_at: '2026-03-02T16:20:00Z',
      last_message_preview: 'Great, see you in 10 minutes at the entrance!',
      created_at: '2026-03-02T14:00:00Z',
      product: localProducts.find((p) => p.id === 'prod-003'),
      buyer: localUsers.find((u) => u.id === 'user-004'),
      seller: localUsers.find((u) => u.id === 'user-001'),
      unread_count: 0,
    },
  ];

  localConversations = getLocalItem<Conversation[]>(STORAGE_KEYS.CONVERSATIONS, defaultConversations);
  for (const defC of defaultConversations) {
    if (!localConversations.some((c) => c.id === defC.id)) {
      localConversations.push(defC);
    }
  }
  setLocalItem(STORAGE_KEYS.CONVERSATIONS, localConversations);

  const defaultMessages: Record<string, Message[]> = {
    'conv-001': [
      {
        id: 'msg-001',
        conversation_id: 'conv-001',
        sender_id: 'user-002',
        content: 'Hi Brian! I am interested in the HP EliteBook 840 G5. Is it still available for testing?',
        is_read: true,
        created_at: '2026-02-28T14:00:00Z',
      },
      {
        id: 'msg-002',
        conversation_id: 'conv-001',
        sender_id: 'user-001',
        content: 'Hey Faith! Yes, fully available. We can meet around town around 3 PM today.',
        is_read: true,
        created_at: '2026-02-28T14:15:00Z',
      },
      {
        id: 'msg-003',
        conversation_id: 'conv-001',
        sender_id: 'user-002',
        content: 'Is the HP EliteBook charger original?',
        is_read: false,
        created_at: '2026-02-28T14:30:00Z',
      },
    ],
    'conv-002': [
      {
        id: 'msg-201',
        conversation_id: 'conv-002',
        sender_id: 'user-001',
        content: 'Hi Kevin, is the study desk still available for pickup today?',
        is_read: true,
        created_at: '2026-03-01T10:00:00Z',
      },
    ],
    'conv-003': [
      {
        id: 'msg-301',
        conversation_id: 'conv-003',
        sender_id: 'user-004',
        content: 'Hello! Is the Sony WH-1000XM4 headphone still available?',
        is_read: true,
        created_at: '2026-03-02T14:00:00Z',
      },
      {
        id: 'msg-302',
        conversation_id: 'conv-003',
        sender_id: 'user-001',
        content: 'Hi Mercy! Yes, it is still available.',
        is_read: true,
        created_at: '2026-03-02T14:05:00Z',
      },
      {
        id: 'msg-303',
        conversation_id: 'conv-003',
        sender_id: 'user-004',
        content: 'Awesome. What is the battery health like?',
        is_read: true,
        created_at: '2026-03-02T14:08:00Z',
      },
      {
        id: 'msg-304',
        conversation_id: 'conv-003',
        sender_id: 'user-001',
        content: 'It easily lasts 28-30 hours with ANC turned on. Almost like new.',
        is_read: true,
        created_at: '2026-03-02T14:12:00Z',
      },
      {
        id: 'msg-305',
        conversation_id: 'conv-003',
        sender_id: 'user-004',
        content: 'Does it come with the original carrying case and airplane adapter?',
        is_read: true,
        created_at: '2026-03-02T14:15:00Z',
      },
      {
        id: 'msg-306',
        conversation_id: 'conv-003',
        sender_id: 'user-001',
        content: 'Yes, everything that was in the box is included.',
        is_read: true,
        created_at: '2026-03-02T14:20:00Z',
      },
      {
        id: 'msg-307',
        conversation_id: 'conv-003',
        sender_id: 'user-004',
        content: 'Great. Are there any scratches on the earcups?',
        is_read: true,
        created_at: '2026-03-02T14:25:00Z',
      },
      {
        id: 'msg-308',
        conversation_id: 'conv-003',
        sender_id: 'user-001',
        content: 'No scratches, clean padding and properly sanitised.',
        is_read: true,
        created_at: '2026-03-02T14:30:00Z',
      },
      {
        id: 'msg-309',
        conversation_id: 'conv-003',
        sender_id: 'user-004',
        content: 'Can you do KSh 17,000 for it?',
        is_read: true,
        created_at: '2026-03-02T14:40:00Z',
      },
      {
        id: 'msg-310',
        conversation_id: 'conv-003',
        sender_id: 'user-001',
        content: 'KSh 18,500 is the best I can do considering its condition.',
        is_read: true,
        created_at: '2026-03-02T14:45:00Z',
      },
      {
        id: 'msg-311',
        conversation_id: 'conv-003',
        sender_id: 'user-004',
        content: 'How about KSh 18,000? I can pick it up today.',
        is_read: true,
        created_at: '2026-03-02T14:50:00Z',
      },
      {
        id: 'msg-312',
        conversation_id: 'conv-003',
        sender_id: 'user-001',
        content: 'Alright, KSh 18,000 works if you can meet today.',
        is_read: true,
        created_at: '2026-03-02T14:55:00Z',
      },
      {
        id: 'msg-313',
        conversation_id: 'conv-003',
        sender_id: 'user-004',
        content: 'Deal! Where are you located?',
        is_read: true,
        created_at: '2026-03-02T15:00:00Z',
      },
      {
        id: 'msg-314',
        conversation_id: 'conv-003',
        sender_id: 'user-001',
        content: 'I am in Westlands, near Sarit Centre.',
        is_read: true,
        created_at: '2026-03-02T15:10:00Z',
      },
      {
        id: 'msg-315',
        conversation_id: 'conv-003',
        sender_id: 'user-004',
        content: 'That is super close to me. Can we meet around 4 PM at the food court?',
        is_read: true,
        created_at: '2026-03-02T15:20:00Z',
      },
      {
        id: 'msg-316',
        conversation_id: 'conv-003',
        sender_id: 'user-001',
        content: '4 PM at Java House Sarit Centre works well.',
        is_read: true,
        created_at: '2026-03-02T15:25:00Z',
      },
      {
        id: 'msg-317',
        conversation_id: 'conv-003',
        sender_id: 'user-004',
        content: 'Sounds perfect. Will I be able to pair it with my phone to test ANC and sound?',
        is_read: true,
        created_at: '2026-03-02T15:35:00Z',
      },
      {
        id: 'msg-318',
        conversation_id: 'conv-003',
        sender_id: 'user-001',
        content: 'Yes, absolutely! I will have it charged up so you can test thoroughly.',
        is_read: true,
        created_at: '2026-03-02T15:40:00Z',
      },
      {
        id: 'msg-319',
        conversation_id: 'conv-003',
        sender_id: 'user-004',
        content: 'Thanks Brian, heading there now in a cab.',
        is_read: true,
        created_at: '2026-03-02T16:10:00Z',
      },
      {
        id: 'msg-320',
        conversation_id: 'conv-003',
        sender_id: 'user-001',
        content: 'Great, see you in 10 minutes at the entrance!',
        is_read: true,
        created_at: '2026-03-02T16:20:00Z',
      },
    ],
  };

  localMessages = getLocalItem<Record<string, Message[]>>(STORAGE_KEYS.MESSAGES, defaultMessages);
  for (const [cId, msgs] of Object.entries(defaultMessages)) {
    if (!localMessages[cId] || localMessages[cId].length === 0) {
      localMessages[cId] = msgs;
    }
  }
  setLocalItem(STORAGE_KEYS.MESSAGES, localMessages);

  localNotifications = getLocalItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, [
    {
      id: 'notif-001',
      user_id: 'user-001',
      title: 'New enquiry on HP EliteBook',
      message: 'Faith Chebet sent you a message regarding "HP EliteBook 840 G5".',
      link: '/messages',
      type: 'enquiry',
      is_read: false,
      created_at: '2026-02-28T14:30:00Z',
    },
    {
      id: 'notif-002',
      user_id: 'user-001',
      title: 'Listing approved',
      message: 'Your listing "Casio FX-991EX ClassWiz" is now active on Campus Market.',
      link: '/listings/prod-002',
      type: 'listing_status',
      is_read: true,
      created_at: '2026-02-27T10:00:00Z',
    },
  ]);

  localReports = getLocalItem<Report[]>(STORAGE_KEYS.REPORTS, []);
}

export const MarketplaceService = {
  // 1. PRODUCTS
  async getProducts(filters?: FilterOptions): Promise<Product[]> {
    if (typeof window !== 'undefined') initLocalData();

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        let query = supabase
          .from('products')
          .select(`
            *,
            seller:profiles(*),
            category:categories(*),
            subcategory:subcategories(*),
            images:product_images(*)
          `)
          .eq('availability', filters?.availability || 'available');

        if (filters?.category) {
          query = query.eq('category_id', filters.category);
        }
        if (filters?.subcategory) {
          query = query.eq('subcategory_id', filters.subcategory);
        }
        if (filters?.minPrice !== undefined) {
          query = query.gte('price', filters.minPrice);
        }
        if (filters?.maxPrice !== undefined) {
          query = query.lte('price', filters.maxPrice);
        }
        if (filters?.condition && filters.condition.length > 0) {
          query = query.in('condition', filters.condition);
        }
        if (filters?.is_student_business) {
          query = query.eq('is_student_business', true);
        }

        if (filters?.sort === 'price_asc') {
          query = query.order('price', { ascending: true });
        } else if (filters?.sort === 'price_desc') {
          query = query.order('price', { ascending: false });
        } else if (filters?.sort === 'popular') {
          query = query.order('views_count', { ascending: false });
        } else {
          query = query.order('created_at', { ascending: false });
        }

        const { data, error } = await query;
        if (!error && data) {
          return data as Product[];
        }
        if (error) {
          console.error('Supabase getProducts error:', error);
          return [];
        }
      } catch (err) {
        console.error('Supabase getProducts error:', err);
        return [];
      }
    }

    // Local / In-memory Filtering
    let results = localProducts.length > 0 ? [...localProducts] : [...MOCK_PRODUCTS];

    if (filters?.availability) {
      results = results.filter((p) => p.availability === filters.availability);
    } else {
      results = results.filter((p) => p.availability === 'available');
    }

    if (filters?.listing_type && filters.listing_type !== 'all') {
      results = results.filter((p) => {
        const type = p.listing_type || (p.id.startsWith('serv-') ? 'service' : 'product');
        return type === filters.listing_type;
      });
    }

    if (filters?.category) {
      const qCat = filters.category.toLowerCase().trim();
      const targetCategory = INITIAL_CATEGORIES.find(
        (c) =>
          c.slug.toLowerCase() === qCat ||
          c.id.toLowerCase() === qCat ||
          c.name.toLowerCase() === qCat
      );
      const targetId = targetCategory ? targetCategory.id : filters.category;
      const targetSlug = targetCategory ? targetCategory.slug.toLowerCase() : qCat;

      results = results.filter((p) => {
        const catIdMatch = p.category_id === targetId || p.category_id.toLowerCase() === targetSlug;
        const catSlugMatch = p.category?.slug.toLowerCase() === targetSlug;
        const catNameMatch = p.category?.name.toLowerCase() === qCat;
        return catIdMatch || catSlugMatch || catNameMatch;
      });
    }

    if (filters?.subcategory) {
      const qSub = filters.subcategory.toLowerCase().trim();
      const targetSub = INITIAL_SUBCATEGORIES.find(
        (s) =>
          s.slug.toLowerCase() === qSub ||
          s.id.toLowerCase() === qSub ||
          s.name.toLowerCase() === qSub
      );
      const targetSubId = targetSub ? targetSub.id : filters.subcategory;
      const targetSubSlug = targetSub ? targetSub.slug.toLowerCase() : qSub;

      results = results.filter((p) => {
        const subIdMatch = p.subcategory_id === targetSubId || (p.subcategory_id && p.subcategory_id.toLowerCase() === targetSubSlug);
        const subSlugMatch = p.subcategory?.slug.toLowerCase() === targetSubSlug;
        const subNameMatch = p.subcategory?.name.toLowerCase() === qSub;
        return subIdMatch || subSlugMatch || subNameMatch;
      });
    }

    if (filters?.minPrice !== undefined) {
      results = results.filter((p) => p.price >= (filters.minPrice ?? 0));
    }

    if (filters?.maxPrice !== undefined) {
      results = results.filter((p) => p.price <= (filters.maxPrice ?? Infinity));
    }

    if (filters?.condition && filters.condition.length > 0) {
      results = results.filter((p) => Boolean(p.condition && filters.condition!.includes(p.condition)));
    }

    if (filters?.is_student_business) {
      results = results.filter((p) => p.is_student_business);
    }

    if (filters?.search && filters.search.trim().length > 0) {
      const q = filters.search.toLowerCase().trim();
      results = results.filter((p) => {
        const titleMatch = p.title.toLowerCase().includes(q);
        const descMatch = p.description.toLowerCase().includes(q);
        const brandMatch = p.brand?.toLowerCase().includes(q);
        const keywordMatch = p.keywords?.some((k) => k.toLowerCase().includes(q));
        const locationMatch = p.pickup_location.toLowerCase().includes(q);
        return titleMatch || descMatch || brandMatch || keywordMatch || locationMatch;
      });
    }

    // Sorting
    if (filters?.sort === 'price_asc') {
      results.sort((a, b) => a.price - b.price);
    } else if (filters?.sort === 'price_desc') {
      results.sort((a, b) => b.price - a.price);
    } else if (filters?.sort === 'popular') {
      results.sort((a, b) => b.views_count - a.views_count);
    } else {
      // Default: newest
      results.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }

    return results;
  },

  async getProductById(id: string): Promise<Product | null> {
    if (typeof window !== 'undefined') initLocalData();

    // Check local / fallback first for speed
    const product = (localProducts.length > 0 ? localProducts : MOCK_PRODUCTS).find(
      (p) => p.id === id
    );

    if (product) {
      // Increment view count
      product.views_count += 1;
      setLocalItem(STORAGE_KEYS.PRODUCTS, localProducts);
      return product;
    }

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('products')
          .select(`
            *,
            seller:profiles(*),
            category:categories(*),
            subcategory:subcategories(*),
            images:product_images(*)
          `)
          .eq('id', id)
          .single();

        if (!error && data) {
          // Increment views asynchronously
          supabase.rpc('increment_product_views', { p_id: id }).then();
          return data as Product;
        }
      } catch (err) {
        console.error('Error fetching product by id:', err);
      }
    }

    return null;
  },

  async getFeaturedProducts(limit = 6): Promise<Product[]> {
    const products = await this.getProducts();
    return products.filter((p) => p.is_featured).slice(0, limit);
  },

  async getRecentProducts(limit = 8): Promise<Product[]> {
    const products = await this.getProducts({ sort: 'newest' });
    return products.slice(0, limit);
  },

  async getBestDeals(maxPrice = 3000, limit = 6): Promise<Product[]> {
    const products = await this.getProducts({ maxPrice, sort: 'price_asc' });
    return products.slice(0, limit);
  },

  async getStudentBusinesses(limit = 6): Promise<Product[]> {
    const products = await this.getProducts({ is_student_business: true });
    return products.slice(0, limit);
  },

  async getPopularProducts(limit = 8): Promise<Product[]> {
    const products = await this.getProducts({ sort: 'popular' });
    return products.slice(0, limit);
  },

  async getRelatedProducts(productId: string, categoryId: string, limit = 4): Promise<Product[]> {
    const products = await this.getProducts({ category: categoryId });
    return products.filter((p) => p.id !== productId).slice(0, limit);
  },

  async getSellerProducts(sellerId: string): Promise<Product[]> {
    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('products')
          .select('*, seller:profiles(*), category:categories(*), images:product_images(*)')
          .eq('seller_id', sellerId)
          .order('created_at', { ascending: false });

        if (!error && data) {
          return data as Product[];
        }
        if (error) {
          console.error('Supabase getSellerProducts error:', error);
          return [];
        }
      } catch (err) {
        console.error('Supabase getSellerProducts error:', err);
        return [];
      }
    }

    if (typeof window !== 'undefined') initLocalData();
    const all = localProducts.length > 0 ? localProducts : MOCK_PRODUCTS;
    return all.filter((p) => p.seller_id === sellerId);
  },

  async createProduct(
    productData: Omit<Product, 'id' | 'created_at' | 'updated_at' | 'views_count' | 'enquiries_count'>
  ): Promise<Product> {
    if (typeof window !== 'undefined') initLocalData();

    const newId = `prod-${Date.now()}`;
    const category = INITIAL_CATEGORIES.find((c) => c.id === productData.category_id);
    const subcategory = INITIAL_SUBCATEGORIES.find((s) => s.id === productData.subcategory_id);

    const newProduct: Product = {
      ...productData,
      id: newId,
      views_count: 0,
      enquiries_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      category,
      subcategory,
      images: productData.images.map((img, idx) => ({
        ...img,
        id: `img-${newId}-${idx}`,
        product_id: newId,
      })),
    };

    localProducts.unshift(newProduct);
    setLocalItem(STORAGE_KEYS.PRODUCTS, localProducts);

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        await supabase.from('products').insert([
          {
            id: newProduct.id,
            seller_id: newProduct.seller_id,
            university_id: newProduct.university_id,
            category_id: newProduct.category_id,
            subcategory_id: newProduct.subcategory_id,
            title: newProduct.title,
            description: newProduct.description,
            price: newProduct.price,
            condition: newProduct.condition,
            availability: newProduct.availability,
            pickup_location: newProduct.pickup_location,
            brand: newProduct.brand,
            keywords: newProduct.keywords,
            is_featured: newProduct.is_featured,
            is_student_business: newProduct.is_student_business,
            listing_type: newProduct.listing_type || 'product',
            area: newProduct.area || null,
            county: newProduct.county || null,
            service_pricing_type: newProduct.service_pricing_type || null,
            working_hours: newProduct.working_hours || null,
            coverage_area: newProduct.coverage_area || null,
          },
        ]);
      } catch (err) {
        console.error('Supabase product insert error:', err);
      }
    }

    return newProduct;
  },

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product | null> {
    if (typeof window !== 'undefined') initLocalData();

    const idx = localProducts.findIndex((p) => p.id === id);
    if (idx !== -1) {
      localProducts[idx] = {
        ...localProducts[idx],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      setLocalItem(STORAGE_KEYS.PRODUCTS, localProducts);
      return localProducts[idx];
    }
    return null;
  },

  async deleteProduct(id: string): Promise<boolean> {
    if (typeof window !== 'undefined') initLocalData();

    localProducts = localProducts.filter((p) => p.id !== id);
    setLocalItem(STORAGE_KEYS.PRODUCTS, localProducts);

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        await supabase.from('products').delete().eq('id', id);
      } catch (err) {
        console.error('Supabase product delete error:', err);
      }
    }
    return true;
  },

  // 2. CATEGORIES (Dynamically calculated item counts from actual listings)
  getCategories(): Category[] {
    if (typeof window !== 'undefined') initLocalData();
    const prods = localProducts.length > 0 ? localProducts : MOCK_PRODUCTS;
    return INITIAL_CATEGORIES.map((cat) => {
      const count = prods.filter(
        (p) =>
          p.category_id === cat.id ||
          p.category_id === cat.slug ||
          p.category?.slug === cat.slug ||
          p.category?.id === cat.id
      ).length;
      return {
        ...cat,
        item_count: count,
      };
    });
  },

  getSubcategories(categoryId?: string): Subcategory[] {
    if (!categoryId) return INITIAL_SUBCATEGORIES;
    return INITIAL_SUBCATEGORIES.filter((s) => s.category_id === categoryId);
  },

  // 3. WISHLIST
  getWishlist(userId: string): string[] {
    return getLocalItem<string[]>(`${STORAGE_KEYS.WISHLIST}_${userId}`, ['prod-001', 'prod-004']);
  },

  toggleWishlist(userId: string, productId: string): { saved: boolean; items: string[] } {
    const key = `${STORAGE_KEYS.WISHLIST}_${userId}`;
    const items = getLocalItem<string[]>(key, []);
    const exists = items.includes(productId);

    let updated: string[];
    if (exists) {
      updated = items.filter((id) => id !== productId);
    } else {
      updated = [...items, productId];
    }

    setLocalItem(key, updated);
    return { saved: !exists, items: updated };
  },

  // 4. CONVERSATIONS & MESSAGING
  async getConversations(userId: string): Promise<Conversation[]> {
    if (typeof window !== 'undefined') initLocalData();

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('conversations')
          .select(`
            *,
            product:products(*),
            buyer:profiles!conversations_buyer_id_fkey(*),
            seller:profiles!conversations_seller_id_fkey(*)
          `)
          .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
          .order('last_message_at', { ascending: false });

        if (!error && data) {
          return data as Conversation[];
        }
        if (error) {
          console.error('Supabase getConversations error:', error);
          return [];
        }
      } catch (err) {
        console.error('Supabase getConversations error:', err);
      }
    }

    return localConversations
      .filter((c) => c.buyer_id === userId || c.seller_id === userId)
      .map((conv) => {
        if (!conv.product && conv.product_id) {
          conv.product =
            localProducts.find((p) => p.id === conv.product_id) ||
            MOCK_PRODUCTS.find((p) => p.id === conv.product_id);
        }
        if (!conv.buyer || !conv.buyer.full_name || !conv.buyer.avatar_url) {
          conv.buyer =
            localUsers.find((u) => u.id === conv.buyer_id) ||
            MOCK_USERS.find((u) => u.id === conv.buyer_id);
        }
        if (!conv.seller || !conv.seller.full_name || !conv.seller.avatar_url) {
          conv.seller =
            localUsers.find((u) => u.id === conv.seller_id) ||
            MOCK_USERS.find((u) => u.id === conv.seller_id);
        }
        return conv;
      })
      .sort(
        (a, b) =>
          new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
      );
  },

  async getConversationById(id: string): Promise<Conversation | null> {
    if (typeof window !== 'undefined') initLocalData();

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('conversations')
          .select(`
            *,
            product:products(*),
            buyer:profiles!conversations_buyer_id_fkey(*),
            seller:profiles!conversations_seller_id_fkey(*)
          `)
          .eq('id', id)
          .maybeSingle();

        if (!error && data) {
          return data as Conversation;
        }
      } catch (err) {
        console.error('Supabase getConversationById error:', err);
      }
    }

    const conv = localConversations.find((c) => c.id === id);
    if (!conv) return null;
    if (!conv.product && conv.product_id) {
      conv.product =
        localProducts.find((p) => p.id === conv.product_id) ||
        MOCK_PRODUCTS.find((p) => p.id === conv.product_id);
    }
    if (!conv.buyer || !conv.buyer.full_name || !conv.buyer.avatar_url) {
      conv.buyer =
        localUsers.find((u) => u.id === conv.buyer_id) ||
        MOCK_USERS.find((u) => u.id === conv.buyer_id);
    }
    if (!conv.seller || !conv.seller.full_name || !conv.seller.avatar_url) {
      conv.seller =
        localUsers.find((u) => u.id === conv.seller_id) ||
        MOCK_USERS.find((u) => u.id === conv.seller_id);
    }
    return conv;
  },

  async getMessages(conversationId: string): Promise<Message[]> {
    if (typeof window !== 'undefined') initLocalData();

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conversationId)
          .order('created_at', { ascending: true });

        if (!error && data) {
          return data as Message[];
        }
        if (error) {
          console.error('Supabase getMessages error:', error);
          return [];
        }
      } catch (err) {
        console.error('Supabase getMessages error:', err);
      }
    }

    return localMessages[conversationId] || [];
  },

  async sendMessage(
    conversationId: string,
    senderId: string,
    content: string,
    imageUrl?: string
  ): Promise<Message> {
    if (typeof window !== 'undefined') initLocalData();

    const newMessage: Message = {
      id: `msg-${Date.now()}`,
      conversation_id: conversationId,
      sender_id: senderId,
      content,
      image_url: imageUrl,
      is_read: false,
      created_at: new Date().toISOString(),
    };

    if (!localMessages[conversationId]) {
      localMessages[conversationId] = [];
    }
    localMessages[conversationId].push(newMessage);
    setLocalItem(STORAGE_KEYS.MESSAGES, localMessages);

    // Update conversation last_message
    const conv = localConversations.find((c) => c.id === conversationId);
    if (conv) {
      conv.last_message_at = newMessage.created_at;
      conv.last_message_preview = content;
      setLocalItem(STORAGE_KEYS.CONVERSATIONS, localConversations);

      // Create notification for recipient
      const recipientId = conv.buyer_id === senderId ? conv.seller_id : conv.buyer_id;
      this.createNotification({
        user_id: recipientId,
        title: 'New message received',
        message: content.length > 50 ? `${content.slice(0, 50)}...` : content,
        link: `/messages?id=${conversationId}`,
        type: 'message',
      });
    }

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        await supabase.from('messages').insert({
          id: newMessage.id,
          conversation_id: conversationId,
          sender_id: senderId,
          content,
          image_url: imageUrl || null,
          is_read: false,
        });
        await supabase
          .from('conversations')
          .update({
            last_message_at: newMessage.created_at,
            last_message_preview: content,
          })
          .eq('id', conversationId);
      } catch (err) {
        console.error('Supabase message insert error:', err);
      }
    }

    return newMessage;
  },

  async getOrCreateConversation(
    productId: string,
    buyerId: string,
    sellerId: string
  ): Promise<Conversation> {
    if (typeof window !== 'undefined') initLocalData();

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const { data: existingDb } = await supabase
          .from('conversations')
          .select('*, product:products(*), buyer:profiles!conversations_buyer_id_fkey(*), seller:profiles!conversations_seller_id_fkey(*)')
          .eq('product_id', productId)
          .eq('buyer_id', buyerId)
          .eq('seller_id', sellerId)
          .maybeSingle();

        if (existingDb) {
          return existingDb as Conversation;
        }

        const { data: newDb } = await supabase
          .from('conversations')
          .insert({
            product_id: productId,
            buyer_id: buyerId,
            seller_id: sellerId,
            last_message_at: new Date().toISOString(),
            last_message_preview: 'New conversation',
          })
          .select('*, product:products(*), buyer:profiles!conversations_buyer_id_fkey(*), seller:profiles!conversations_seller_id_fkey(*)')
          .single();

        if (newDb) {
          return newDb as Conversation;
        }
      } catch (err) {
        console.error('Supabase conversation creation error:', err);
      }
    }

    let existing = localConversations.find(
      (c) => c.product_id === productId && c.buyer_id === buyerId && c.seller_id === sellerId
    );

    if (!existing) {
      const product = localProducts.find((p) => p.id === productId);
      const buyer = localUsers.find((u) => u.id === buyerId);
      const seller = localUsers.find((u) => u.id === sellerId);

      existing = {
        id: `conv-${Date.now()}`,
        product_id: productId,
        buyer_id: buyerId,
        seller_id: sellerId,
        last_message_at: new Date().toISOString(),
        last_message_preview: `Hi, I am interested in ${product?.title || 'your listing'}`,
        created_at: new Date().toISOString(),
        product,
        buyer,
        seller,
        unread_count: 0,
      };

      localConversations.unshift(existing);
      setLocalItem(STORAGE_KEYS.CONVERSATIONS, localConversations);

      localMessages[existing.id] = [];
      setLocalItem(STORAGE_KEYS.MESSAGES, localMessages);

      // Notify seller
      this.createNotification({
        user_id: sellerId,
        title: 'New enquiry on listing',
        message: `${buyer?.full_name || 'A buyer'} enquired about "${product?.title}".`,
        link: `/messages?id=${existing.id}`,
        type: 'enquiry',
      });
    }

    return existing;
  },

  // 5. NOTIFICATIONS
  getNotifications(userId: string): Notification[] {
    if (typeof window !== 'undefined') initLocalData();
    return localNotifications.filter((n) => n.user_id === userId);
  },

  createNotification(notif: Omit<Notification, 'id' | 'created_at' | 'is_read'>): Notification {
    const newNotif: Notification = {
      ...notif,
      id: `notif-${Date.now()}`,
      is_read: false,
      created_at: new Date().toISOString(),
    };
    localNotifications.unshift(newNotif);
    setLocalItem(STORAGE_KEYS.NOTIFICATIONS, localNotifications);
    return newNotif;
  },

  markNotificationRead(id: string): void {
    if (typeof window !== 'undefined') initLocalData();
    const notif = localNotifications.find((n) => n.id === id);
    if (notif) {
      notif.is_read = true;
      setLocalItem(STORAGE_KEYS.NOTIFICATIONS, localNotifications);
    }
  },

  markAllNotificationsRead(userId: string): void {
    if (typeof window !== 'undefined') initLocalData();
    localNotifications.forEach((n) => {
      if (n.user_id === userId) n.is_read = true;
    });
    setLocalItem(STORAGE_KEYS.NOTIFICATIONS, localNotifications);
  },

  // 6. REPORTS & MODERATION
  createReport(report: Omit<Report, 'id' | 'created_at' | 'status'>): Report {
    if (typeof window !== 'undefined') initLocalData();
    const newReport: Report = {
      ...report,
      id: `report-${Date.now()}`,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    localReports.unshift(newReport);
    setLocalItem(STORAGE_KEYS.REPORTS, localReports);
    return newReport;
  },

  getAdminMetrics() {
    if (typeof window !== 'undefined') initLocalData();
    const products = localProducts.length > 0 ? localProducts : MOCK_PRODUCTS;
    const users = localUsers.length > 0 ? localUsers : MOCK_USERS;

    const activeListings = products.filter((p) => p.availability === 'available').length;
    const soldListings = products.filter((p) => p.availability === 'sold').length;
    const reportedListings = localReports.filter((r) => r.reported_type === 'product' && r.status === 'pending').length;

    return {
      totalUsers: users.length + 120, // baseline campus student count
      totalListings: products.length,
      activeListings,
      soldListings,
      reportedListings,
    };
  },

  getAdminReports(): Report[] {
    if (typeof window !== 'undefined') initLocalData();
    return localReports;
  },

  updateReportStatus(id: string, status: Report['status'], adminNotes?: string): void {
    if (typeof window !== 'undefined') initLocalData();
    const rep = localReports.find((r) => r.id === id);
    if (rep) {
      rep.status = status;
      rep.admin_notes = adminNotes;
      rep.resolved_at = new Date().toISOString();
      setLocalItem(STORAGE_KEYS.REPORTS, localReports);
    }
  },

  getAdminUsers(): Profile[] {
    if (typeof window !== 'undefined') initLocalData();
    return localUsers.length > 0 ? localUsers : MOCK_USERS;
  },

  toggleUserSuspension(userId: string, suspend: boolean): void {
    if (typeof window !== 'undefined') initLocalData();
    const u = localUsers.find((user) => user.id === userId);
    if (u) {
      u.is_suspended = suspend;
      setLocalItem(STORAGE_KEYS.USERS, localUsers);
    }
  },

  // 7. REVIEWS & RATINGS
  async getSellerReviews(sellerId: string): Promise<Review[]> {
    if (typeof window !== 'undefined') initLocalData();
    const all = localReviews.length > 0 ? localReviews : MOCK_REVIEWS;
    return all.filter((r) => r.seller_id === sellerId);
  },

  async addReview(
    reviewData: Omit<Review, 'id' | 'created_at'>
  ): Promise<Review> {
    if (typeof window !== 'undefined') initLocalData();
    const newRev: Review = {
      ...reviewData,
      id: `rev-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    localReviews.unshift(newRev);
    setLocalItem(STORAGE_KEYS.REVIEWS, localReviews);

    // Update seller's rating & review count
    const seller = localUsers.find((u) => u.id === reviewData.seller_id);
    if (seller) {
      const sellerRevs = localReviews.filter((r) => r.seller_id === seller.id);
      const avg = sellerRevs.reduce((sum, r) => sum + r.rating, 0) / sellerRevs.length;
      seller.rating = Math.round(avg * 10) / 10;
      seller.reviews_count = sellerRevs.length;
      setLocalItem(STORAGE_KEYS.USERS, localUsers);
    }

    // Also notify seller
    this.createNotification({
      user_id: reviewData.seller_id,
      title: 'New Buyer Review',
      message: `${reviewData.reviewer_name} gave you a ${reviewData.rating}-star review: "${reviewData.comment.slice(0, 50)}..."`,
      link: `/listings/${reviewData.product_id || ''}`,
      type: 'enquiry',
    });

    return newRev;
  },

  async getTopRatedProducts(limit = 4): Promise<Product[]> {
    const products = await this.getProducts({ sort: 'rating' });
    return products.slice(0, limit);
  },
};
