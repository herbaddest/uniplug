'use client';

import React, { useState } from 'react';
import { ProductImage } from '@/types';

interface ProductGalleryProps {
  images: ProductImage[];
  title: string;
}

export default function ProductGallery({ images, title }: ProductGalleryProps) {
  const defaultList =
    images && images.length > 0
      ? images
      : [
          {
            id: 'default',
            product_id: 'default',
            image_url:
              'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=800&q=80',
            display_order: 0,
            is_primary: true,
          },
        ];

  const [selectedIndex, setSelectedIndex] = useState(0);

  return (
    <div className="flex flex-col gap-2.5">
      {/* Compact Main Image Box */}
      <div className="relative aspect-4/3 max-h-[340px] sm:max-h-[380px] w-full bg-[#F6F1E8]/40 rounded-xl border border-[#E3DAC9] overflow-hidden flex items-center justify-center">
        <img
          src={defaultList[selectedIndex]?.image_url || defaultList[0].image_url}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-200"
        />
      </div>

      {/* Thumbnails */}
      {defaultList.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {defaultList.map((img, idx) => (
            <button
              key={img.id || idx}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`relative w-12 h-12 rounded-lg border-2 overflow-hidden bg-white shrink-0 transition-all ${
                selectedIndex === idx
                  ? 'border-[#D97745]'
                  : 'border-stone-200 opacity-60 hover:opacity-100'
              }`}
            >
              <img
                src={img.image_url}
                alt={`${title} thumbnail ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
