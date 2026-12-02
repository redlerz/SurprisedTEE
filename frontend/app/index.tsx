import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '../src/lib/auth';
import { useStore } from '../src/store/useStore';
import { colors } from '../src/theme';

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
        <Text style={styles.brand}>SURPRISE</Text>
        <Text style={styles.accent}>tee</Text>
        <ActivityIndicator color={colors.pink} style={{ marginTop: 24 }} />
      </View>
    );
  }

  if (!quizSeen) return <Redirect href="/quiz" />;
  return <Redirect href="/(tabs)" />;
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  brand: { color: colors.text, fontSize: 42, fontWeight: '900' },
  accent: { color: colors.pink, fontSize: 42, fontWeight: '900', marginTop: -8 },
});
