import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ErrorText, Field, PrimaryButton, Subtitle, Title } from '../../src/components/ui';
import { useAuth } from '../../src/lib/auth';
import { analyticsAvailable, analyticsOptedOut, setAnalyticsOptOut } from '../../src/lib/analytics';
import { useStore } from '../../src/store/useStore';
import { currencyFromLocale, useCurrencyStore, useDisplayCurrency } from '../../src/lib/currency';
import type { Currency } from '../../../supabase/functions/_shared/types.ts';
import { Screen } from '../../src/components/Screen';
import { colors, fonts, hardShadow, palette, sticker, type } from '../../src/theme';

const CURRENCIES: { value: Currency; label: string }[] = [
  { value: 'eur', label: '€ EUR' },
  { value: 'usd', label: '$ USD' },
];

function CurrencySwitch() {
  const current = useDisplayCurrency();
  const chosen = useCurrencyStore((state) => state.chosen);
  const choose = useCurrencyStore((state) => state.choose);
  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>Currency</Text>
      <View style={styles.segment} accessibilityRole="radiogroup">
        {CURRENCIES.map((option) => {
          const on = current === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[styles.segmentItem, on && styles.segmentOn]}
              onPress={() => void choose(option.value)}
            >
              <Text style={styles.segmentText}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.copy}>
        {chosen ? 'Used for prices in the app.' : `Picked from your phone's region (${currencyFromLocale().toUpperCase()}).`} At checkout you pay in the currency of the ship-to country: euros in the EU, dollars in the US.
      </Text>
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const auth = useAuth();
  const profile = useStore((state) => state.profile);
  const resetQuiz = useStore((state) => state.resetQuiz);
  const [confirming, setConfirming] = useState(false);
  const [phrase, setPhrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [shareUsage, setShareUsage] = useState(!analyticsOptedOut());

  const remove = async () => {
    if (phrase.trim().toUpperCase() !== 'DELETE') {
      setError('Type DELETE to confirm.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await auth.deleteAccount();
      await resetQuiz();
      router.replace('/quiz');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Title>Profile</Title>
        {auth.user ? (
          <Subtitle>{auth.user.email ?? 'Signed in'}</Subtitle>
        ) : (
          <Subtitle>Sign in to save a style profile and track an order.</Subtitle>
        )}
        {profile ? (
          <View style={styles.card}>
            <Text style={styles.kicker}>Style profile</Text>
            <Text style={styles.cardTitle}>{profile.title}</Text>
            <Text style={styles.copy}>{profile.summary}</Text>
          </View>
        ) : (
          <Text style={styles.copy}>No style profile on this device yet.</Text>
        )}
        <PrimaryButton label={profile ? 'Retake the quiz' : 'Take the style quiz'} onPress={() => { void resetQuiz(); router.push('/quiz'); }} />
        {auth.user ? (
          <PrimaryButton label="Sign out" secondary onPress={() => void auth.signOut()} />
        ) : (
          <PrimaryButton label="Sign in" onPress={() => router.push('/auth')} />
        )}
        <CurrencySwitch />
        {analyticsAvailable() ? (
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: shareUsage }}
            onPress={() => {
              const next = !shareUsage;
              setShareUsage(next);
              void setAnalyticsOptOut(!next);
            }}
          >
            <Text style={styles.link}>{shareUsage ? 'Anonymous usage analytics: on (tap to turn off)' : 'Anonymous usage analytics: off (tap to turn on)'}</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => void Linking.openURL('https://surprisetee.com/privacy')}>
          <Text style={styles.link}>Privacy</Text>
        </Pressable>
        <Pressable onPress={() => void Linking.openURL('https://surprisetee.com/terms')}>
          <Text style={styles.link}>Terms</Text>
        </Pressable>
        <Pressable onPress={() => void Linking.openURL('https://surprisetee.com/delete-account')}>
          <Text style={styles.link}>Public account deletion page</Text>
        </Pressable>
        <Pressable onPress={() => void Linking.openURL('mailto:support@surprisetee.com')}>
          <Text style={styles.link}>support@surprisetee.com</Text>
        </Pressable>
        {auth.user ? (
          <View style={styles.danger}>
            <Text style={styles.cardTitle}>Delete account</Text>
            <Text style={styles.copy}>
              This removes your sign-in, style profile, and uploaded artwork. Orders stay for tax and shipping with the name, address, and gift message removed.
            </Text>
            {confirming ? (
              <>
                <Field label='Type DELETE' value={phrase} onChangeText={setPhrase} autoCapitalize="characters" />
                <ErrorText>{error}</ErrorText>
                <PrimaryButton label="Delete my account" onPress={() => void remove()} loading={loading} />
              </>
            ) : (
              <PrimaryButton label="Delete account" secondary onPress={() => setConfirming(true)} />
            )}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 14 },
  card: { ...sticker(palette.white, 5, 3), padding: 16, gap: 6, marginRight: 5 },
  kicker: type.kicker,
  cardTitle: { color: colors.text, fontSize: 22, fontFamily: fonts.display },
  copy: { color: colors.muted, lineHeight: 20, fontFamily: fonts.body },
  link: { color: colors.link, fontFamily: fonts.bodyBold, textDecorationLine: 'underline' },
  segment: { flexDirection: 'row', gap: 10, marginTop: 4 },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: palette.ink,
    backgroundColor: palette.white,
  },
  segmentOn: { backgroundColor: palette.sun, ...hardShadow(2) },
  segmentText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text },
  danger: { marginTop: 12, gap: 10, paddingTop: 16, borderTopWidth: 3, borderTopColor: palette.ink },
});
