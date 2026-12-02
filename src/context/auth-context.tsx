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
  login: (email: string) => Promise<boolean>;
  register: (data: { full_name: string; email: string; phone_number: string; campus_location: string }) => Promise<boolean>;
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
    // Check saved user in localStorage
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(AUTH_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setUser(parsed);
        } else {
          // Default to Brian Mwangi (active student & seller) for seamless initial dev exploration
          setUser(MOCK_USERS[0]);
          localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(MOCK_USERS[0]));
        }
      } catch (e) {
        console.error('Failed to load user session:', e);
        setUser(MOCK_USERS[0]);
      }
    }
    setLoading(false);
  }, []);

  const login = async (email: string): Promise<boolean> => {
    setLoading(true);
    try {
      if (isSupabaseConfigured()) {
        const supabase = createClient();
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password: 'password123',
        });
        if (!error && data.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .single();
          if (profile) {
            setUser(profile as Profile);
            localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(profile));
            setLoading(false);
            return true;
          }
        }
      }

      // Fallback matching
      const found = availableUsers.find(
        (u) => u.email.toLowerCase() === email.toLowerCase()
      );
      if (found) {
        setUser(found);
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(found));
        setLoading(false);
        return true;
      }

      // Create new profile on the fly if not found
      const newProfile: Profile = {
        id: `user-${Date.now()}`,
        full_name: email.split('@')[0],
        email,
        phone_number: '0700000000',
        whatsapp_number: '0700000000',
        allow_whatsapp: true,
        allow_phone_calls: true,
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
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(newProfile));
      setLoading(false);
      return true;
    } catch {
      setLoading(false);
      return false;
    }
  };

  const register = async (data: {
    full_name: string;
    email: string;
    phone_number: string;
    campus_location: string;
  }): Promise<boolean> => {
    setLoading(true);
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
    setUser(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!user) return;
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
