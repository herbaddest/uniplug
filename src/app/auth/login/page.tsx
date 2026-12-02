'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, LogIn, Sparkles, UserCheck, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export default function LoginPage() {
  const router = useRouter();
  const { login, switchUser, availableUsers } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const success = await login(email.trim());
    setLoading(false);
    if (success) {
      router.push('/dashboard');
    } else {
      setError('Invalid student credentials. You can also use the 1-click demo profiles below.');
    }
  };

  const handleDemoSelect = (userId: string) => {
    switchUser(userId);
    router.push('/dashboard');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-8">
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#D97745] bg-white border border-stone-200 px-3 py-1.5 rounded-lg shadow-xs hover:border-[#D97745] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Marketplace</span>
        </Link>
      </div>

      <div className="bg-white border border-[#E3DAC9] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-[#D97745] text-white flex items-center justify-center font-black text-xl mx-auto shadow-sm">
            UP
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-[#242B32]">
            Universal Account Sign In
          </h1>
          <p className="text-xs text-stone-500">
            One account for buying, selling, messaging, and saving listings.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Campus / Student Email
            </label>
            <input
              type="email"
              required
              placeholder="e.g. brian.mwangi@students.uonbi.ac.ke"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-3 rounded-lg text-xs sm:text-sm transition-colors flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        {/* 1-Click Demo Profiles for Rapid Testing */}
        <div className="pt-4 border-t border-stone-100">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#242B32] mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-[#E5B94B]" />
            <span>Instant Demo Profile Selector:</span>
          </div>
          <div className="space-y-2">
            {availableUsers.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => handleDemoSelect(u.id)}
                className="w-full text-left p-2.5 rounded-xl border border-stone-200 hover:border-[#D97745] hover:bg-[#FAF8F5] transition-all flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={u.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80'}
                    alt={u.full_name}
                    className="w-7 h-7 rounded-full object-cover"
                  />
                  <div>
                    <span className="font-bold text-[#242B32] block leading-tight">
                      {u.full_name}
                    </span>
                    <span className="text-[10px] text-stone-400">
                      {u.is_admin ? 'Admin & Tech Seller' : 'Student Seller'}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-[#D97745] bg-[#D97745]/10 px-2 py-0.5 rounded">
                  Login →
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="text-center text-xs text-stone-500">
          Don't have an account?{' '}
          <Link href="/auth/register" className="font-bold text-[#D97745] hover:underline">
            Register Student Account
          </Link>
        </div>
      </div>
    </div>
  );
}
