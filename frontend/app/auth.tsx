import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ErrorText, Field, PrimaryButton, Subtitle, Title } from '../src/components/ui';
import { saveProfile } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { useStore } from '../src/store/useStore';
import { colors } from '../src/theme';

export default function AuthScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ next?: string }>();
  const auth = useAuth();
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
        setError(err instanceof Error ? err.message : 'Signed in, but the profile did not save.');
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
      if (mode === 'sign-up') {
        const result = await auth.signUp(email, password, name);
        if (result === 'confirm') {
          setNotice('Check your email to confirm the account, then sign in. Your quiz answers stay on this device.');
          setMode('sign-in');
          return;
        }
      } else {
        await auth.signIn(email, password);
      }
      await goNext();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign you in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>Back</Text>
        </Pressable>
        <Title>{mode === 'sign-up' ? 'Save your profile' : 'Welcome back'}</Title>
        <Subtitle>
          {auth.configured
            ? 'Email or Google. No subscription.'
            : 'Demo mode on this build: email creates a local account so you can walk through checkout. Connect Supabase to keep it.'}
        </Subtitle>
        {mode === 'sign-up' ? <Field label="Name" value={name} onChangeText={setName} autoCapitalize="words" /> : null}
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />
        <ErrorText>{error}</ErrorText>
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        <PrimaryButton label={mode === 'sign-up' ? 'Create account' : 'Sign in'} onPress={() => void submit()} loading={loading} />
        <PrimaryButton
          label="Continue with Google"
          secondary
          onPress={() => {
            setError(null);
            void auth.signInWithGoogle().then(() => goNext()).catch((err: unknown) => {
              setError(err instanceof Error ? err.message : 'Google sign-in failed.');
            });
          }}
        />
        <Pressable onPress={() => setMode(mode === 'sign-up' ? 'sign-in' : 'sign-up')}>
          <Text style={styles.switch}>{mode === 'sign-up' ? 'I already have an account' : 'Need an account?'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 14 },
  back: { color: colors.pink, fontWeight: '700' },
  notice: { color: colors.teal, lineHeight: 20 },
  switch: { color: colors.text, textAlign: 'center', fontWeight: '700' },
});
