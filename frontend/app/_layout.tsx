import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StripeProvider } from '@stripe/stripe-react-native';
import { useStore } from '../src/store/useStore';

const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || 'pk_live_51QsVndGGgXbUR659iqnMzARI34lsut0sQqr8JGIsr0XqPsQaVLOSsHpsZjXSPjz9ziYplvZWprFFFJ2Nn6peJelt008aYkkhNb';

export default function RootLayout() {
  const { loadUserFromStorage } = useStore();

  useEffect(() => {
    loadUserFromStorage();
  }, []);

  return (
    <StripeProvider
      publishableKey={STRIPE_PUBLISHABLE_KEY}
      merchantIdentifier="merchant.com.surprisetee.app"
    >
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      </SafeAreaProvider>
    </StripeProvider>
  );
}
