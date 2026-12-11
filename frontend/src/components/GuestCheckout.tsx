import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ErrorText, PrimaryButton } from './ui';
import { useAuth } from '../lib/auth';
import { track } from '../lib/analytics';
import { colors, fonts, palette, sticker } from '../theme';

/**
 * Shown on the last step for shoppers without an account. Guest checkout is the default;
 * Google stays one tap away for anyone who wants their orders under an account.
 */
export function GuestCheckout({ mode }: { mode: 'surprise' | 'custom' }) {
  const auth = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (auth.user) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.title}>No account needed</Text>
      <Text style={styles.copy}>
        You are checking out as a guest. Stripe asks for your card on the next screen. Want your orders saved? Sign in with Google first.
      </Text>
      <ErrorText>{error}</ErrorText>
      <PrimaryButton
        label="Continue with Google"
        secondary
        loading={busy}
        onPress={() => {
          setError(null);
          setBusy(true);
          track('checkout_google_tapped', { mode });
          void auth
            .signInWithGoogle()
            .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Google sign-in failed.'))
            .finally(() => setBusy(false));
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...sticker(palette.cream, 4, 3), padding: 14, gap: 8, marginRight: 4 },
  title: { color: colors.text, fontSize: 18, fontFamily: fonts.display },
  copy: { color: colors.text, lineHeight: 20, fontFamily: fonts.body },
});
