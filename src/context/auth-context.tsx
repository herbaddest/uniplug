'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { Profile } from '@/types';
import { fetchProfile } from '@/lib/auth/profile';
import { createClient } from '@/lib/supabase/client';

type ProfileSettings = Partial<Pick<Profile,
  'full_name' | 'phone_number' | 'whatsapp_number' | 'allow_whatsapp' | 'allow_phone_calls' | 'bio'
>>;

interface AuthContextType {
  user: Profile | null;
  session: Session | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string; isUnconfirmed?: boolean }>;
  logout: () => Promise<void>;
  updateProfile: (updates: ProfileSettings) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const account = session?.user;

  useEffect(() => {
    try {
      const { data: { subscription } } = createClient().auth.onAuthStateChange((_event, nextSession) => {
        setSession(nextSession);
        setUser((profile) => profile?.id === nextSession?.user.id ? profile : null);
        if (!nextSession) setLoading(false);
      });
      return () => subscription.unsubscribe();
    } catch (error) {
      console.error('Could not initialize authentication:', error);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!account) return;
    let cancelled = false;
    fetchProfile(createClient(), account).then((profile) => {
      if (cancelled) return;
      setUser(profile);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [account]);

  async function login(email: string, password: string) {
    const { data, error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (data.session) return { success: true };
    const isUnconfirmed = error?.code === 'email_not_confirmed';
    return {
      success: false,
      isUnconfirmed,
      error: isUnconfirmed ? 'Confirm your email before signing in.' : 'Wrong email or password.',
    };
  }

  async function logout() {
    const { error } = await createClient().auth.signOut();
    if (error) console.error('Could not sign out:', error.message);
  }

  async function updateProfile(updates: ProfileSettings) {
    if (!account) return false;
    const { data, error } = await createClient()
      .from('profiles').update(updates).eq('id', account.id).select().maybeSingle();
    if (error || !data) return false;
    setUser((profile) => profile?.id === data.id ? data as Profile : profile);
    return true;
  }

  return (
    <AuthContext.Provider value={{
      user,
      session,
      isAuthenticated: !!session,
      isAdmin: !!user?.is_admin && !user.is_suspended,
      loading: loading || Boolean(account && !user),
      login,
      logout,
      updateProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
