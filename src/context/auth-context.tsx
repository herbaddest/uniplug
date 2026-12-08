'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Profile } from '@/types';
import { createClient } from '@/lib/supabase/client';
import { signUpWithPassword, verifySignupCode, resendSignupCode } from '@/lib/auth/actions';

interface AuthContextType {
  user: Profile | null;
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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadUserProfile(userId: string, authUser?: any): Promise<Profile | null> {
    const supabase = createClient();
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (data) {
        return data as Profile;
      }

      // If a profile row is missing for a signed-in user, create it automatically instead of failing
      const autoProfile: Profile = {
        id: userId,
        full_name: authUser?.user_metadata?.full_name || authUser?.email?.split('@')[0] || 'User',
        email: authUser?.email || '',
        phone_number: authUser?.user_metadata?.phone_number || null,
        whatsapp_number: authUser?.user_metadata?.whatsapp_number || authUser?.user_metadata?.phone_number || null,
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

      await supabase.from('profiles').upsert(autoProfile);
      return autoProfile;
    } catch (err) {
      console.error('Error fetching or creating user profile:', err);
      return null;
    }
  }

  const refreshUser = async () => {
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const profile = await loadUserProfile(session.user.id, session.user);
        setUser(profile);
      } else {
        setUser(null);
      }
    } catch (err) {
      console.error('Error refreshing user session:', err);
    }
  };

  useEffect(() => {
    const supabase = createClient();

    async function initAuth() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          const profile = await loadUserProfile(session.user.id, session.user);
          setUser(profile);
        } else {
          setUser(null);
        }
      } catch (e) {
        console.error('Auth initialization error:', e);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    initAuth();

    // Listen for auth state changes across browser sessions and tabs
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const profile = await loadUserProfile(session.user.id, session.user);
        setUser(profile);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // 1. Normal email + password login (NO OTP sent for verified users)
  const login = async (
    email: string,
    password = ''
  ): Promise<{ success: boolean; error?: string; isUnconfirmed?: boolean }> => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setLoading(false);
        const msg = error.message.toLowerCase();
        if (msg.includes('email not confirmed') || msg.includes('unconfirmed')) {
          return {
            success: false,
            error: 'Check your email to confirm, or resend the code',
            isUnconfirmed: true,
          };
        }
        return {
          success: false,
          error: 'Wrong email or password',
        };
      }

      if (!data.user) {
        setLoading(false);
        return { success: false, error: 'Wrong email or password' };
      }

      const profile = await loadUserProfile(data.user.id, data.user);
      setUser(profile);
      setLoading(false);
      return { success: true };
    } catch {
      setLoading(false);
      return { success: false, error: 'Wrong email or password' };
    }
  };

  // 2. Register: creates account in Supabase Auth & dispatches 6-digit code
  const register = async (data: {
    full_name: string;
    email: string;
    phone_number: string;
    whatsapp_number?: string;
    password?: string;
  }): Promise<{
    success: boolean;
    error?: string;
    code?: 'exists_confirmed' | 'exists_unconfirmed';
  }> => {
    setLoading(true);
    const res = await signUpWithPassword({
      email: data.email,
      password: data.password || '',
      fullName: data.full_name,
      phone: data.phone_number,
      whatsapp: data.whatsapp_number,
    });
    setLoading(false);

    if (res.status === 'code_sent' || res.status === 'unconfirmed_resent') {
      return { success: true };
    }
    if (res.status === 'exists') {
      return { success: false, code: 'exists_confirmed', error: 'Account exists, sign in or reset password' };
    }
    return { success: false, error: res.message };
  };

  // 3. Verify 6-digit OTP code: validates code, confirms email, establishes session
  const verifyEmailCode = async (
    email: string,
    code: string,
    extraData?: { full_name?: string; phone_number?: string; whatsapp_number?: string; password?: string }
  ): Promise<{ success: boolean; error?: string }> => {
    setLoading(true);
    try {
      const { user: verifiedUser, error } = await verifySignupCode(email, code);
      if (error || !verifiedUser) {
        setLoading(false);
        return { success: false, error: error?.message || 'Invalid or expired 6-digit code. Please request a new code.' };
      }

      // Set the password only after the code proves inbox ownership.
      if (extraData?.password) {
        const { error: pwError } = await createClient().auth.updateUser({ password: extraData.password });
        if (pwError) console.warn('Password update after verification failed:', pwError.message);
      }

      const profile = await loadUserProfile(verifiedUser.id, verifiedUser);
      setUser(profile);
      setLoading(false);
      return { success: true };
    } catch (err: any) {
      console.error('Code verification exception:', err);
      setLoading(false);
      return { success: false, error: 'Verification failed. Please try again.' };
    }
  };

  // 4. Resend verification code
  const resendVerificationCode = async (
    email: string,
    fullName = 'there'
  ): Promise<{ success: boolean; error?: string }> => {
    const res = await resendSignupCode(email);
    return res.error ? { success: false, error: res.error.message } : { success: true };
  };

  const logout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Supabase signout error:', err);
    }
    setUser(null);
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) return;
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id);

      if (error) {
        console.error('Profile update error:', error.message);
        throw new Error(error.message);
      }

      setUser((prev) => (prev ? { ...prev, ...updates } : null));
    } catch (err) {
      console.error('Update profile exception:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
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
