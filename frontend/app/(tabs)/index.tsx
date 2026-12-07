import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getLocales } from 'expo-localization';
import { formatMoney, teePrice } from '../../../supabase/functions/_shared/pricing.ts';
import { currencyForRegion, shopForCountry } from '../../../supabase/functions/_shared/regions.ts';
import { useAuth } from '../../src/lib/auth';
import { track } from '../../src/lib/analytics';
import { useStore } from '../../src/store/useStore';
import { Screen } from '../../src/components/Screen';
import { TeeArt } from '../../src/components/TeeArt';
import { Wordmark } from '../../src/components/Wordmark';
import { colors, fonts, hardShadow, palette, sticker, type } from '../../src/theme';
import { G, Rect, Text as SvgText } from 'react-native-svg';

function WordsSticker() {
  return (
    <G rotation={-4} origin="120, 124">
      <Rect x={74} y={92} width={92} height={64} rx={9} fill={palette.sun} stroke={palette.ink} strokeWidth={4} />
      <SvgText x={120} y={119} textAnchor="middle" fontFamily={fonts.display} fontSize={22} fill={palette.ink}>
        YOUR
      </SvgText>
      <SvgText x={120} y={143} textAnchor="middle" fontFamily={fonts.display} fontSize={22} fill={palette.pink} stroke={palette.ink} strokeWidth={1.2}>
        WORDS
      </SvgText>
    </G>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const profile = useStore((state) => state.profile);
  const auth = useAuth();
  const region = getLocales()[0]?.regionCode ?? 'US';
  const shop = shopForCountry(region);
  const currency = currencyForRegion(shop?.region ?? null);

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.header}>
          <Wordmark height={40} />
          <Text style={styles.region}>{region.toUpperCase()} · {currency.toUpperCase()}</Text>
        </View>
        <Text style={styles.tag} accessibilityLabel="One tee. A gift, or yours. Not a subscription.">
          <Text style={styles.tagAccent}>One tee.</Text> A gift, or yours.
        </Text>
        <Text style={styles.noSub}>Not a subscription.</Text>
        {!auth.configured ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              Demo mode. Quiz, both ways to order, and sandbox checkout run on this device. Add Supabase keys to save accounts and take Stripe test payments.
            </Text>
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.card, { backgroundColor: palette.mint }, pressed && styles.pressed]}
          onPress={() => { track('mode_selected', { mode: 'surprise' }); router.push(profile ? '/surprise' : '/quiz'); }}
        >
          <View style={styles.cardText}>
            <Text style={styles.kicker}>Complete surprise</Text>
            <Text style={styles.cardTitle}>We pick the print</Text>
            <Text style={styles.cardCopy}>
              {profile ? `${profile.title}. ${profile.summary}` : 'Six taps, then a style profile. The print stays sealed.'}
            </Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.price}>From {formatMoney(teePrice('surprise', currency), currency)}</Text>
            <View style={styles.arrow}><Ionicons name="arrow-forward" size={18} color={palette.ink} /></View>
          </View>
          <View style={[styles.art, { transform: [{ rotate: '7deg' }] }]} pointerEvents="none">
            <TeeArt size={168} face />
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.card, { backgroundColor: palette.lilac }, pressed && styles.pressed]}
          onPress={() => { track('mode_selected', { mode: 'custom' }); router.push('/custom'); }}
        >
          <View style={styles.cardText}>
            <Text style={styles.kicker}>Custom</Text>
            <Text style={styles.cardTitle}>Your artwork or a few words</Text>
            <Text style={styles.cardCopy}>Upload a PNG or SVG, or set type on a template. You see the mockup before you pay. No AI images.</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.price}>From {formatMoney(teePrice('custom', currency), currency)}</Text>
            <View style={styles.arrow}><Ionicons name="arrow-forward" size={18} color={palette.ink} /></View>
          </View>
          <View style={[styles.art, { transform: [{ rotate: '-6deg' }] }]} pointerEvents="none">
            <TeeArt size={168} fill={palette.white}>
              <WordsSticker />
            </TeeArt>
          </View>
        </Pressable>
        <Text style={styles.note}>
          Prices follow the shipping country: euros in the EU, dollars in the US. Shipping to both from day one.
          {shop ? '' : ' This device is outside those regions, so the tags above are in dollars until you choose a ship-to country.'}
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 16, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  region: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.text,
    backgroundColor: palette.white,
    borderWidth: 3,
    borderColor: palette.ink,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: 'hidden',
    ...hardShadow(3),
  },
  tag: { fontFamily: fonts.display, fontSize: 34, lineHeight: 36, color: colors.text, marginTop: 4 },
  tagAccent: { color: palette.cobalt },
  noSub: {
    alignSelf: 'flex-start',
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.text,
    backgroundColor: palette.white,
    borderWidth: 3,
    borderColor: palette.ink,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 4,
    overflow: 'hidden',
    marginTop: -6,
    marginBottom: 4,
    transform: [{ rotate: '-2deg' }],
    ...hardShadow(3),
  },
  banner: { ...sticker(palette.cream, 4, 3), borderRadius: 16, padding: 12 },
  bannerText: { color: colors.text, lineHeight: 19, fontFamily: fonts.body, fontSize: 13 },
  card: { ...sticker(palette.white, 7, 4), padding: 18, minHeight: 222, marginRight: 6, gap: 12, overflow: 'visible' },
  pressed: { transform: [{ translateX: 3 }, { translateY: 3 }], boxShadow: `3px 3px 0px ${palette.ink}` },
  cardText: { width: '56%', gap: 8, zIndex: 2 },
  kicker: type.kicker,
  cardTitle: { fontFamily: fonts.display, fontSize: 26, lineHeight: 27, color: colors.text },
  cardCopy: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.text },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 'auto' },
  price: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.text },
  arrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: palette.white,
    borderWidth: 3,
    borderColor: palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  art: { position: 'absolute', right: -14, top: 6 },
  note: { color: colors.text, lineHeight: 18, marginTop: 6, fontFamily: fonts.body, fontSize: 12.5 },
});
