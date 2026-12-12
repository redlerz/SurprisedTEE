import React, { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link, useFocusEffect, useLocalSearchParams } from 'expo-router';
import type { PublicOrder } from '../../../supabase/functions/_shared/orderModel.ts';
import { getOrder } from '../../src/lib/api';
import { useAuth } from '../../src/lib/auth';
import { STATUS_FLOW, statusLabel } from '../../src/lib/status';
import { tDyn, useI18n } from '../../src/i18n';
import { SealedTee, TeeMockup } from '../../src/components/TeeMockup';
import { Screen } from '../../src/components/Screen';
import { colors, fonts, hardShadow, palette, sticker, type } from '../../src/theme';
import type { GarmentColor } from '../../../supabase/functions/_shared/types.ts';
import { parseTextColor, TEXT_HEX } from '../../../supabase/functions/_shared/textColor.ts';

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const auth = useAuth();
  const { t, money } = useI18n();
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setOrder(await getOrder(id));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('order.loadFailed'));
    }
  }, [id, t]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const reached = order ? STATUS_FLOW.indexOf(order.status) : -1;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.nav}>
          <Link href="/(tabs)/orders" style={styles.back}>{t('order.orders')}</Link>
          <Link href="/(tabs)" style={styles.back}>{t('order.shop')}</Link>
        </View>
        {!order && !error ? <Text style={styles.muted}>{t('common.loading')}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {order ? (
          <>
            <Text style={styles.title}>{order.sealed ? t('orders.surprise') : t('orders.custom')}</Text>
            <Text style={styles.status}>{statusLabel(order.status)}</Text>
            {order.sealed ? <SealedTee /> : (
              <TeeMockup
                color={(order.garmentColor as GarmentColor) || 'black'}
                text={order.customText ?? undefined}
                small={order.templateId === 'chest'}
                template={order.templateId === 'two-line' || order.templateId === 'chest' || order.templateId === 'big-word' ? order.templateId : undefined}
                ink={parseTextColor(order.textColor) ? TEXT_HEX[parseTextColor(order.textColor)!] : undefined}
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
              <Text style={styles.line}>{t('order.sizeLine', { size: order.size })}{order.garmentColor ? ` · ${tDyn('garment', order.garmentColor)}` : ''}{parseTextColor(order.textColor) ? ` · ${t('order.textInk', { ink: tDyn('textColour', order.textColor!) })}` : ''}</Text>
              {order.giftMessage ? <Text style={styles.line}>{t('order.giftNote', { message: order.giftMessage })}</Text> : null}
              {order.hidePrice ? <Text style={styles.muted}>{t('order.noPrice')}</Text> : null}
              <Text style={styles.price}>{money(order.totalCents, order.currency)}</Text>
              {order.provider === 'mock' ? (
                <Text style={styles.muted}>{t('order.sandbox')}</Text>
              ) : null}
              {order.providerError ? <Text style={styles.error}>{order.providerError}</Text> : null}
              {order.trackingNumber ? <Text style={styles.line}>{t('order.tracking', { number: order.trackingNumber })}</Text> : null}
              {order.trackingUrl ? (
                <Pressable onPress={() => void Linking.openURL(order.trackingUrl!)}>
                  <Text style={styles.link}>{t('order.track')}</Text>
                </Pressable>
              ) : null}
            </View>
            {auth.isGuest ? (
              <Link href="/auth" style={styles.back}>{t('order.keepAccount')}</Link>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 14 },
  nav: { flexDirection: 'row', gap: 12 },
  back: { alignSelf: 'flex-start', fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text, backgroundColor: palette.white, borderWidth: 3, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5, overflow: 'hidden', ...hardShadow(3) },
  title: { color: colors.text, fontSize: 38, lineHeight: 40, fontFamily: fonts.display },
  status: { ...type.kicker, backgroundColor: palette.cobalt, color: palette.white, fontSize: 12 },
  card: { ...sticker(palette.white, 5, 3), padding: 16, gap: 6, marginRight: 5 },
  step: { color: colors.muted, fontSize: 15, fontFamily: fonts.body },
  stepOn: { color: colors.text, fontFamily: fonts.bodyBold },
  line: { color: colors.text, lineHeight: 22, fontFamily: fonts.body },
  muted: { color: colors.muted, lineHeight: 20, fontFamily: fonts.body },
  price: { color: colors.price, fontSize: 26, fontFamily: fonts.display, marginTop: 6 },
  error: { color: colors.danger, lineHeight: 20, fontFamily: fonts.bodyBold },
  link: { color: colors.link, fontFamily: fonts.bodyBold, textDecorationLine: 'underline' },
});
