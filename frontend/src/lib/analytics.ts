import AsyncStorage from '@react-native-async-storage/async-storage';
import PostHog from 'posthog-react-native';
import { posthogHost, posthogKey } from './config';

/**
 * PostHog usage analytics. Everything here is a no-op when no key is set or the
 * user has opted out. Properties stay non-PII: no email, name, address, gift text.
 */
const OPT_OUT_KEY = 'surprisetee.analytics.optOut.v1';

type Props = Record<string, string | number | boolean | null>;

let client: PostHog | null = null;
let optedOut = false;
let started = false;
let identified = false;

export function analyticsAvailable(): boolean {
  return Boolean(posthogKey);
}

export function analyticsOptedOut(): boolean {
  return optedOut;
}

/** Call once at app start. Safe to call again. */
export async function initAnalytics(): Promise<void> {
  if (started || !posthogKey) return;
  started = true;
  try {
    optedOut = (await AsyncStorage.getItem(OPT_OUT_KEY)) === '1';
  } catch {
    optedOut = false;
  }
  try {
    client = new PostHog(posthogKey, {
      host: posthogHost,
      personProfiles: 'identified_only',
      captureAppLifecycleEvents: false,
      enableSessionReplay: false,
      defaultOptIn: !optedOut,
    });
    if (optedOut) await client.optOut();
    else track('app_opened');
  } catch {
    client = null;
  }
}

export function track(event: string, properties?: Props): void {
  if (!client || optedOut) return;
  try {
    client.capture(event, properties);
  } catch {
    // Analytics must never break the app.
  }
}

export function trackScreen(name: string): void {
  if (!client || optedOut) return;
  try {
    void client.screen(name);
  } catch {
    // Ignore.
  }
}

/** Identify with the Supabase user id only. Never pass an email or name. */
export function identifyUser(userId: string | null): void {
  if (!client || optedOut) return;
  try {
    if (userId) {
      client.identify(userId);
      identified = true;
    } else if (identified) {
      // Only reset after a real sign-out. Resetting on every launch gave each guest a new id.
      client.reset();
      identified = false;
    }
  } catch {
    // Ignore.
  }
}

export async function setAnalyticsOptOut(value: boolean): Promise<void> {
  optedOut = value;
  try {
    await AsyncStorage.setItem(OPT_OUT_KEY, value ? '1' : '0');
  } catch {
    // Ignore.
  }
  if (!client) return;
  try {
    if (value) await client.optOut();
    else await client.optIn();
  } catch {
    // Ignore.
  }
}
