import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ErrorText, PrimaryButton, Subtitle, Title } from '../src/components/ui';
import { saveProfile } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { track } from '../src/lib/analytics';
import { profileSummary, profileTitle, useI18n } from '../src/i18n';
import { useStore } from '../src/store/useStore';
import { Screen } from '../src/components/Screen';
import { TeeArt } from '../src/components/TeeArt';
import { colors, fonts, palette, sticker, type } from '../src/theme';

export default function RevealScreen() {
  const router = useRouter();
  const profile = useStore((state) => state.profile);
  const auth = useAuth();
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const hasProfile = Boolean(profile);
  useEffect(() => {
    if (hasProfile) track('reveal_viewed', { is_guest: !auth.user });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasProfile]);

  if (!profile) {
    return (
      <Screen>
        <View style={styles.body}>
          <Title>{t('reveal.none')}</Title>
          <PrimaryButton label={t('common.takeQuiz')} onPress={() => router.replace('/quiz')} />
        </View>
      </Screen>
    );
  }

  // Ordering never needs an account. A signed-in shopper also saves the profile.
  const order = async () => {
    track('reveal_continue', { action: auth.user ? 'order_signed_in' : 'order_guest' });
    if (!auth.user) {
      router.replace('/surprise');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveProfile(profile);
      router.replace('/surprise');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('reveal.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const google = async () => {
    track('reveal_continue', { action: 'google' });
    setSaving(true);
    setError(null);
    try {
      await auth.signInWithGoogle();
      await saveProfile(profile);
      router.replace('/surprise');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.googleFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.art} pointerEvents="none">
          <TeeArt size={190} face />
        </View>
        <Text style={styles.kicker}>{t('reveal.kicker')}</Text>
        <Title>{profileTitle(profile)}</Title>
        <Subtitle>{profileSummary(profile)}</Subtitle>
        <View style={styles.card}>
          <Text style={styles.cardText}>
            {t('reveal.card')}
          </Text>
        </View>
        <ErrorText>{error}</ErrorText>
        <PrimaryButton
          label={auth.user ? t('reveal.saveOrder') : t('reveal.orderGuest')}
          onPress={() => void order()}
          loading={saving}
        />
        {auth.user ? null : (
          <PrimaryButton label={t('reveal.google')} secondary onPress={() => void google()} loading={saving} />
        )}
        <PrimaryButton label={t('reveal.browse')} secondary onPress={() => { track('reveal_continue', { action: 'browse' }); router.replace('/(tabs)'); }} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  art: { alignSelf: 'center', transform: [{ rotate: '-5deg' }], marginVertical: 8 },
  body: { padding: 20, gap: 16 },
  kicker: type.kicker,
  card: { ...sticker(palette.white, 5, 3), padding: 16, gap: 6, marginRight: 5 },
  cardText: { color: colors.text, lineHeight: 22, fontFamily: fonts.body },
});
