import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import type { Session, User } from '@supabase/supabase-js';
import { googleWebClientId, isSupabaseConfigured } from './config';
import { demoSignOut, demoSignUp, demoUser, type DemoUser } from './demo';
import { deleteAccount as deleteAccountApi } from './api';
import { supabase } from './supabase';
import { identifyUser, track } from './analytics';

type AuthUser = { id: string; email: string | null; name: string | null };

type AuthContextValue = {
  ready: boolean;
  configured: boolean;
  user: AuthUser | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<'session' | 'confirm'>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function fromSession(session: Session | null): AuthUser | null {
  const user = session?.user;
  if (!user) return null;
  return { id: user.id, email: user.email ?? null, name: metadataName(user) };
}

function metadataName(user: User): string | null {
  const name = user.user_metadata?.name ?? user.user_metadata?.full_name;
  return typeof name === 'string' ? name : null;
}

function fromDemo(user: DemoUser | null): AuthUser | null {
  return user ? { id: user.id, email: user.email, name: user.name } : null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!supabase) {
        const demo = await demoUser();
        if (active) {
          setUser(fromDemo(demo));
          setReady(true);
        }
        return;
      }
      const { data } = await supabase.auth.getSession();
      if (active) setUser(fromSession(data.session));
      if (active) setReady(true);
    })();
    if (!supabase) return () => { active = false; };
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(fromSession(session));
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  // Supabase user id only. Never email or name. Demo users are local, so skip them.
  useEffect(() => {
    if (!ready || !supabase) return;
    identifyUser(user?.id ?? null);
  }, [ready, user?.id]);

  const value = useMemo<AuthContextValue>(() => ({
    ready,
    configured: isSupabaseConfigured,
    user,
    signIn: async (email, password) => {
      if (!supabase) {
        const demo = await demoSignUp(email, email.split('@')[0] ?? 'Guest');
        setUser(fromDemo(demo));
        return;
      }
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw new Error(error.message);
      track('sign_in', { method: 'email' });
    },
    signUp: async (email, password, name) => {
      if (password.length < 8) throw new Error('Use at least 8 characters.');
      if (!supabase) {
        const demo = await demoSignUp(email, name || email.split('@')[0] || 'Guest');
        setUser(fromDemo(demo));
        return 'session';
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { name } },
      });
      if (error) throw new Error(error.message);
      if (data.session) track('sign_in', { method: 'email_signup' });
      return data.session ? 'session' : 'confirm';
    },
    signInWithGoogle: async () => {
      if (!supabase) throw new Error('Add the Supabase URL and anon key before using Google.');
      if (!googleWebClientId && Platform.OS !== 'web') {
        throw new Error('Add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID. The Android OAuth clients only need to exist in Google Cloud.');
      }
      if (Platform.OS === 'web') {
        const redirect = typeof window !== 'undefined' ? window.location.origin : undefined;
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: redirect },
        });
        if (error) throw new Error(error.message);
        return;
      }
      const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
      GoogleSignin.configure({ webClientId: googleWebClientId });
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const result = await GoogleSignin.signIn();
      const idToken = result.data?.idToken;
      if (!idToken) throw new Error('Google did not return an ID token. Check the web client ID and both SHA-1 fingerprints.');
      const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: idToken });
      if (error) throw new Error(error.message);
      track('sign_in', { method: 'google' });
    },
    signOut: async () => {
      if (!supabase) {
        await demoSignOut();
        setUser(null);
        return;
      }
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(error.message);
    },
    deleteAccount: async () => {
      await deleteAccountApi();
      if (!supabase) {
        setUser(null);
        return;
      }
      await supabase.auth.signOut();
    },
  }), [ready, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider is missing.');
  return value;
}
