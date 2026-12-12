import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { consumeRateLimit } from '@/lib/rate-limit';
import { listingContact } from '@/lib/contact/listing-contact';

export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest, ctx: RouteContext<'/api/listings/[id]/contact'>) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in to see contact details.' }, { status: 401 });

  const { data: buyerProfile, error: buyerProfileError } = await supabase
    .from('profiles')
    .select('phone_number, is_suspended')
    .eq('id', user.id)
    .maybeSingle();
  if (buyerProfileError) {
    return NextResponse.json({ error: 'Could not verify your profile.' }, { status: 500 });
  }
  if (!buyerProfile || buyerProfile.is_suspended) {
    return NextResponse.json({ error: 'Contact not available.' }, { status: 403 });
  }
  if (!buyerProfile.phone_number?.trim()) {
    return NextResponse.json(
      { error: 'Complete your profile with a phone number first.', code: 'profile_incomplete' },
      { status: 403 }
    );
  }

  try {
    const admin = createAdminClient();
    if (!(await consumeRateLimit(admin, 'listing-contact', user.id, 20, 10 * 60))) {
      return NextResponse.json({ error: 'Too many requests. Try again in a few minutes.' }, { status: 429 });
    }

    const { data: listing } = await supabase.from('products').select('seller_id, show_contact_directly').eq('id', id).maybeSingle();
    if (!listing || listing.seller_id === user.id) {
      return NextResponse.json({ error: 'Contact not available.' }, { status: 404 });
    }

    const { data: allowed, error: permissionError } = await supabase.rpc('can_marketplace_chat', {
      buyer: user.id,
      seller: listing.seller_id,
    });
    if (permissionError || allowed !== true) {
      return NextResponse.json({ error: 'Contact not available.' }, { status: 403 });
    }

    const { data: seller, error: sellerError } = await admin
      .from('profiles')
      .select('whatsapp_number, allow_whatsapp, phone_number, allow_phone_calls, is_suspended')
      .eq('id', listing.seller_id)
      .maybeSingle();
    if (sellerError) throw sellerError;
    if (!seller || seller.is_suspended) {
      return NextResponse.json({ error: 'Contact not available.' }, { status: 404 });
    }
    const { whatsapp, phone } = listingContact(seller, Boolean(listing.show_contact_directly));
    if (!whatsapp && !phone) {
      return NextResponse.json({ error: 'Contact not available.' }, { status: 404 });
    }

    return NextResponse.json({ whatsapp, phone }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Listing contact error:', error);
    return NextResponse.json({ error: 'Could not load contact details.' }, { status: 500 });
  }
}
