import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ErrorText, Field, PrimaryButton, Subtitle, Title } from '../src/components/ui';
import { saveProfile } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { useStore } from '../src/store/useStore';
import { useI18n } from '../src/i18n';
import { authMessage } from '../src/i18n/errors';
import { Screen } from '../src/components/Screen';
import { colors, fonts, hardShadow, palette, sticker } from '../src/theme';

export default function AuthScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ next?: string }>();
  const auth = useAuth();
  const { t } = useI18n();
  const profile = useStore((state) => state.profile);
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-up');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const goNext = async () => {
    if (profile) {
      try {
        await saveProfile(profile);
      } catch (err) {
        setError(err instanceof Error ? authMessage(err.message) : t('auth.profileNotSaved'));
        return;
      }
    }
    const next = params.next || '/(tabs)';
    router.replace(next as never);
  };

  const submit = async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === 'sign-up' && auth.isGuest) {
        // Keep the guest session, so orders placed as a guest stay in this account's history.
        await auth.upgradeGuest(email, password, name);
        setNotice(t('auth.confirmGuest'));
        setMode('sign-in');
        return;
      }
      if (mode === 'sign-up') {
        const result = await auth.signUp(email, password, name);
        if (result === 'confirm') {
          setNotice(t('auth.confirmNew'));
          setMode('sign-in');
          return;
        }
      } else {
        await auth.signIn(email, password);
      }
      await goNext();
    } catch (err) {
      setError(err instanceof Error ? authMessage(err.message) : t('auth.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>{t('common.back')}</Text>
        </Pressable>
        <Title>{mode === 'sign-up' ? (auth.isGuest ? t('auth.titleKeep') : t('auth.titleSave')) : t('auth.titleWelcome')}</Title>
        <Subtitle>
          {auth.configured
            ? t('auth.sub')
            : t('auth.subDemo')}
        </Subtitle>
        {mode === 'sign-up' ? <Field label={t('auth.name')} value={name} onChangeText={setName} autoCapitalize="words" /> : null}
        <Field label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <Field label={t('auth.password')} value={password} onChangeText={setPassword} secureTextEntry />
        <ErrorText>{error}</ErrorText>
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        <PrimaryButton label={mode === 'sign-up' ? t('auth.create') : t('auth.signIn')} onPress={() => void submit()} loading={loading} />
        <PrimaryButton
          label={t('auth.google')}
          secondary
          onPress={() => {
            setError(null);
            void auth.signInWithGoogle().then(() => goNext()).catch((err: unknown) => {
              setError(err instanceof Error ? authMessage(err.message) : t('common.googleFailed'));
            });
          }}
        />
        {auth.isGuest ? (
          <Text style={styles.notice}>
            {t('auth.guestNote')}
          </Text>
        ) : null}
        <Pressable onPress={() => setMode(mode === 'sign-up' ? 'sign-in' : 'sign-up')}>
          <Text style={styles.switch}>{mode === 'sign-up' ? t('auth.haveAccount') : t('auth.needAccount')}</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 14 },
  back: { alignSelf: 'flex-start', fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text, backgroundColor: palette.white, borderWidth: 3, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5, overflow: 'hidden', ...hardShadow(3) },
  notice: { ...sticker(palette.mint, 3, 3), borderRadius: 14, padding: 12, color: colors.text, lineHeight: 20, fontFamily: fonts.bodySemi, overflow: 'hidden' },
  switch: { color: colors.link, textAlign: 'center', fontFamily: fonts.bodyBold, textDecorationLine: 'underline', paddingVertical: 6 },
});
