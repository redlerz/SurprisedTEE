import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import type { Session, User } from '@supabase/supabase-js';
import { googleWebClientId, isSupabaseConfigured } from './config';
import { demoSignOut, demoSignUp, demoUser, type DemoUser } from './demo';
import { deleteAccount as deleteAccountApi } from './api';
import { supabase } from './supabase';
import { identifyUser, track } from './analytics';

type AuthUser = { id: string; email: string | null; name: string | null };

/** A session the shopper can check out with: a signed-in account or an anonymous guest. */
export type CheckoutSession = { id: string; guest: boolean };

type AuthContextValue = {
  ready: boolean;
  configured: boolean;
  /** The signed-in account. Null for guests, who only have an anonymous session. */
  user: AuthUser | null;
  /** Orders can be read for this session: an account or a guest. */
  sessionUserId: string | null;
  isGuest: boolean;
  /**
   * Returns the current session, or starts a guest (anonymous) one. Null when guest
   * sessions are not available, in which case the caller should ask for sign-in.
   */
  ensureSession: () => Promise<CheckoutSession | null>;
  /** Turns the guest session into an email account, so guest orders stay in the history. */
  upgradeGuest: (email: string, password: string, name: string) => Promise<'confirm' | 'done'>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<'session' | 'confirm'>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function fromSession(session: Session | null): AuthUser | null {
  const user = session?.user;
  if (!user || user.is_anonymous) return null;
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
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);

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
      if (active) {
        setUser(fromSession(data.session));
        setSessionUserId(data.session?.user.id ?? null);
        setReady(true);
      }
    })();
    if (!supabase) return () => { active = false; };
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(fromSession(session));
      setSessionUserId(session?.user.id ?? null);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  // Supabase user id only. Never email or name. Demo users and guests are not identified.
  useEffect(() => {
    if (!ready || !supabase) return;
    identifyUser(user?.id ?? null);
  }, [ready, user?.id]);

  const value = useMemo<AuthContextValue>(() => ({
    ready,
    configured: isSupabaseConfigured,
    user,
    sessionUserId,
    isGuest: sessionUserId !== null && user === null,
    ensureSession: async () => {
      if (!supabase) {
        const demo = (await demoUser()) ?? (await demoSignUp('guest@demo.local', 'Guest'));
        setUser(fromDemo(demo));
        return { id: demo.id, guest: false };
      }
      const { data } = await supabase.auth.getSession();
      const existing = data.session?.user;
      if (existing) return { id: existing.id, guest: Boolean(existing.is_anonymous) };
      const { data: anon, error } = await supabase.auth.signInAnonymously();
      if (error || !anon.user) {
        track('guest_session_failed', { reason: error?.code ?? 'unknown' });
        return null;
      }
      track('guest_session_started');
      return { id: anon.user.id, guest: true };
    },
    upgradeGuest: async (email, password, name) => {
      if (!supabase) throw new Error('Supabase is not configured.');
      if (password.length < 8) throw new Error('Use at least 8 characters.');
      const { error } = await supabase.auth.updateUser({ email: email.trim(), password, data: { name } });
      if (error) throw new Error(error.message);
      track('guest_upgraded', { method: 'email' });
      return 'confirm';
    },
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
  }), [ready, user, sessionUserId]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider is missing.');
  return value;
}
