'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { Profile } from '@/types';
import { createClient } from '@/lib/supabase/client';

interface AuthContextType {
  user: Profile | null;
  session: Session | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  login: (
    email: string,
    password?: string
  ) => Promise<{ success: boolean; error?: string; isUnconfirmed?: boolean }>;
  register: (data: {
    full_name: string;
    email: string;
    phone_number: string;
    whatsapp_number?: string;
    password?: string;
  }) => Promise<{
    success: boolean;
    error?: string;
    code?: 'exists_confirmed' | 'exists_unconfirmed';
  }>;
  verifyEmailCode: (
    email: string,
    code: string,
    extraData?: { full_name?: string; phone_number?: string; whatsapp_number?: string; password?: string }
  ) => Promise<{ success: boolean; error?: string }>;
  resendVerificationCode: (
    email: string,
    fullName?: string
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Builds a guaranteed fallback Profile from Supabase session/auth data.
 * loadUserProfile NEVER returns null when a valid session exists — it returns
 * at minimum a synthetic Profile derived from auth metadata so the UI never
 * falsely treats an authenticated user as signed out.
 */
function buildFallbackProfile(userId: string, authUser?: User): Profile {
  return {
    id: userId,
    full_name:
      authUser?.user_metadata?.full_name ||
      authUser?.email?.split('@')[0] ||
      'User',
    email: authUser?.email || '',
    phone_number: authUser?.user_metadata?.phone_number || null,
    whatsapp_number:
      authUser?.user_metadata?.whatsapp_number ||
      authUser?.user_metadata?.phone_number ||
      null,
    allow_whatsapp: true,
    allow_phone_calls: true,
    terms_accepted_at: new Date().toISOString(),
    terms_version: '1.0',
    is_verified_seller: true,
    rating: 5.0,
    reviews_count: 0,
    is_suspended: false,
    is_admin: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  // Guaranteed profile fetch — NEVER returns null for a valid authUser
  const loadUserProfile = useCallback(
    async (userId: string, authUser?: User): Promise<Profile> => {
      const supabase = createClient();
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle();

        if (data) return data as Profile;
        if (error) throw error;

        // Profile row missing — auto-create it
        const fallback = buildFallbackProfile(userId, authUser);
        try {
          await supabase.from('profiles').upsert(fallback);
        } catch (upsertErr) {
          console.warn('Profile auto-create failed (non-fatal):', upsertErr);
        }
        return fallback;
      } catch (err) {
        // Network / RLS / transient error — still return a usable profile
        console.warn('Profile fetch failed, using fallback:', err);
        return buildFallbackProfile(userId, authUser);
      }
    },
    []
  );

  useEffect(() => {
    const supabase = createClient();
    let revision = 0;
    let pendingProfile: ReturnType<typeof setTimeout> | undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!newSession?.user && event !== 'SIGNED_OUT' && event !== 'INITIAL_SESSION') return;
      clearTimeout(pendingProfile);
      const currentRevision = ++revision;
      setSession(newSession);

      if (!newSession?.user) {
        setUser(null);
        setLoading(false);
        return;
      }

      pendingProfile = setTimeout(async () => {
        const profile = await loadUserProfile(newSession.user.id, newSession.user);
        if (currentRevision !== revision) return;
        setUser(profile);
        setLoading(false);
      }, 0);
    });

    return () => {
      revision += 1;
      clearTimeout(pendingProfile);
      subscription.unsubscribe();
    };
  }, [loadUserProfile]);

  const refreshUser = useCallback(async () => {
    try {
      const supabase = createClient();
      const {
        data: { session: s },
      } = await supabase.auth.getSession();
      if (s?.user) {
        setSession(s);
        const profile = await loadUserProfile(s.user.id, s.user);
        setUser(profile);
      }
    } catch (err) {
      console.error('Error refreshing user session:', err);
    }
  }, [loadUserProfile]);

  // ── Login (normal password) ──────────────────────────────────────────────
  const login = useCallback(
    async (
      email: string,
      password = ''
    ): Promise<{
      success: boolean;
      error?: string;
      isUnconfirmed?: boolean;
    }> => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          const msg = error.message.toLowerCase();
          if (msg.includes('email not confirmed') || msg.includes('unconfirmed')) {
            return {
              success: false,
              error: 'Check your email to confirm, or resend the code',
              isUnconfirmed: true,
            };
          }
          return { success: false, error: 'Wrong email or password' };
        }

        if (!data.user) {
          return { success: false, error: 'Wrong email or password' };
        }

        const profile = await loadUserProfile(data.user.id, data.user);
        setUser(profile);
        setSession(data.session);
        return { success: true };
      } catch {
        return { success: false, error: 'Wrong email or password' };
      }
    },
    [loadUserProfile]
  );

  const register = useCallback<AuthContextType['register']>(async (data) => {
    try {
      const supabase = createClient();
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email.trim(),
        password: data.password ?? '',
        options: {
          data: {
            full_name: data.full_name.trim(),
            phone_number: data.phone_number.trim(),
            whatsapp_number: (data.whatsapp_number || data.phone_number).trim(),
            terms_version: '1.0',
          },
        },
      });

      if (error) {
        const message = error.message.toLowerCase();
        if (message.includes('already registered') || message.includes('already exists')) {
          return {
            success: false,
            code: 'exists_confirmed',
            error: 'An account with this email already exists. Sign in or reset your password.',
          };
        }
        return { success: false, error: error.message };
      }

      if (!authData.user) {
        return { success: false, error: 'Could not create the account. Please try again.' };
      }

      if (authData.user.identities?.length === 0) {
        return {
          success: false,
          code: 'exists_confirmed',
          error: 'An account with this email already exists. Sign in or reset your password.',
        };
      }

      return { success: true };
    } catch {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const verifyEmailCode = useCallback<AuthContextType['verifyEmailCode']>(async (email, code) => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code.trim(),
        type: 'signup',
      });
      if (error || !data.user || !data.session) {
        return { success: false, error: error?.message || 'Could not verify your email. Request a new code.' };
      }

      setSession(data.session);
      setUser(await loadUserProfile(data.user.id, data.user));
      return { success: true };
    } catch {
      return { success: false, error: 'Verification failed. Please try again.' };
    }
  }, [loadUserProfile]);

  const resendVerificationCode = useCallback<AuthContextType['resendVerificationCode']>(async (email) => {
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
      return error ? { success: false, error: error.message } : { success: true };
    } catch {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }, []);

  // ── Logout ───────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Supabase signout error:', err);
    }
    setUser(null);
    setSession(null);
  }, []);

  // ── Update profile ───────────────────────────────────────────────────────
  const updateProfile = useCallback(
    async (updates: Partial<Profile>) => {
      if (!user) return;
      try {
        const supabase = createClient();
        const { error } = await supabase
          .from('profiles')
          .update(updates)
          .eq('id', user.id);
        if (error) throw new Error(error.message);
        setUser((prev) => (prev ? { ...prev, ...updates } : null));
      } catch (err) {
        console.error('Update profile exception:', err);
      }
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isAuthenticated: !!session || !!user,
        isAdmin: !!user?.is_admin,
        loading,
        login,
        register,
        verifyEmailCode,
        resendVerificationCode,
        logout,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
