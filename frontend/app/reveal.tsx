import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ErrorText, PrimaryButton, Subtitle, Title } from '../src/components/ui';
import { saveProfile } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { track } from '../src/lib/analytics';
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

  const hasProfile = Boolean(profile);
  useEffect(() => {
    if (hasProfile) track('reveal_viewed', { is_guest: !auth.user });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasProfile]);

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
      setError(err instanceof Error ? err.message : 'Could not save the profile.');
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
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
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
            A surprise tee is matched to this profile. The print stays sealed. No account needed to order, and you can retake the quiz any time.
          </Text>
        </View>
        <ErrorText>{error}</ErrorText>
        <PrimaryButton
          label={auth.user ? 'Save and order a surprise' : 'Order my surprise tee'}
          onPress={() => void order()}
          loading={saving}
        />
        {auth.user ? null : (
          <PrimaryButton label="Sign in with Google to save it" secondary onPress={() => void google()} loading={saving} />
        )}
        <PrimaryButton label="Browse without ordering" secondary onPress={() => { track('reveal_continue', { action: 'browse' }); router.replace('/(tabs)'); }} />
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
