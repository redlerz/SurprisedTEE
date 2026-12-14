import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ErrorText, PrimaryButton } from './ui';
import { useAuth } from '../lib/auth';
import { useI18n } from '../i18n';
import { track } from '../lib/analytics';
import { colors, fonts, palette, sticker } from '../theme';

/**
 * Shown on the last step for shoppers without an account. Guest checkout is the default;
 * Google stays one tap away for anyone who wants their orders under an account (not while paying).
 */
export function GuestCheckout({ mode, disabled = false }: { mode: 'surprise' | 'custom'; disabled?: boolean }) {
  const auth = useAuth();
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (auth.user) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{t('checkout.guestTitle')}</Text>
      <Text style={styles.copy}>
        {t('checkout.guestCopy')}
      </Text>
      <ErrorText>{error}</ErrorText>
      <PrimaryButton
        label={t('checkout.guestGoogle')}
        secondary
        loading={busy}
        disabled={disabled}
        onPress={() => {
          // Signing in with Google replaces the guest session. While an order is being placed that would
          // leave the order, its payment and its artwork under the old guest user.
          if (disabled) return;
          setError(null);
          setBusy(true);
          track('checkout_google_tapped', { mode });
          void auth
            .signInWithGoogle()
            .catch((err: unknown) => setError(err instanceof Error ? err.message : t('common.googleFailed')))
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
