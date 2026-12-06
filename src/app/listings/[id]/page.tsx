import React from 'react';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductDetailView from '@/components/products/ProductDetailView';
import { getImageUrl } from '@/lib/r2/client';

interface Props {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await MarketplaceService.getProductById(params.id);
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
  const product = await MarketplaceService.getProductById(params.id);
  if (!product) {
    notFound();
  }

  const [related, sellerOther] = await Promise.all([
    MarketplaceService.getRelatedProducts(product.id, product.category_id, 4),
    MarketplaceService.getSellerProducts(product.seller_id).then((items) =>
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
