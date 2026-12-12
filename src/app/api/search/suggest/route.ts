import { NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { consumeRateLimit, getClientIp } from '@/lib/rate-limit';

const MAX_QUERY_LENGTH = 80;

function escapeLikePattern(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams.get('q')?.trim().slice(0, MAX_QUERY_LENGTH) || '';

  if (q.length < 2) {
    return NextResponse.json({ suggestions: [] });
  }

  try {
    if (!(await consumeRateLimit(createAdminClient(), 'search-suggest', getClientIp(request), 30, 60))) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const pattern = `%${escapeLikePattern(q)}%`;
    const supabase = await createClient();

    // Trigram-based ILIKE matching on title and category names
    const [productsRes, categoriesRes] = await Promise.all([
      supabase
        .from('products')
        .select('id, title, price, listing_type')
        .eq('availability', 'available')
        .ilike('title', pattern)
        .order('title')
        .limit(8),
      supabase
        .from('categories')
        .select('id, name, slug, icon')
        .ilike('name', pattern)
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
