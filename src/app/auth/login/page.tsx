'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { isSupabaseConfigured } from '@/lib/supabase/client';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get('returnUrl') || '/dashboard';

  const { login, switchUser, availableUsers } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isSupabase = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const success = await login(email.trim(), password);
    setLoading(false);
    if (success) {
      router.push(returnUrl);
    } else {
      setError(
        isSupabase
          ? 'Invalid email or password. Please try again or create an account.'
          : 'Invalid credentials. Please try again or select a demo account below.'
      );
    }
  };

  const handleDemoSelect = (userId: string) => {
    switchUser(userId);
    router.push(returnUrl);
  };

  return (
    <div className="max-w-sm mx-auto px-4 py-6 space-y-5">
      {/* Header: Just a back arrow and short title */}
      <div className="flex items-center gap-2.5 pb-2.5 border-b border-stone-200">
        <button
          type="button"
          onClick={() => router.back()}
          className="p-1 rounded text-stone-600 hover:text-[#D97745] transition-colors"
          title="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-base sm:text-lg font-bold text-[#242B32]">
          Sign in
        </h1>
        <Link
          href={`/auth/register${returnUrl ? `?returnUrl=${encodeURIComponent(returnUrl)}` : ''}`}
          className="ml-auto text-xs text-[#D97745] font-semibold hover:underline"
        >
          Create account
        </Link>
      </div>

      {error && (
        <div className="p-2.5 rounded-lg bg-red-50 text-xs text-red-600">
          {error}
        </div>
      )}

      {/* Flat Form (No outer box) */}
      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        <div>
          <label className="block font-semibold text-stone-700 mb-1">
            Email address
          </label>
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
          />
        </div>

        <div>
          <label className="block font-semibold text-stone-700 mb-1">
            Password
          </label>
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>{loading ? 'Signing in...' : 'Sign in'}</span>
        </button>
      </form>

      {/* Demo logins (Shown only in development mode when Supabase is not configured) */}
      {!isSupabase && (
        <div className="pt-4 border-t border-stone-200/80 space-y-2">
          <span className="text-[11px] font-semibold text-stone-500 block">
            Quick demo sign in:
          </span>
          <div className="space-y-1.5">
            {availableUsers.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => handleDemoSelect(u.id)}
                className="w-full text-left p-2 rounded-lg border border-stone-200 hover:border-[#D97745] hover:bg-stone-50 flex items-center justify-between text-xs transition-colors"
              >
                <div className="flex items-center gap-2">
                  <img
                    src={u.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80'}
                    alt={u.full_name}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                  <span className="font-medium text-[#242B32]">{u.full_name}</span>
                </div>
                <span className="text-[11px] text-[#D97745] font-semibold">
                  Continue →
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="max-w-sm mx-auto p-8 text-center text-xs text-stone-500">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
