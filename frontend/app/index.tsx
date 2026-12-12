import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '../src/lib/auth';
import { useStore } from '../src/store/useStore';
import { Halftone } from '../src/components/Screen';
import { TeeArt } from '../src/components/TeeArt';
import { Wordmark } from '../src/components/Wordmark';
import { colors, palette } from '../src/theme';

export default function Index() {
  const hydrate = useStore((state) => state.hydrate);
  const ready = useStore((state) => state.ready);
  const quizSeen = useStore((state) => state.quizSeen);
  const auth = useAuth();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  if (!ready || !auth.ready) {
    return (
      <View style={styles.splash}>
        <Halftone />
        <TeeArt size={180} face />
        <View style={{ marginTop: 18 }}>
          <Wordmark height={52} />
        </View>
        <ActivityIndicator color={palette.ink} style={{ marginTop: 24 }} />
      </View>
    );
  }

  if (!quizSeen) return <Redirect href="/quiz" />;
  return <Redirect href="/(tabs)" />;
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
});
