'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Upload,
  X,
  PlusCircle,
  AlertCircle,
  Tag,
  MapPin,
  CheckCircle,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';
import { ProductCondition, ProductAvailability } from '@/types';
import { useAuth } from '@/context/auth-context';
import { INITIAL_CATEGORIES, INITIAL_SUBCATEGORIES } from '@/lib/data/categories';
import { MarketplaceService } from '@/lib/services/marketplace-service';

export default function SellPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('Good');
  const [pickupLocation, setPickupLocation] = useState('Main Campus, Student Center Ground Floor');
  const [brand, setBrand] = useState('');
  const [keywords, setKeywords] = useState('');
  const [isStudentBusiness, setIsStudentBusiness] = useState(false);

  // Images state
  const [images, setImages] = useState<string[]>([]);
  const [imageError, setImageError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const conditions: ProductCondition[] = [
    'Brand New',
    'Like New',
    'Good',
    'Fair',
    'Refurbished',
  ];

  const availableSubcategories = INITIAL_SUBCATEGORIES.filter(
    (s) => s.category_id === categoryId
  );

  const samplePickupLocations = [
    'Main Campus, Student Center Ground Floor',
    'Main Campus, Taifa Hall Walkway',
    'Main Campus, JKML Library Main Gate',
    'Main Campus, Hall 9 / Hall 4 Hostels',
    'Chiromo Campus, Science Complex Gate',
    'Kenya Science Campus, Main Reception',
  ];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError('');
    if (!e.target.files) return;

    const files = Array.from(e.target.files);
    if (images.length + files.length > 5) {
      setImageError('You can upload a maximum of 5 images per listing.');
      return;
    }

    files.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        setImageError('Please select valid image files only (PNG, JPG, JPEG).');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setImageError('Each image must be under 5MB.');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImages((prev) => [...prev, event.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!isAuthenticated || !user) {
      setFormError('You must be signed in to post a listing.');
      return;
    }

    if (!title.trim() || title.length < 5) {
      setFormError('Please provide a title with at least 5 characters.');
      return;
    }

    if (!categoryId) {
      setFormError('Please select a category for your item.');
      return;
    }

    const numPrice = parseInt(price, 10);
    if (isNaN(numPrice) || numPrice < 0) {
      setFormError('Please enter a valid price in KSh.');
      return;
    }

    if (!description.trim() || description.length < 15) {
      setFormError('Please provide a description with at least 15 characters.');
      return;
    }

    if (!pickupLocation.trim()) {
      setFormError('Please specify a campus pickup location.');
      return;
    }

    setIsSubmitting(true);
    try {
      // Default placeholder image if user didn't upload any
      const finalImages =
        images.length > 0
          ? images.map((url, idx) => ({
              id: `img-${Date.now()}-${idx}`,
              product_id: '',
              image_url: url,
              display_order: idx,
              is_primary: idx === 0,
            }))
          : [
              {
                id: `img-${Date.now()}-0`,
                product_id: '',
                image_url:
                  'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80',
                display_order: 0,
                is_primary: true,
              },
            ];

      const splitKeywords = keywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);

      const created = await MarketplaceService.createProduct({
        seller_id: user.id,
        university_id: user.university_id,
        category_id: categoryId,
        subcategory_id: subcategoryId || null,
        title: title.trim(),
        description: description.trim(),
        price: numPrice,
        original_price: originalPrice ? parseInt(originalPrice, 10) : undefined,
        condition,
        availability: 'available',
        pickup_location: pickupLocation.trim(),
        brand: brand.trim() || null,
        keywords: splitKeywords,
        is_featured: false,
        is_student_business: isStudentBusiness,
        seller: user,
        images: finalImages,
      });

      router.push(`/listings/${created.id}`);
    } catch (err) {
      console.error('Error posting listing:', err);
      setFormError('Failed to post listing. Please check your inputs and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between pb-4 border-b border-[#E3DAC9]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="p-2 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-[#D97745] hover:border-[#D97745] transition-colors shrink-0"
            title="Go back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D97745] mb-0.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verified Seller Account</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#242B32] tracking-tight">
              Post an Item for Sale
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Direct peer listing. No platform cuts. Connect directly with campus buyers.
            </p>
          </div>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Please sign in or select a demo student profile to create a listing.</span>
          </div>
          <button
            onClick={() => router.push('/auth/login')}
            className="font-bold underline text-amber-900 ml-4 shrink-0"
          >
            Sign In Now
          </button>
        </div>
      )}

      {formError && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Product Images */}
        <div className="bg-white p-5 rounded-2xl border border-[#E3DAC9] shadow-xs space-y-3">
          <div>
            <label className="block text-xs font-bold text-[#242B32] uppercase tracking-wider mb-0.5">
              Product Images (Up to 5)
            </label>
            <p className="text-[11px] text-stone-400">
              Clear photos increase inquiries and buyer trust significantly.
            </p>
          </div>

          {imageError && (
            <p className="text-xs text-red-600 font-semibold">{imageError}</p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {images.map((imgUrl, index) => (
              <div
                key={index}
                className="relative aspect-square rounded-xl overflow-hidden border border-stone-200 group"
              >
                <img
                  src={imgUrl}
                  alt={`Upload ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  className="absolute top-1.5 right-1.5 p-1 rounded-full bg-red-600 text-white shadow-md hover:bg-red-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                {index === 0 && (
                  <span className="absolute bottom-1 left-1 bg-stone-900/80 text-white text-[9px] px-1.5 py-0.5 rounded">
                    Primary Cover
                  </span>
                )}
              </div>
            ))}

            {images.length < 5 && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-stone-300 hover:border-[#D97745] flex flex-col items-center justify-center p-3 text-center cursor-pointer transition-colors bg-stone-50 hover:bg-[#F6F1E8]/40">
                <Upload className="w-6 h-6 text-[#D97745] mb-1" />
                <span className="text-[11px] font-bold text-[#242B32]">Upload Photo</span>
                <span className="text-[9px] text-stone-400">PNG, JPG up to 5MB</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* Section 2: Core Details */}
        <div className="bg-white p-5 rounded-2xl border border-[#E3DAC9] shadow-xs space-y-4">
          <h3 className="text-xs font-bold text-[#242B32] uppercase tracking-wider pb-2 border-b border-stone-100">
            Item Details
          </h3>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Listing Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Casio FX-991EX Scientific Calculator or HP EliteBook 840 G5"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Category *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setSubcategoryId('');
                }}
                className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer"
              >
                <option value="">Select Category</option>
                {INITIAL_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Subcategory (Optional)
              </label>
              <select
                value={subcategoryId}
                disabled={!categoryId}
                onChange={(e) => setSubcategoryId(e.target.value)}
                className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer disabled:bg-stone-100"
              >
                <option value="">All Subcategories</option>
                {availableSubcategories.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Condition */}
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-2">
              Item Condition *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {conditions.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setCondition(c)}
                  className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors ${
                    condition === c
                      ? 'bg-[#242B32] text-white border-[#242B32]'
                      : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Pricing in KSh */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Selling Price (KSh) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">
                  KSh
                </span>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="e.g. 2500"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full text-xs sm:text-sm p-3 pl-12 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Original Retail Price (Optional for Discount Badge)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">
                  KSh
                </span>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 3500"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  className="w-full text-xs sm:text-sm p-3 pl-12 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Full Description *
            </label>
            <textarea
              required
              rows={4}
              placeholder="Describe condition, specifications, usage duration, accessories included, and why you are selling..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] resize-none"
            />
          </div>
        </div>

        {/* Section 3: Campus Location & Extras */}
        <div className="bg-white p-5 rounded-2xl border border-[#E3DAC9] shadow-xs space-y-4">
          <h3 className="text-xs font-bold text-[#242B32] uppercase tracking-wider pb-2 border-b border-stone-100">
            Campus Meetup & Discovery
          </h3>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Campus Pickup Location *
            </label>
            <input
              type="text"
              required
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
            {/* Quick Suggestion Pills */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {samplePickupLocations.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setPickupLocation(loc)}
                  className="text-[10px] bg-stone-100 hover:bg-[#F6F1E8] text-stone-700 px-2 py-1 rounded transition-colors"
                >
                  {loc.split(',')[1] || loc}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Brand or Manufacturer (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Apple, Casio, HP, Nike, Ramtons"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Search Keywords (Comma separated)
              </label>
              <input
                type="text"
                placeholder="e.g. hostel, calculus, charger, uon"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
              />
            </div>
          </div>

          {/* Student Business Toggle */}
          <div className="pt-3 border-t border-stone-100">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isStudentBusiness}
                onChange={(e) => setIsStudentBusiness(e.target.checked)}
                className="mt-0.5 rounded text-[#D97745] focus:ring-[#D97745]"
              />
              <div>
                <span className="text-xs font-bold text-[#242B32] block">
                  Tag as Student Business / Campus Entrepreneur
                </span>
                <span className="text-[11px] text-stone-500">
                  Select if you manufacture, customize merch, bake, provide campus tech support, or sell as an ongoing student business.
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-3.5 px-6 rounded-xl text-sm flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50 active:scale-98"
          >
            <PlusCircle className="w-5 h-5" />
            <span>{isSubmitting ? 'Publishing Listing...' : 'Publish Listing to Campus Market'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
