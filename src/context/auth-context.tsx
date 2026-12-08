'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';
import { Profile } from '@/types';
import { createClient } from '@/lib/supabase/client';
import { fetchProfile } from '@/lib/auth/profile';

/**
 * Single source of truth for "signed in": supabase.auth.getUser(), which
 * validates the cookie session with the Supabase Auth server. The root layout
 * runs the same check on the server and passes the result in, so the first
 * render already matches. Nothing here is read from localStorage.
 */
interface AuthContextType {
  /** Profile row of the verified user (null when signed out). */
  user: Profile | null;
  /** The verified Supabase auth user (null when signed out). */
  authUser: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  /** Re-checks getUser() and updates state. Call after sign-in / verifyOtp. */
  refreshUser: () => Promise<User | null>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Left over from the old localStorage-based auth; removed on sight.
const LEGACY_STORAGE_KEY = 'campus_market_current_user';

export function AuthProvider({
  children,
  initialUser = null,
  initialProfile = null,
}: {
  children: React.ReactNode;
  initialUser?: User | null;
  initialProfile?: Profile | null;
}) {
  const router = useRouter();
  const [authUser, setAuthUser] = useState<User | null>(initialUser);
  const [profile, setProfile] = useState<Profile | null>(initialProfile);
  // The server already ran getUser() for the initial state.
  const [loading, setLoading] = useState(false);
  // Refs so refreshUser can read the latest state without re-creating itself.
  const authUserRef = useRef(authUser);
  authUserRef.current = authUser;
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const supabase = createClient();
    const { data, error } = await supabase.auth.getUser();

    // Network failure: we don't know, so keep the last verified state rather
    // than signing the user out of the UI.
    if (error && error.name === 'AuthRetryableFetchError') {
      return authUserRef.current;
    }

    const verified = error ? null : data.user;
    if (!verified) {
      setAuthUser(null);
      setProfile(null);
      return null;
    }

    const sameUser = profileRef.current?.id === verified.id;
    const nextProfile = sameUser ? profileRef.current : await fetchProfile(supabase, verified);
    setAuthUser(verified);
    setProfile(nextProfile);
    return verified;
  }, []);

  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {}

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setAuthUser(null);
        setProfile(null);
        return;
      }
      // Don't await Supabase calls inside this callback (it can deadlock the
      // auth lock); re-verify on the next tick instead.
      setTimeout(() => {
        refreshUser().catch((e) => console.error('Auth refresh error:', e));
      }, 0);
    });

    return () => subscription.unsubscribe();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      // 'local' signs out this browser only, not the user's other devices.
      await supabase.auth.signOut({ scope: 'local' });
    } catch (err) {
      console.error('Supabase signout error:', err);
    }
    setAuthUser(null);
    setProfile(null);
    setLoading(false);
    router.push('/');
    router.refresh();
  }, [router]);

  const updateProfile = useCallback(
    async (updates: Partial<Profile>) => {
      if (!authUser) return;
      try {
        const supabase = createClient();
        const { error } = await supabase.from('profiles').update(updates).eq('id', authUser.id);
        if (error) {
          console.error('Profile update error:', error.message);
          throw new Error(error.message);
        }
        setProfile((prev) => (prev ? { ...prev, ...updates } : null));
      } catch (err) {
        console.error('Update profile exception:', err);
      }
    },
    [authUser]
  );

  const user = authUser ? profile : null;

  return (
    <AuthContext.Provider
      value={{
        user,
        authUser,
        isAuthenticated: !!authUser,
        isAdmin: !!user?.is_admin,
        loading,
        refreshUser,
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
