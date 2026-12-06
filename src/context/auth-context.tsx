'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Profile } from '@/types';
import { MOCK_USERS } from '@/lib/data/mock-products';
import { isSupabaseConfigured, createClient } from '@/lib/supabase/client';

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
    campus_location?: string;
  }) => Promise<boolean>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  switchUser: (userId: string) => void;
  availableUsers: Profile[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STORAGE_KEY = 'campus_market_current_user';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [availableUsers, setAvailableUsers] = useState<Profile[]>(MOCK_USERS);

  useEffect(() => {
    async function initAuth() {
      if (typeof window !== 'undefined') {
        if (isSupabaseConfigured()) {
          try {
            const supabase = createClient();
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) {
              const { data: profile } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .maybeSingle();

              if (profile) {
                setUser(profile as Profile);
                localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(profile));
                setLoading(false);
                return;
              }
            }
          } catch (e) {
            console.error('Supabase session load error:', e);
          }
          // Supabase configured: start signed out if no active session
          setUser(null);
          localStorage.removeItem(AUTH_STORAGE_KEY);
          setLoading(false);
          return;
        }

        // Demo mode (Supabase not yet configured):
        try {
          const saved = localStorage.getItem(AUTH_STORAGE_KEY);
          if (saved) {
            setUser(JSON.parse(saved));
          } else {
            setUser(null);
          }
        } catch {
          setUser(null);
        }
      }
      setLoading(false);
    }

    initAuth();
  }, []);

  const login = async (email: string, password = 'password123'): Promise<boolean> => {
    setLoading(true);
    try {
      if (isSupabaseConfigured()) {
        const supabase = createClient();
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (!error && data.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .maybeSingle();
          if (profile) {
            setUser(profile as Profile);
            localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(profile));
            setLoading(false);
            return true;
          }
        }
        setLoading(false);
        return false;
      }

      // Fallback matching for local demo
      const found = availableUsers.find(
        (u) => u.email.toLowerCase() === email.toLowerCase()
      );
      if (found) {
        setUser(found);
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(found));
        setLoading(false);
        return true;
      }

      setLoading(false);
      return false;
    } catch {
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
    campus_location?: string;
  }): Promise<boolean> => {
    setLoading(true);

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const { data: authData, error: authErr } = await supabase.auth.signUp({
          email: data.email,
          password: 'password123',
        });

        if (!authErr && authData.user) {
          const profileData: Partial<Profile> = {
            id: authData.user.id,
            full_name: data.full_name,
            email: data.email,
            phone_number: data.phone_number,
            whatsapp_number: data.phone_number,
            allow_whatsapp: true,
            allow_phone_calls: true,
            campus_location: data.campus_location,
            is_verified_seller: true,
            is_verified_student: true,
            rating: 5.0,
            reviews_count: 0,
            is_suspended: false,
            is_admin: false,
          };
          await supabase.from('profiles').insert(profileData);
          const newProfile = profileData as Profile;
          setUser(newProfile);
          if (typeof window !== 'undefined') {
            localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(newProfile));
          }
          setLoading(false);
          return true;
        }
      } catch (err) {
        console.error('Supabase registration error:', err);
      }
    }

    const newProfile: Profile = {
      id: `user-${Date.now()}`,
      full_name: data.full_name,
      email: data.email,
      phone_number: data.phone_number,
      whatsapp_number: data.phone_number,
      allow_whatsapp: true,
      allow_phone_calls: true,
      campus_location: data.campus_location,
      is_verified_seller: true,
      is_verified_student: true,
      rating: 5.0,
      reviews_count: 0,
      is_suspended: false,
      is_admin: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setUser(newProfile);
    setAvailableUsers((prev) => [...prev, newProfile]);
    if (typeof window !== 'undefined') {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(newProfile));
    }
    setLoading(false);
    return true;
  };

  const logout = async () => {
    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        await supabase.auth.signOut();
      } catch (err) {
        console.error('Supabase signout error:', err);
      }
    }
    setUser(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) return;

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        await supabase.from('profiles').update(updates).eq('id', user.id);
      } catch (err) {
        console.error('Supabase updateProfile error:', err);
      }
    }

    const updated: Profile = {
      ...user,
      ...updates,
      updated_at: new Date().toISOString(),
    };
    setUser(updated);
    setAvailableUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    if (typeof window !== 'undefined') {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
    }
  };

  const switchUser = (userId: string) => {
    const target = availableUsers.find((u) => u.id === userId);
    if (target) {
      setUser(target);
      if (typeof window !== 'undefined') {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(target));
      }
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
        switchUser,
        availableUsers,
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
