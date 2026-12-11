import {
  Product,
  Category,
  Subcategory,
  FilterOptions,
  Conversation,
  Message,
  Notification,
  Report,
  Review,
  Profile,
  PaginatedProducts,
} from '@/types';
import { INITIAL_CATEGORIES, INITIAL_SUBCATEGORIES } from '@/lib/data/categories';
import { createClient } from '@/lib/supabase/client';

export const MarketplaceService = {
  // 1. PRODUCTS & SERVICES
  async getProducts(
    filters?: FilterOptions,
    page = 1,
    pageSize = 24
  ): Promise<Product[]> {
    const supabase = createClient();
    let query = supabase
      .from('products')
      .select(`
        *,
        seller:public_profiles(*),
        category:categories(*),
        subcategory:subcategories(*),
        images:product_images(*)
      `)
      .eq('availability', filters?.availability || 'available');

    if (filters?.listing_type && filters.listing_type !== 'all') {
      query = query.eq('listing_type', filters.listing_type);
    }
    if (filters?.category) {
      query = query.eq('category_id', filters.category);
    }
    if (filters?.subcategory) {
      query = query.eq('subcategory_id', filters.subcategory);
    }
    if (filters?.county && filters.county !== 'all') {
      query = query.ilike('county', `%${filters.county}%`);
    }
    if (filters?.area) {
      query = query.ilike('area', `%${filters.area}%`);
    }
    if (filters?.minPrice !== undefined) {
      query = query.gte('price', filters.minPrice);
    }
    if (filters?.maxPrice !== undefined) {
      query = query.lte('price', filters.maxPrice);
    }
    if (filters?.negotiable) {
      query = query.eq('is_negotiable', true);
    }
    if (filters?.condition && filters.condition.length > 0) {
      query = query.in('condition', filters.condition);
    }
    if (filters?.search) {
      query = query.or(
        `title.ilike.%${filters.search}%,description.ilike.%${filters.search}%,county.ilike.%${filters.search}%,area.ilike.%${filters.search}%`
      );
    }

    // Sorting
    if (filters?.sort === 'price_asc') {
      query = query.order('price', { ascending: true });
    } else if (filters?.sort === 'price_desc') {
      query = query.order('price', { ascending: false });
    } else if (filters?.sort === 'popular') {
      query = query.order('views_count', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    // Pagination (24 per page default)
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, error } = await query;
    if (error) {
      console.error('Supabase getProducts error:', error.message);
      return [];
    }

    return (data as Product[]) || [];
  },

  async getProductsWithCount(
    filters?: FilterOptions,
    page = 1,
    pageSize = 24
  ): Promise<PaginatedProducts> {
    const supabase = createClient();
    let query = supabase
      .from('products')
      .select(
        `
        *,
        seller:public_profiles(*),
        category:categories(*),
        subcategory:subcategories(*),
        images:product_images(*)
      `,
        { count: 'exact' }
      )
      .eq('availability', filters?.availability || 'available');

    if (filters?.listing_type && filters.listing_type !== 'all') {
      query = query.eq('listing_type', filters.listing_type);
    }
    if (filters?.category) {
      query = query.eq('category_id', filters.category);
    }
    if (filters?.subcategory) {
      query = query.eq('subcategory_id', filters.subcategory);
    }
    if (filters?.county && filters.county !== 'all') {
      query = query.ilike('county', `%${filters.county}%`);
    }
    if (filters?.area) {
      query = query.ilike('area', `%${filters.area}%`);
    }
    if (filters?.minPrice !== undefined) {
      query = query.gte('price', filters.minPrice);
    }
    if (filters?.maxPrice !== undefined) {
      query = query.lte('price', filters.maxPrice);
    }
    if (filters?.negotiable) {
      query = query.eq('is_negotiable', true);
    }
    if (filters?.condition && filters.condition.length > 0) {
      query = query.in('condition', filters.condition);
    }
    if (filters?.search) {
      query = query.or(
        `title.ilike.%${filters.search}%,description.ilike.%${filters.search}%,county.ilike.%${filters.search}%,area.ilike.%${filters.search}%`
      );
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

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, count, error } = await query;
    if (error) {
      console.error('Supabase getProductsWithCount error:', error.message);
      return {
        products: [],
        totalCount: 0,
        totalPages: 1,
        page,
        pageSize,
      };
    }

    const totalCount = count || 0;
    return {
      products: (data as Product[]) || [],
      totalCount,
      totalPages: Math.ceil(totalCount / pageSize) || 1,
      page,
      pageSize,
    };
  },

  async getProductById(id: string): Promise<Product | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        seller:public_profiles(*),
        category:categories(*),
        subcategory:subcategories(*),
        images:product_images(*)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching product by id:', error.message);
      return null;
    }

    if (data) {
      // Async increment views
      supabase.rpc('increment_product_views', { p_id: id }).then();
      return data as Product;
    }

    return null;
  },

  async getFeaturedProducts(limit = 4): Promise<Product[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        seller:public_profiles(*),
        category:categories(*),
        subcategory:subcategories(*),
        images:product_images(*)
      `)
      .eq('availability', 'available')
      .eq('is_featured', true)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Supabase getFeaturedProducts error:', error.message);
      return [];
    }

    return (data as Product[]) || [];
  },

  async getRecentProducts(limit = 4): Promise<Product[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        seller:public_profiles(*),
        category:categories(*),
        subcategory:subcategories(*),
        images:product_images(*)
      `)
      .eq('availability', 'available')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Supabase getRecentProducts error:', error.message);
      return [];
    }

    return (data as Product[]) || [];
  },

  async getSellerProducts(sellerId: string): Promise<Product[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('products')
      .select('*, seller:public_profiles(*), category:categories(*), images:product_images(*)')
      .eq('seller_id', sellerId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase getSellerProducts error:', error.message);
      return [];
    }

    return (data as Product[]) || [];
  },

  async getSellerProfile(sellerId: string): Promise<Profile | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('public_profiles')
      .select('*')
      .eq('id', sellerId)
      .maybeSingle();

    if (error || !data) {
      console.error('Supabase getSellerProfile error:', error?.message);
      return null;
    }

    return data as Profile;
  },

  async createProduct(
    productData: {
      seller_id: string;
      category_id: string;
      subcategory_id?: string | null;
      title: string;
      description: string;
      price: number;
      condition?: string | null;
      availability?: string;
      listing_type: 'product' | 'service';
      area?: string | null;
      county: string;
      brand?: string | null;
      keywords?: string[];
      is_featured?: boolean;
      is_negotiable?: boolean;
      service_pricing_type?: 'starting_at' | 'fixed' | 'hourly' | 'quote' | null;
      working_hours?: string | null;
      coverage_area?: string | null;
      images: { image_key: string; display_order: number; is_primary: boolean }[];
    }
  ): Promise<Product | null> {
    const supabase = createClient();

    const { data: newProd, error: prodErr } = await supabase
      .from('products')
      .insert({
        seller_id: productData.seller_id,
        category_id: productData.category_id,
        subcategory_id: productData.subcategory_id || null,
        title: productData.title,
        description: productData.description,
        price: productData.price,
        condition: productData.condition || null,
        availability: productData.availability || 'available',
        listing_type: productData.listing_type,
        area: productData.area || null,
        county: productData.county,
        brand: productData.brand || null,
        keywords: productData.keywords || [],
        is_featured: productData.is_featured || false,
        is_negotiable: productData.is_negotiable || false,
        service_pricing_type: productData.service_pricing_type || null,
        working_hours: productData.working_hours || null,
        coverage_area: productData.coverage_area || null,
      })
      .select()
      .single();

    if (prodErr || !newProd) {
      console.error('Supabase product insert error:', prodErr?.message);
      throw new Error(prodErr?.message || 'Failed to create listing.');
    }

    // Insert associated images
    if (productData.images && productData.images.length > 0) {
      const imageRecords = productData.images.map((img) => ({
        product_id: newProd.id,
        image_key: img.image_key,
        display_order: img.display_order,
        is_primary: img.is_primary,
      }));

      const { error: imgErr } = await supabase
        .from('product_images')
        .insert(imageRecords);

      if (imgErr) {
        console.error('Supabase product_images insert error:', imgErr.message);
      }
    }

    return this.getProductById(newProd.id);
  },

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('products')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('id').maybeSingle();

    if (error) {
      console.error('Supabase updateProduct error:', error.message);
      throw new Error(error.message);
    }

    return data ? this.getProductById(id) : null;
  },

  async deleteProduct(id: string): Promise<boolean> {
    const supabase = createClient();
    const { data: images } = await supabase
      .from('product_images')
      .select('image_key')
      .eq('product_id', id);
    const keys = (images || []).map((img) => img.image_key);

    const { data, error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) {
      console.error('Supabase product delete error:', error.message);
      return false;
    }
    if (!data) return false;

    if (keys.length > 0) {
      try {
        const response = await fetch('/api/upload/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ keys }),
        });
        if (!response.ok) console.error('Failed to delete R2 objects for product.');
      } catch (err) {
        console.error('Failed to delete R2 objects for product:', err);
      }
    }

    return true;
  },

  // 2. CATEGORIES
  async getCategories(): Promise<Category[]> {
    const supabase = createClient();
    const { data: dbCategories } = await supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true });

    const baseList = (dbCategories && dbCategories.length > 0 ? dbCategories : INITIAL_CATEGORIES) as Category[];

    try {
      const { data: products } = await supabase
        .from('products')
        .select('category_id')
        .eq('availability', 'available');

      const counts: Record<string, number> = {};
      (products || []).forEach((p) => {
        if (p.category_id) {
          counts[p.category_id] = (counts[p.category_id] || 0) + 1;
        }
      });

      return baseList.map((cat) => ({
        ...cat,
        item_count: counts[cat.id] || counts[cat.slug] || 0,
      }));
    } catch {
      return baseList.map((cat) => ({ ...cat, item_count: 0 }));
    }
  },

  getCategoryBySlug(slug: string): Category | undefined {
    return INITIAL_CATEGORIES.find(
      (c) => c.slug.toLowerCase() === slug.toLowerCase()
    );
  },

  // 3. CONVERSATIONS & MESSAGING
  async getConversations(userId: string): Promise<Conversation[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('conversations')
      .select(`
        *,
        product:products(*),
        buyer:public_profiles!conversations_buyer_id_fkey(*),
        seller:public_profiles!conversations_seller_id_fkey(*)
      `)
      .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
      .order('last_message_at', { ascending: false });

    if (error) {
      console.error('Supabase getConversations error:', error.message);
      return [];
    }

    return (data as Conversation[]) || [];
  },

  async getConversationById(id: string): Promise<Conversation | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('conversations')
      .select(`
        *,
        product:products(*),
        buyer:public_profiles!conversations_buyer_id_fkey(*),
        seller:public_profiles!conversations_seller_id_fkey(*)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Supabase getConversationById error:', error.message);
      return null;
    }

    return (data as Conversation) || null;
  },

  async getMessages(conversationId: string): Promise<Message[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Supabase getMessages error:', error.message);
      return [];
    }

    return (data as Message[]) || [];
  },

  async sendMessage(
    conversationId: string,
    senderId: string,
    content: string,
    imageKey?: string
  ): Promise<Message> {
    const supabase = createClient();

    const { data: newMsg, error: msgErr } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_id: senderId,
        content,
        image_key: imageKey || null,
        is_read: false,
      })
      .select()
      .single();

    if (msgErr || !newMsg) {
      console.error('Supabase message insert error:', msgErr?.message);
      throw new Error(msgErr?.message || 'Failed to send message.');
    }

    // Update conversation timestamp & preview
    await supabase
      .from('conversations')
      .update({
        last_message_at: newMsg.created_at,
        last_message_preview: content,
      })
      .eq('id', conversationId);

    return newMsg as Message;
  },

  async getOrCreateConversation(
    productId: string,
    buyerId: string,
    sellerId: string
  ): Promise<Conversation> {
    const supabase = createClient();

    const { data: existing } = await supabase
      .from('conversations')
      .select(`
        *,
        product:products(*),
        buyer:public_profiles!conversations_buyer_id_fkey(*),
        seller:public_profiles!conversations_seller_id_fkey(*)
      `)
      .eq('product_id', productId)
      .eq('buyer_id', buyerId)
      .eq('seller_id', sellerId)
      .maybeSingle();

    if (existing) {
      return existing as Conversation;
    }

    const { data: created, error } = await supabase
      .from('conversations')
      .insert({
        product_id: productId,
        buyer_id: buyerId,
        seller_id: sellerId,
        last_message_at: new Date().toISOString(),
        last_message_preview: 'New conversation started',
      })
      .select(`
        *,
        product:products(*),
        buyer:public_profiles!conversations_buyer_id_fkey(*),
        seller:public_profiles!conversations_seller_id_fkey(*)
      `)
      .single();

    if (error || !created) {
      console.error('Supabase conversation creation error:', error?.message);
      throw new Error(error?.message || 'Failed to start conversation.');
    }

    return created as Conversation;
  },

  // 4. REVIEWS
  async getSellerReviews(sellerId: string): Promise<Review[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('reviews')
      .select('*, reviewer:public_profiles(*)')
      .eq('seller_id', sellerId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase getSellerReviews error:', error.message);
      return [];
    }

    return (data as Review[]) || [];
  },

  async createReview(reviewData: {
    seller_id: string;
    reviewer_id: string;
    rating: number;
    comment: string;
    product_id?: string;
    product_title?: string;
    reviewer_name?: string;
    reviewer_avatar?: string | null;
  }): Promise<Review> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('reviews')
      .insert({
        seller_id: reviewData.seller_id,
        reviewer_id: reviewData.reviewer_id,
        rating: reviewData.rating,
        comment: reviewData.comment,
        product_id: reviewData.product_id || null,
      })
      .select('*, reviewer:public_profiles(*)')
      .single();

    if (error || !data) {
      console.error('Supabase createReview error:', error?.message);
      throw new Error(error?.message || 'Failed to submit review.');
    }

    return data as Review;
  },

  async addReview(reviewData: {
    seller_id: string;
    reviewer_id: string;
    rating: number;
    comment: string;
    product_id?: string;
    product_title?: string;
    reviewer_name?: string;
    reviewer_avatar?: string | null;
  }): Promise<Review> {
    return this.createReview(reviewData);
  },

  // 5. SAFETY & MODERATION
  async createReport(reportData: {
    reporter_id: string;
    reported_type: 'product' | 'user' | 'conversation';
    target_id: string;
    reason: string;
    details?: string;
  }): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase.from('reports').insert(reportData);

    if (error) {
      console.error('Supabase createReport error:', error.message);
      return false;
    }

    return true;
  },

  async getRelatedProducts(
    productId: string,
    categoryId: string,
    limit = 4
  ): Promise<Product[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        seller:public_profiles(*),
        category:categories(*),
        subcategory:subcategories(*),
        images:product_images(*)
      `)
      .eq('category_id', categoryId)
      .neq('id', productId)
      .eq('availability', 'available')
      .limit(limit);

    if (error) {
      console.error('Supabase getRelatedProducts error:', error.message);
      return [];
    }

    return (data as Product[]) || [];
  },

  async blockUser(userId: string, blockedUserId: string): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase
      .from('blocked_users')
      .insert({ user_id: userId, blocked_user_id: blockedUserId });

    if (error?.code === '23505') return true;
    if (error) {
      console.error('Supabase blockUser error:', error.message);
      return false;
    }

    return true;
  },

  // 6. NOTIFICATIONS
  async createNotification(notification: {
    user_id: string;
    title: string;
    message: string;
    link?: string;
    type: 'message' | 'enquiry' | 'listing_status' | 'announcement' | 'moderation';
  }): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase.from('notifications').insert(notification);
    return !error;
  },

  async getNotifications(userId: string): Promise<Notification[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase getNotifications error:', error.message);
      return [];
    }

    return (data as Notification[]) || [];
  },

  async markNotificationRead(id: string): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);

    return !error;
  },

  async markAllNotificationsRead(userId: string): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId);

    return !error;
  },

  // 7. WISHLIST
  async getWishlist(userId: string): Promise<string[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('wishlist')
      .select('product_id')
      .eq('user_id', userId);

    if (error || !data) return [];
    return data.map((item) => item.product_id);
  },

  async toggleWishlist(
    userId: string,
    productId: string
  ): Promise<{ saved: boolean; items: string[] }> {
    const supabase = createClient();
    const { data: existing } = await supabase
      .from('wishlist')
      .select('id')
      .eq('user_id', userId)
      .eq('product_id', productId)
      .maybeSingle();

    if (existing) {
      await supabase.from('wishlist').delete().eq('id', existing.id);
      const items = await this.getWishlist(userId);
      return { saved: false, items };
    } else {
      await supabase.from('wishlist').insert({ user_id: userId, product_id: productId });
      const items = await this.getWishlist(userId);
      return { saved: true, items };
    }
  },

  // 6. ADMIN OPERATIONS
  async getAdminMetrics() {
    const supabase = createClient();
    const [
      { count: totalUsers },
      { count: totalListings },
      { count: activeListings },
      { count: soldListings },
      { count: reportedListings },
    ] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('products').select('*', { count: 'exact', head: true }),
      supabase.from('products').select('*', { count: 'exact', head: true }).eq('availability', 'available'),
      supabase.from('products').select('*', { count: 'exact', head: true }).eq('availability', 'sold'),
      supabase.from('reports').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    ]);

    return {
      totalUsers: totalUsers || 0,
      totalListings: totalListings || 0,
      activeListings: activeListings || 0,
      soldListings: soldListings || 0,
      reportedListings: reportedListings || 0,
    };
  },

  async getAdminUsers(): Promise<Profile[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase getAdminUsers error:', error.message);
      return [];
    }

    return (data as Profile[]) || [];
  },

  async getAdminProducts(): Promise<Product[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('products')
      .select('*, seller:public_profiles(*), category:categories(*), images:product_images(*)')
      .order('created_at', { ascending: false });
    if (error) console.error('Supabase getAdminProducts error:', error.message);
    return (data as Product[] | null) ?? [];
  },

  async getAdminReports(): Promise<Report[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('reports')
      .select('*, reporter:public_profiles(*)')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase getAdminReports error:', error.message);
      return [];
    }

    return (data as Report[]) || [];
  },

  async toggleUserSuspend(userId: string, isSuspended: boolean): Promise<boolean> {
    const supabase = createClient();
    const { data, error } = await supabase.rpc('set_marketplace_suspension', {
      target_id: userId,
      suspended: isSuspended,
    });
    return !error && data === true;
  },

  async toggleUserSuspension(userId: string, isSuspended: boolean): Promise<boolean> {
    return this.toggleUserSuspend(userId, isSuspended);
  },

  async resolveReport(
    reportId: string,
    status: 'reviewed' | 'dismissed' | 'action_taken',
    adminNotes?: string
  ): Promise<boolean> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('reports')
      .update({
        status,
        admin_notes: adminNotes || null,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', reportId)
      .select('id').maybeSingle();

    return !error && Boolean(data);
  },

  async updateReportStatus(
    reportId: string,
    status: 'reviewed' | 'dismissed' | 'action_taken',
    adminNotes?: string
  ): Promise<boolean> {
    return this.resolveReport(reportId, status, adminNotes);
  },
};
