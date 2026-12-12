import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import type { PublicOrder } from '../../../supabase/functions/_shared/orderModel.ts';
import { listOrders } from '../../src/lib/api';
import { useAuth } from '../../src/lib/auth';
import { Screen } from '../../src/components/Screen';
import { colors, fonts, palette, sticker } from '../../src/theme';
import { statusLabel } from '../../src/lib/status';
import { useI18n } from '../../src/i18n';

export default function OrdersScreen() {
  const router = useRouter();
  const auth = useAuth();
  const { t, money } = useI18n();
  const [orders, setOrders] = useState<PublicOrder[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!auth.sessionUserId) {
      setOrders([]);
      return;
    }
    setRefreshing(true);
    try {
      setOrders(await listOrders());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('orders.loadFailed'));
    } finally {
      setRefreshing(false);
    }
  }, [auth.sessionUserId, t]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  return (
    <Screen edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load()} tintColor={colors.pink} />}
      >
        <Text style={styles.title}>{t('orders.title')}</Text>
        {!auth.sessionUserId ? <Text style={styles.muted}>{t('orders.emptyGuest')}</Text> : null}
        {auth.isGuest ? (
          <Pressable style={styles.card} onPress={() => router.push('/auth')}>
            <Text style={styles.cardTitle}>{t('orders.keepTitle')}</Text>
            <Text style={styles.muted}>{t('orders.keepCopy')}</Text>
          </Pressable>
        ) : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {auth.sessionUserId && orders.length === 0 && !error ? <Text style={styles.muted}>{t('orders.none')}</Text> : null}
        {orders.map((order) => (
          <Pressable key={order.id} style={styles.card} onPress={() => router.push(`/order/${order.id}`)}>
            <Text style={styles.cardTitle}>{order.mode === 'surprise' ? t('orders.surprise') : t('orders.custom')}</Text>
            <Text style={styles.muted}>{statusLabel(order.status)} · {order.recipientName}</Text>
            <Text style={styles.price}>{money(order.totalCents, order.currency)}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 12 },
  title: { color: colors.text, fontSize: 38, lineHeight: 40, fontFamily: fonts.display },
  muted: { color: colors.muted, lineHeight: 20, fontFamily: fonts.body },
  error: { color: colors.danger, lineHeight: 20, fontFamily: fonts.bodyBold },
  card: { ...sticker(palette.white, 5, 3), padding: 16, gap: 6, marginRight: 5 },
  cardTitle: { color: colors.text, fontSize: 22, fontFamily: fonts.display },
  price: { color: colors.price, fontSize: 26, fontFamily: fonts.display, marginTop: 6 },
});
