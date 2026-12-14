import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '../src/lib/auth';
import { readWelcomeSeen } from '../src/lib/welcome';
import { startRoute } from '../src/lib/welcomeRoute';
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
  const [welcomeSeen, setWelcomeSeen] = useState<boolean | null>(null);

  useEffect(() => {
    void hydrate();
    void readWelcomeSeen().then(setWelcomeSeen);
  }, [hydrate]);

  if (!ready || !auth.ready || welcomeSeen === null) {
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

  // Brand-new users get the intro once. Everyone else, including anyone who already did the quiz, goes home.
  return <Redirect href={startRoute({ welcomeSeen, quizSeen })} />;
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
});
