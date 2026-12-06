'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Profile } from '@/types';
import { createClient } from '@/lib/supabase/client';

interface AuthContextType {
  user: Profile | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, password?: string) => Promise<boolean>;
  register: (data: {
    full_name: string;
    email: string;
    phone_number: string;
    whatsapp_number?: string;
    password?: string;
    area?: string;
    county?: string;
  }) => Promise<boolean>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();

    async function loadUserProfile(userId: string) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle();

        if (error) {
          console.error('Failed to load profile:', error.message);
          return null;
        }
        return data as Profile;
      } catch (err) {
        console.error('Error fetching user profile:', err);
        return null;
      }
    }

    async function initAuth() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          const profile = await loadUserProfile(session.user.id);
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

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const profile = await loadUserProfile(session.user.id);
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

  const login = async (email: string, password = 'password123'): Promise<boolean> => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        console.error('Supabase login error:', error?.message);
        setLoading(false);
        return false;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();

      setUser(profile as Profile);
      setLoading(false);
      return true;
    } catch (err) {
      console.error('Login error:', err);
      setLoading(false);
      return false;
    }
  };

  const register = async (data: {
    full_name: string;
    email: string;
    phone_number: string;
    whatsapp_number?: string;
    password?: string;
    area?: string;
    county?: string;
  }): Promise<boolean> => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data: authData, error: authErr } = await supabase.auth.signUp({
        email: data.email.trim(),
        password: data.password || 'password123',
        options: {
          data: {
            full_name: data.full_name.trim(),
            phone_number: data.phone_number.trim(),
            whatsapp_number: (data.whatsapp_number || data.phone_number).trim(),
            area: data.area || null,
            county: data.county || 'Nairobi',
            terms_version: '1.0',
          },
        },
      });

      if (authErr || !authData.user) {
        console.error('Supabase registration error:', authErr?.message);
        setLoading(false);
        return false;
      }

      // Ensure profile exists (in case trigger was delayed or manually upsert)
      const profileData: Partial<Profile> = {
        id: authData.user.id,
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        phone_number: data.phone_number.trim(),
        whatsapp_number: (data.whatsapp_number || data.phone_number).trim(),
        allow_whatsapp: true,
        allow_phone_calls: true,
        area: data.area || null,
        county: data.county || 'Nairobi',
        terms_accepted_at: new Date().toISOString(),
        terms_version: '1.0',
        is_verified_seller: true,
        rating: 5.0,
        reviews_count: 0,
        is_suspended: false,
        is_admin: false,
      };

      await supabase.from('profiles').upsert(profileData);

      setUser(profileData as Profile);
      setLoading(false);
      return true;
    } catch (err) {
      console.error('Registration exception:', err);
      setLoading(false);
      return false;
    }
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
        logout,
        updateProfile,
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
