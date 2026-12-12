'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { Product, ProductCondition, ProductAvailability } from '@/types';
import { useAuth } from '@/context/auth-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import { KENYAN_COUNTIES } from '@/lib/data/counties';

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
  const [showContactDirectly, setShowContactDirectly] = useState(false);
  const [county, setCounty] = useState('');
  const [areaTown, setAreaTown] = useState('');
  const [mapPin, setMapPin] = useState('');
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
        setShowContactDirectly(Boolean(p.show_contact_directly));

        if (p.county) {
          setCounty(p.county);
        }
        if (p.area) {
          setAreaTown(p.area);
        }
      }
      setLoading(false);
    }
    loadListing();
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const numPrice = parseInt(price, 10);
    if (isNaN(numPrice) || numPrice <= 0) {
      setError('Please enter a valid price in KSh.');
      return;
    }

    if (!areaTown.trim()) {
      setError('Please specify the area or town.');
      return;
    }

    setSaving(true);
    const combinedLocation = `${areaTown.trim()}, ${county}${mapPin.trim() ? ` (${mapPin.trim()})` : ''}`;

    try {
      const updated = await MarketplaceService.updateProduct(productId, {
        title,
        description,
        price: numPrice,
        condition: product?.listing_type === 'service' ? undefined : condition,
        availability,
        show_contact_directly: showContactDirectly,
        area: areaTown.trim(),
        county,
      });
      if (!updated) throw new Error('Could not update listing.');
      router.push(`/listings/${productId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update listing.');
    } finally {
      setSaving(false);
    }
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
    <div className="mobile-page mobile-stack w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-5 pb-28 sm:pb-8 min-w-0">
      {/* Header */}
      <div className="flex items-center gap-3 pb-3 border-b border-stone-200">
        <button
          type="button"
          onClick={() => router.back()}
          className="p-1 rounded text-stone-600 hover:text-[#D97745] transition-colors"
          title="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-lg font-bold text-[#242B32]">Edit Listing</h1>
      </div>

      {error && (
        <div className="p-2.5 rounded-lg bg-red-50 text-xs text-red-600 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Flat form (No outer boxed card!) */}
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className="block font-semibold text-stone-700 mb-1">Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Price (KSh)</label>
            <input
              type="number"
              required
              min="1"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">Availability</label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value as ProductAvailability)}
              className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer"
            >
              <option value="available">Available</option>
              <option value="sold">Sold</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>
        </div>

        {product.listing_type !== 'service' && (
          <div>
            <label className="block font-semibold text-stone-700 mb-1">Condition</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as ProductCondition)}
              className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer"
            >
              <option value="Brand New">Brand New</option>
              <option value="Like New">Like New</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
              <option value="Refurbished">Refurbished</option>
            </select>
          </div>
        )}

        {/* Location Section: County, Area/Town, Landmark/Map Pin */}
        <div className="pt-2 border-t border-stone-200/80 space-y-3">
          <span className="font-semibold text-stone-800 block text-xs">
            Location
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-600 mb-1 font-medium">County *</label>
              <select
                required
                value={county}
                onChange={(e) => setCounty(e.target.value)}
                className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer"
              >
                <option value="">Select County *</option>
                {KENYAN_COUNTIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-stone-600 mb-1 font-medium">Area / Town *</label>
              <input
                type="text"
                required
                placeholder="e.g. Westlands, CBD, Kilimani"
                value={areaTown}
                onChange={(e) => setAreaTown(e.target.value)}
                className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
              />
            </div>
          </div>

          <div>
            <label className="block text-stone-600 mb-1 font-medium">
              Landmark / Map Pin (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Near Sarit Centre / Behind Gate A"
              value={mapPin}
              onChange={(e) => setMapPin(e.target.value)}
              className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-stone-200/80">
          <label className="block font-semibold text-stone-700 mb-1">Description</label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] resize-none"
          />
        </div>

        <div className="space-y-1 border-t border-stone-100 pt-3">
          <label className="flex items-center gap-2 font-semibold text-stone-700">
            <input type="checkbox" checked={showContactDirectly} onChange={(e) => setShowContactDirectly(e.target.checked)} />
            Show my phone and WhatsApp contact on this listing
          </label>
          <p className="text-stone-500">Account-wide contact permissions also apply. Turning this off does not override an account-wide opt-in.</p>
        </div>

        {/* Buttons: Kept fully above bottom nav and Sell button */}
        <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 border border-stone-200 rounded-lg text-xs font-semibold text-stone-600 hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 bg-[#D97745] hover:bg-[#C26332] text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
