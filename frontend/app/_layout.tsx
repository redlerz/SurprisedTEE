import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import * as NavigationBar from 'expo-navigation-bar';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { LilitaOne_400Regular } from '@expo-google-fonts/lilita-one';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider } from '../src/lib/auth';
import { colors } from '../src/theme';
import { initAnalytics, trackScreen } from '../src/lib/analytics';
import { useCurrencyStore } from '../src/lib/currency';
import { useLanguageStore } from '../src/i18n';

// Keep the native splash up until the brand fonts are ready.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function ScreenTracker() {
  const pathname = usePathname();
  useEffect(() => {
    // Keep order ids out of analytics.
    trackScreen(pathname.replace(/^\/order\/[^/]+/, '/order/[id]'));
  }, [pathname]);
  return null;
}

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    LilitaOne_400Regular,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });
  const ready = loaded || !!fontError;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  useEffect(() => {
    void initAnalytics();
    void useCurrencyStore.getState().hydrate();
    void useLanguageStore.getState().hydrate();
    if (Platform.OS === 'android') {
      // Dark navigation-bar buttons over the white tab bar (edge-to-edge).
      void NavigationBar.setButtonStyleAsync('dark').catch(() => undefined);
    }
  }, []);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <ScreenTracker />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
              animation: 'fade',
            }}
          />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
