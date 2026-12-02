import React from 'react';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductDetailView from '@/components/products/ProductDetailView';

interface Props {
  params: {
    id: string;
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await MarketplaceService.getProductById(params.id);
  if (!product) {
    return {
      title: 'Listing Not Found | Campus Market',
    };
  }
  return {
    title: `${product.title} - KSh ${product.price} | Campus Market`,
    description: product.description.slice(0, 160),
    openGraph: {
      title: `${product.title} - KSh ${product.price}`,
      description: product.description.slice(0, 160),
      images: product.images?.[0]?.image_url ? [product.images[0].image_url] : [],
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
