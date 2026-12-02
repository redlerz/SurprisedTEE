import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ErrorText, PrimaryButton, Subtitle, Title } from '../src/components/ui';
import { saveProfile } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { useStore } from '../src/store/useStore';
import { colors } from '../src/theme';

export default function RevealScreen() {
  const router = useRouter();
  const profile = useStore((state) => state.profile);
  const auth = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!profile) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.body}>
          <Title>No profile yet</Title>
          <PrimaryButton label="Take the quiz" onPress={() => router.replace('/quiz')} />
        </View>
      </SafeAreaView>
    );
  }

  const save = async () => {
    if (!auth.user) {
      router.push({ pathname: '/auth', params: { next: '/reveal' } });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveProfile(profile);
      router.replace('/surprise');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.kicker}>Your style profile</Text>
        <Title>{profile.title}</Title>
        <Subtitle>{profile.summary}</Subtitle>
        <View style={styles.card}>
          <Text style={styles.cardText}>
            Saving this profile is what a surprise tee is matched against. The print stays sealed. You can retake the quiz any time.
          </Text>
        </View>
        <ErrorText>{error}</ErrorText>
        <PrimaryButton
          label={auth.user ? 'Save and order a surprise' : 'Create an account to save it'}
          onPress={() => void save()}
          loading={saving}
        />
        <PrimaryButton label="Browse without saving" secondary onPress={() => router.replace('/(tabs)')} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 16 },
  kicker: { color: colors.pink, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 16 },
  cardText: { color: colors.text, lineHeight: 22 },
});
