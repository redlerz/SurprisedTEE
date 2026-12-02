import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { getLocales } from 'expo-localization';
import { formatMoney, teePrice } from '../../../supabase/functions/_shared/pricing.ts';
import { currencyForRegion, shopForCountry } from '../../../supabase/functions/_shared/regions.ts';
import { useAuth } from '../../src/lib/auth';
import { useStore } from '../../src/store/useStore';
import { colors } from '../../src/theme';

export default function HomeScreen() {
  const router = useRouter();
  const profile = useStore((state) => state.profile);
  const auth = useAuth();
  const region = getLocales()[0]?.regionCode ?? 'US';
  const shop = shopForCountry(region);
  const currency = currencyForRegion(shop?.region ?? null);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.brand}>SURPRISE<Text style={styles.accent}>tee</Text></Text>
        <Text style={styles.tag}>One tee. A gift, or yours. Not a subscription.</Text>
        {!auth.configured ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              Demo mode. Quiz, both ways to order, and sandbox checkout run on this device. Add Supabase keys to save accounts and take Stripe test payments.
            </Text>
          </View>
        ) : null}
        <Pressable accessibilityRole="button" style={styles.card} onPress={() => router.push(profile ? '/surprise' : '/quiz')}>
          <Text style={styles.kicker}>Complete surprise</Text>
          <Text style={styles.cardTitle}>We pick the print</Text>
          <Text style={styles.cardCopy}>
            {profile ? `${profile.title}. ${profile.summary}` : 'Six taps, then a style profile. The print stays sealed.'}
          </Text>
          <Text style={styles.price}>From {formatMoney(teePrice('surprise', currency), currency)}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.card} onPress={() => router.push('/custom')}>
          <Text style={styles.kicker}>Custom</Text>
          <Text style={styles.cardTitle}>Your artwork or a few words</Text>
          <Text style={styles.cardCopy}>Upload a PNG or SVG, or set type on a template. You see the mockup before you pay. No AI images.</Text>
          <Text style={styles.price}>From {formatMoney(teePrice('custom', currency), currency)}</Text>
        </Pressable>
        <Text style={styles.note}>
          Prices follow the shipping country: euros in the EU, dollars in the US. Shipping to both from day one.
          {shop ? '' : ' This device is outside those regions, so the tags above are in dollars until you choose a ship-to country.'}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 14 },
  brand: { color: colors.text, fontSize: 36, fontWeight: '900' },
  accent: { color: colors.pink },
  tag: { color: colors.muted, fontSize: 16, marginBottom: 6 },
  banner: { backgroundColor: '#1a1408', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#3a3018' },
  bannerText: { color: '#f0d78c', lineHeight: 20 },
  card: { backgroundColor: colors.card, borderRadius: 22, padding: 18, gap: 6, borderWidth: 1, borderColor: colors.line },
  kicker: { color: colors.pink, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase', fontSize: 12 },
  cardTitle: { color: colors.text, fontSize: 24, fontWeight: '800' },
  cardCopy: { color: colors.muted, lineHeight: 20 },
  price: { color: colors.teal, fontWeight: '800', marginTop: 6 },
  note: { color: colors.muted, lineHeight: 20, marginTop: 4 },
});
