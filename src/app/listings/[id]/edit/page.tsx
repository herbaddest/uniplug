'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Edit, AlertCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Product, ProductCondition, ProductAvailability } from '@/types';
import { useAuth } from '@/context/auth-context';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';
import { MarketplaceService } from '@/lib/services/marketplace-service';

export default function EditListingPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params?.id as string;
  const { user } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('Good');
  const [availability, setAvailability] = useState<ProductAvailability>('available');
  const [pickupLocation, setPickupLocation] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadListing() {
      if (!productId) return;
      const p = await MarketplaceService.getProductById(productId);
      if (p) {
        setProduct(p);
        setTitle(p.title);
        setDescription(p.description);
        setPrice(p.price.toString());
        if (p.condition) {
          setCondition(p.condition);
        }
        setAvailability(p.availability);
        setPickupLocation(p.pickup_location);
      }
      setLoading(false);
    }
    loadListing();
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const numPrice = parseInt(price, 10);
    if (isNaN(numPrice) || numPrice < 0) {
      setError('Please enter a valid price in KSh.');
      return;
    }

    setSaving(true);
    await MarketplaceService.updateProduct(productId, {
      title,
      description,
      price: numPrice,
      condition,
      availability,
      pickup_location: pickupLocation,
    });
    setSaving(false);
    router.push(`/listings/${productId}`);
  };

  if (loading) {
    return <div className="text-center py-16 text-xs text-stone-500">Loading listing...</div>;
  }

  if (!product) {
    return (
      <div className="text-center py-16">
        <p className="text-xs text-stone-500 mb-3">Listing not found.</p>
        <Link href="/dashboard" className="text-xs font-bold text-[#D97745]">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between pb-4 border-b border-[#E3DAC9]">
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard?tab=listings"
            className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-stone-600"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-xl font-bold text-[#242B32]">Edit Listing</h1>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-[#E3DAC9] space-y-4">
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Price (KSh)</label>
            <input
              type="number"
              required
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Availability</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value as ProductAvailability)}
              className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer"
            >
              <option value="available">Available</option>
              <option value="sold">Sold</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">Condition</label>
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value as ProductCondition)}
            className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer"
          >
            <option value="Brand New">Brand New</option>
            <option value="Like New">Like New</option>
            <option value="Good">Good</option>
            <option value="Fair">Fair</option>
            <option value="Refurbished">Refurbished</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">Campus Pickup Location</label>
          <input
            type="text"
            required
            value={pickupLocation}
            onChange={(e) => setPickupLocation(e.target.value)}
            className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">Description</label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] resize-none"
          />
        </div>

        <div className="pt-2 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 border border-stone-200 rounded-lg text-xs font-bold text-stone-600 hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2 bg-[#D97745] hover:bg-[#C26332] text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
