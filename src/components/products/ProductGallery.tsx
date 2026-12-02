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
    <div className="flex flex-col gap-3">
      {/* Main Image Box */}
      <div className="relative aspect-4/3 sm:aspect-square w-full bg-white rounded-xl border border-[#E3DAC9] overflow-hidden shadow-xs flex items-center justify-center">
        <img
          src={defaultList[selectedIndex]?.image_url || defaultList[0].image_url}
          alt={title}
          className="w-full h-full object-contain p-2 hover:scale-105 transition-transform duration-300"
        />
      </div>

      {/* Thumbnails */}
      {defaultList.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          {defaultList.map((img, idx) => (
            <button
              key={img.id || idx}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`relative w-16 h-16 rounded-lg border-2 overflow-hidden bg-white shrink-0 transition-all ${
                selectedIndex === idx
                  ? 'border-[#D97745] ring-2 ring-[#D97745]/20'
                  : 'border-stone-200 opacity-70 hover:opacity-100'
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
