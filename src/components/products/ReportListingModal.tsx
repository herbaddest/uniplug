'use client';

import React, { useState } from 'react';
import { X, AlertTriangle, CheckCircle } from 'lucide-react';
import { Product } from '@/types';
import { useAuth } from '@/context/auth-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';

interface ReportListingModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
}

export default function ReportListingModal({
  product,
  isOpen,
  onClose,
}: ReportListingModalProps) {
  const { user } = useAuth();
  const [reason, setReason] = useState('Suspected Scam or Fraud');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const reasons = [
    'Suspected Scam or Fraud',
    'Counterfeit or Fake item',
    'Item already sold or unavailable',
    'Inappropriate or prohibited item',
    'Misleading description or fake price',
    'Duplicate listing / Spam',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!user) {
      setError('Sign in to report this listing.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const saved = await MarketplaceService.createReport({
        reporter_id: user.id,
        reported_type: 'product',
        target_id: product.id,
        reason,
        details: details.trim(),
      });
      if (!saved) throw new Error('Report not saved');
      setSubmitted(true);
    } catch {
      setError('Could not submit the report. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 max-md:p-2.5">
      <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-stone-200">
        <div className="p-4 bg-[#FAF8F5] border-b border-[#E3DAC9] flex items-center justify-between max-md:p-3">
          <div className="flex items-center gap-2 text-red-600 font-bold text-sm">
            <AlertTriangle className="w-4 h-4" />
            <span>Report This Listing</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center">
            <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
            <h4 className="font-bold text-stone-800 text-base mb-1">Report Submitted</h4>
            <p className="text-xs text-stone-500 mb-6">
              Thank you for keeping UniPlug safe. Our moderation team will review this listing shortly.
            </p>
            <button
              onClick={() => {
                setSubmitted(false);
                onClose();
              }}
              className="mobile-action bg-[#242B32] text-white text-xs font-bold px-5 py-2 rounded-lg"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 max-md:p-3">
            <p className="text-xs text-stone-600 mb-4">
              Reporting: <strong className="text-[#242B32]">{product.title}</strong>
            </p>

            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Reason for Report
            </label>
            <div className="space-y-1.5 mb-4">
              {reasons.map((r) => (
                <label
                  key={r}
                  className="flex items-center gap-2 p-2 border border-stone-200 rounded-lg text-xs cursor-pointer hover:bg-stone-50"
                >
                  <input
                    type="radio"
                    name="report_reason"
                    checked={reason === r}
                    onChange={() => setReason(r)}
                    className="accent-[#D97745]"
                  />
                  <span>{r}</span>
                </label>
              ))}
            </div>

            <label className="block text-xs font-bold text-stone-700 mb-1">
              Additional Details (Optional)
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Provide any context that helps moderators evaluate this listing..."
              className="w-full text-xs p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] resize-none mb-4"
            />

            {error && <p role="alert" className="mb-3 text-xs text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="mobile-action flex-1 py-2 text-xs font-bold text-stone-600 border border-stone-200 rounded-lg hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {submitting ? 'Submitting…' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
