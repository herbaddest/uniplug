import React, { cache } from 'react';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductDetailView from '@/components/products/ProductDetailView';
import { getImageUrl } from '@/lib/r2/client';
import { createClient } from '@/lib/supabase/server';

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
  const [related, sellerOther] = await Promise.all([
    MarketplaceService.getRelatedProducts(product.id, product.category_id, 4, supabase),
    MarketplaceService.getSellerProducts(product.seller_id, supabase).then((items) =>
      items.filter((item) => item.id !== product.id).slice(0, 4)
    ),
  ]);

  return (
    <ProductDetailView
      product={product}
      relatedProducts={related}
      sellerOtherProducts={sellerOther}
    />
  );
}
