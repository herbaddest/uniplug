import React, { cache } from 'react';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductDetailView from '@/components/products/ProductDetailView';
import { getImageUrl } from '@/lib/r2/client';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { listingContact } from '@/lib/contact/listing-contact';

interface Props {
  params: Promise<{ id: string }>;
}

const getListing = cache(async (id: string) => MarketplaceService.getProductById(id, await createClient()));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await getListing(id);
  if (!product) {
    return {
      title: 'Listing Not Found | UniPlug',
    };
  }
  const ogImage = product.images?.[0] ? getImageUrl(product.images[0]) : undefined;
  return {
    title: `${product.title} - KSh ${product.price} | UniPlug`,
    description: product.description.slice(0, 160),
    openGraph: {
      title: `${product.title} - KSh ${product.price} | UniPlug`,
      description: product.description.slice(0, 160),
      images: ogImage ? [ogImage] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params;
  const product = await getListing(id);
  if (!product) {
    notFound();
  }

  const supabase = await createClient();
  const relatedProducts = await MarketplaceService.getRelatedProducts(product.id, product.category_id, 4, supabase);

  // Only the availability flags leave the server; contact details remain
  // behind the authenticated, rate-limited contact endpoint.
  let canShowContact = false;
  let canShowWhatsapp: boolean | null = null;
  try {
    const { data: seller, error } = await createAdminClient()
      .from('profiles')
      .select('whatsapp_number, allow_whatsapp, phone_number, allow_phone_calls')
      .eq('id', product.seller_id)
      .maybeSingle();
    if (error) throw error;
    const contact = listingContact(seller, Boolean(product.show_contact_directly));
    canShowWhatsapp = Boolean(contact.whatsapp);
    canShowContact = Boolean(contact.whatsapp || contact.phone);
  } catch (error) {
    console.error('Contact availability check failed:', error);
  }

  return (
    <ProductDetailView
      product={product}
      relatedProducts={relatedProducts}
      canShowContact={canShowContact}
      canShowWhatsapp={canShowWhatsapp}
    />
  );
}
