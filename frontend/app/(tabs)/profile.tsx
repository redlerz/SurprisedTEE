import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ErrorText, Field, PrimaryButton, Subtitle, Title } from '../../src/components/ui';
import { useAuth } from '../../src/lib/auth';
import { analyticsAvailable, analyticsOptedOut, setAnalyticsOptOut } from '../../src/lib/analytics';
import { useStore } from '../../src/store/useStore';
import { currencyFromLocale, useCurrencyStore, useDisplayCurrency } from '../../src/lib/currency';
import { profileSummary, profileTitle, useI18n, useLanguageStore, type LanguagePreference } from '../../src/i18n';
import type { Currency } from '../../../supabase/functions/_shared/types.ts';
import { Screen } from '../../src/components/Screen';
import { colors, fonts, hardShadow, palette, sticker, type } from '../../src/theme';

const CURRENCIES: { value: Currency; label: string }[] = [
  { value: 'eur', label: '€ EUR' },
  { value: 'usd', label: '$ USD' },
];

function CurrencySwitch() {
  const { t } = useI18n();
  const current = useDisplayCurrency();
  const chosen = useCurrencyStore((state) => state.chosen);
  const choose = useCurrencyStore((state) => state.choose);
  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>{t('profile.currency')}</Text>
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
        {chosen ? t('profile.currencyChosen') : t('profile.currencyAuto', { currency: currencyFromLocale().toUpperCase() })} {t('profile.currencyCheckout')}
      </Text>
    </View>
  );
}

const LANGUAGES: { value: LanguagePreference; label: 'profile.langSystem' | 'profile.langEn' | 'profile.langFr' }[] = [
  { value: 'system', label: 'profile.langSystem' },
  { value: 'en', label: 'profile.langEn' },
  { value: 'fr', label: 'profile.langFr' },
];

function LanguageSwitch() {
  const { t } = useI18n();
  const preference = useLanguageStore((state) => state.preference);
  const choose = useLanguageStore((state) => state.choose);
  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>{t('profile.language')}</Text>
      <View style={styles.segment} accessibilityRole="radiogroup">
        {LANGUAGES.map((option) => {
          const on = preference === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[styles.segmentItem, on && styles.segmentOn]}
              onPress={() => void choose(option.value)}
            >
              <Text style={styles.segmentText}>{t(option.label)}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.copy}>{preference === 'system' ? t('profile.langSystemHint') : t('profile.langChosenHint')}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const auth = useAuth();
  const { t } = useI18n();
  const profile = useStore((state) => state.profile);
  const resetQuiz = useStore((state) => state.resetQuiz);
  const [confirming, setConfirming] = useState(false);
  const [phrase, setPhrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [shareUsage, setShareUsage] = useState(!analyticsOptedOut());

  const remove = async () => {
    const typed = phrase.trim().toUpperCase();
    if (typed !== 'DELETE' && typed !== t('profile.deleteWord')) {
      setError(t('profile.deleteConfirm'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await auth.deleteAccount();
      await resetQuiz();
      router.replace('/quiz');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('profile.deleteFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Title>{t('profile.title')}</Title>
        {auth.user ? (
          <Subtitle>{auth.user.email ?? t('profile.signedIn')}</Subtitle>
        ) : (
          <Subtitle>{t('profile.signInPrompt')}</Subtitle>
        )}
        {profile ? (
          <View style={styles.card}>
            <Text style={styles.kicker}>{t('profile.styleKicker')}</Text>
            <Text style={styles.cardTitle}>{profileTitle(profile)}</Text>
            <Text style={styles.copy}>{profileSummary(profile)}</Text>
          </View>
        ) : (
          <Text style={styles.copy}>{t('profile.noStyle')}</Text>
        )}
        <PrimaryButton label={profile ? t('profile.retake') : t('profile.takeQuiz')} onPress={() => { void resetQuiz(); router.push('/quiz'); }} />
        {auth.user ? (
          <PrimaryButton label={t('profile.signOut')} secondary onPress={() => void auth.signOut()} />
        ) : (
          <PrimaryButton label={t('profile.signIn')} onPress={() => router.push('/auth')} />
        )}
        <CurrencySwitch />
        <LanguageSwitch />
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
            <Text style={styles.link}>{shareUsage ? t('profile.analyticsOn') : t('profile.analyticsOff')}</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => void Linking.openURL('https://surprisetee.com/privacy')}>
          <Text style={styles.link}>{t('profile.privacy')}</Text>
        </Pressable>
        <Pressable onPress={() => void Linking.openURL('https://surprisetee.com/terms')}>
          <Text style={styles.link}>{t('profile.terms')}</Text>
        </Pressable>
        <Pressable onPress={() => void Linking.openURL('https://surprisetee.com/delete-account')}>
          <Text style={styles.link}>{t('profile.deletionPage')}</Text>
        </Pressable>
        <Pressable onPress={() => void Linking.openURL('mailto:support@surprisetee.com')}>
          <Text style={styles.link}>support@surprisetee.com</Text>
        </Pressable>
        {auth.user ? (
          <View style={styles.danger}>
            <Text style={styles.cardTitle}>{t('profile.deleteTitle')}</Text>
            <Text style={styles.copy}>{t('profile.deleteCopy')}</Text>
            {confirming ? (
              <>
                <Field label={t('profile.typeDelete')} value={phrase} onChangeText={setPhrase} autoCapitalize="characters" />
                <ErrorText>{error}</ErrorText>
                <PrimaryButton label={t('profile.deleteMine')} onPress={() => void remove()} loading={loading} />
              </>
            ) : (
              <PrimaryButton label={t('profile.deleteTitle')} secondary onPress={() => setConfirming(true)} />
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
