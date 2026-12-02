import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { formatMoney } from '../../../supabase/functions/_shared/pricing.ts';
import type { PublicOrder } from '../../../supabase/functions/_shared/orderModel.ts';
import { listOrders } from '../../src/lib/api';
import { useAuth } from '../../src/lib/auth';
import { colors } from '../../src/theme';
import { statusLabel } from '../../src/lib/status';

export default function OrdersScreen() {
  const router = useRouter();
  const auth = useAuth();
  const [orders, setOrders] = useState<PublicOrder[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!auth.user) {
      setOrders([]);
      return;
    }
    setRefreshing(true);
    try {
      setOrders(await listOrders());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load orders.');
    } finally {
      setRefreshing(false);
    }
  }, [auth.user]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load()} tintColor={colors.pink} />}
      >
        <Text style={styles.title}>Orders</Text>
        {!auth.user ? <Text style={styles.muted}>Sign in to see orders placed on this account.</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {auth.user && orders.length === 0 && !error ? <Text style={styles.muted}>No tees yet.</Text> : null}
        {orders.map((order) => (
          <Pressable key={order.id} style={styles.card} onPress={() => router.push(`/order/${order.id}`)}>
            <Text style={styles.cardTitle}>{order.mode === 'surprise' ? 'Surprise tee' : 'Custom tee'}</Text>
            <Text style={styles.muted}>{statusLabel(order.status)} · {order.recipientName}</Text>
            <Text style={styles.price}>{formatMoney(order.totalCents, order.currency)}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 12 },
  title: { color: colors.text, fontSize: 34, fontWeight: '800' },
  muted: { color: colors.muted, lineHeight: 20 },
  error: { color: colors.danger },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 16, gap: 4 },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  price: { color: colors.teal, fontWeight: '700' },
});
