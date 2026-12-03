import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ErrorText, PrimaryButton, Subtitle, Title } from '../src/components/ui';
import { saveProfile } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { useStore } from '../src/store/useStore';
import { Screen } from '../src/components/Screen';
import { TeeArt } from '../src/components/TeeArt';
import { colors, fonts, palette, sticker, type } from '../src/theme';

export default function RevealScreen() {
  const router = useRouter();
  const profile = useStore((state) => state.profile);
  const auth = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!profile) {
    return (
      <Screen>
        <View style={styles.body}>
          <Title>No profile yet</Title>
          <PrimaryButton label="Take the quiz" onPress={() => router.replace('/quiz')} />
        </View>
      </Screen>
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
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.art} pointerEvents="none">
          <TeeArt size={190} face />
        </View>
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
