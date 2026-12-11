import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// In-memory rate limit: 30 requests per IP per minute
const rateMap = new Map<string, { count: number; resetAt: number }>();
const MAX_REQ = 30;
const WINDOW_MS = 60 * 1000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (entry && now < entry.resetAt) {
    if (entry.count >= MAX_REQ) return false;
    entry.count++;
    return true;
  }
  rateMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  return true;
}

export async function GET(request: Request) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';

  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  const url = new URL(request.url);
  const q = url.searchParams.get('q')?.trim() || '';

  if (q.length < 2) {
    return NextResponse.json({ suggestions: [] });
  }

  try {
    const supabase = await createClient();

    // Trigram-based ILIKE matching on title and category names
    const [productsRes, categoriesRes] = await Promise.all([
      supabase
        .from('products')
        .select('id, title, price, listing_type')
        .eq('availability', 'available')
        .ilike('title', `%${q}%`)
        .order('title')
        .limit(8),
      supabase
        .from('categories')
        .select('id, name, slug, icon')
        .ilike('name', `%${q}%`)
        .limit(5),
    ]);

    const products = (productsRes.data || []).map((p: any) => ({
      type: 'listing' as const,
      id: p.id,
      title: p.title,
      price: p.price,
      listing_type: p.listing_type,
    }));

    const categories = (categoriesRes.data || []).map((c: any) => ({
      type: 'category' as const,
      id: c.id,
      title: c.name,
      slug: c.slug,
      icon: c.icon,
    }));

    // Listings first, then categories, cap at 8 total
    const suggestions = [...products, ...categories].slice(0, 8);

    return NextResponse.json({ suggestions });
  } catch (err) {
    console.error('Search suggest error:', err);
    return NextResponse.json({ suggestions: [] });
  }
}
