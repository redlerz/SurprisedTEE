import React, { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { formatMoney } from '../../../supabase/functions/_shared/pricing.ts';
import type { PublicOrder } from '../../../supabase/functions/_shared/orderModel.ts';
import { getOrder } from '../../src/lib/api';
import { STATUS_FLOW, statusLabel } from '../../src/lib/status';
import { SealedTee, TeeMockup } from '../../src/components/TeeMockup';
import { colors } from '../../src/theme';
import type { GarmentColor } from '../../../supabase/functions/_shared/types.ts';

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setOrder(await getOrder(id));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the order.');
    }
  }, [id]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const reached = order ? STATUS_FLOW.indexOf(order.status) : -1;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.nav}>
          <Link href="/(tabs)/orders" style={styles.back}>Orders</Link>
          <Link href="/(tabs)" style={styles.back}>Shop</Link>
        </View>
        {!order && !error ? <Text style={styles.muted}>Loading…</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {order ? (
          <>
            <Text style={styles.title}>{order.sealed ? 'Surprise tee' : 'Custom tee'}</Text>
            <Text style={styles.status}>{statusLabel(order.status)}</Text>
            {order.sealed ? <SealedTee /> : (
              <TeeMockup
                color={(order.garmentColor as GarmentColor) || 'black'}
                text={order.customText ?? undefined}
                small={order.templateId === 'chest'}
              />
            )}
            <View style={styles.card}>
              {STATUS_FLOW.map((status, index) => (
                <Text key={status} style={[styles.step, index <= reached && styles.stepOn]}>
                  {index <= reached ? '●' : '○'} {statusLabel(status)}
                </Text>
              ))}
              {order.status === 'cancelled' || order.status === 'failed' ? (
                <Text style={styles.error}>{statusLabel(order.status)}</Text>
              ) : null}
            </View>
            <View style={styles.card}>
              <Text style={styles.line}>{order.recipientName}</Text>
              <Text style={styles.line}>{order.addressLine1}</Text>
              {order.addressLine2 ? <Text style={styles.line}>{order.addressLine2}</Text> : null}
              <Text style={styles.line}>{order.city} {order.postalCode} {order.shipCountry}</Text>
              <Text style={styles.line}>Size {order.size}{order.garmentColor ? ` · ${order.garmentColor}` : ''}</Text>
              {order.giftMessage ? <Text style={styles.line}>Gift note: {order.giftMessage}</Text> : null}
              {order.hidePrice ? <Text style={styles.muted}>The packing note does not include the price.</Text> : null}
              <Text style={styles.price}>{formatMoney(order.totalCents, order.currency)}</Text>
              {order.provider === 'mock' ? (
                <Text style={styles.muted}>Sandbox print partner. No garment will be produced until Gelato or Printful keys are set.</Text>
              ) : null}
              {order.providerError ? <Text style={styles.error}>{order.providerError}</Text> : null}
              {order.trackingNumber ? <Text style={styles.line}>Tracking {order.trackingNumber}</Text> : null}
              {order.trackingUrl ? (
                <Pressable onPress={() => void Linking.openURL(order.trackingUrl!)}>
                  <Text style={styles.link}>Track shipment</Text>
                </Pressable>
              ) : null}
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 14 },
  nav: { flexDirection: 'row', gap: 16 },
  back: { color: colors.pink, fontWeight: '700' },
  title: { color: colors.text, fontSize: 32, fontWeight: '800' },
  status: { color: colors.teal, fontWeight: '800' },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 16, gap: 6 },
  step: { color: colors.muted, fontSize: 15 },
  stepOn: { color: colors.text, fontWeight: '700' },
  line: { color: colors.text, lineHeight: 22 },
  muted: { color: colors.muted, lineHeight: 20 },
  price: { color: colors.teal, fontSize: 20, fontWeight: '800', marginTop: 4 },
  error: { color: colors.danger, lineHeight: 20 },
  link: { color: colors.pink, fontWeight: '800' },
});
