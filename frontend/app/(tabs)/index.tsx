import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { teePrice } from '../../../supabase/functions/_shared/pricing.ts';
import type { Currency, OrderMode } from '../../../supabase/functions/_shared/types.ts';
import { useAuth } from '../../src/lib/auth';
import { track } from '../../src/lib/analytics';
import { useDisplayCurrency } from '../../src/lib/currency';
import { profileTitle, useI18n } from '../../src/i18n';
import { useStore } from '../../src/store/useStore';
import { Screen } from '../../src/components/Screen';
import { TeeArt } from '../../src/components/TeeArt';
import { Wordmark } from '../../src/components/Wordmark';
import { colors, fonts, hardShadow, palette, sticker, type } from '../../src/theme';
import { G, Rect, Text as SvgText } from 'react-native-svg';

function WordsSticker() {
  const { t } = useI18n();
  return (
    <G rotation={-4} origin="120, 124">
      <Rect x={74} y={92} width={92} height={64} rx={9} fill={palette.sun} stroke={palette.ink} strokeWidth={4} />
      <SvgText x={120} y={119} textAnchor="middle" fontFamily={fonts.display} fontSize={22} fill={palette.ink}>
        {t('home.wordsYour')}
      </SvgText>
      <SvgText x={120} y={143} textAnchor="middle" fontFamily={fonts.display} fontSize={22} fill={palette.pink} stroke={palette.ink} strokeWidth={1.2}>
        {t('home.wordsWords')}
      </SvgText>
    </G>
  );
}


function Chip({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <View style={styles.chip}>
      <Ionicons name={icon} size={14} color={palette.ink} />
      <Text style={styles.chipText}>{label}</Text>
    </View>
  );
}

function PriceRow({ mode, currency }: { mode: OrderMode; currency: Currency }) {
  const { t, fromPrice } = useI18n();
  const price = fromPrice(teePrice(mode, currency), currency);
  return (
    <View style={styles.bottom} pointerEvents="none">
      <View style={styles.price} accessibilityLabel={t('home.fromA11y', { price })}>
        <Text style={styles.priceFrom}>{t('home.from')}</Text>
        <Text style={styles.priceValue}>{price}</Text>
      </View>
      <View style={styles.go}>
        <Ionicons name="arrow-forward" size={22} color={palette.sun} />
      </View>
    </View>
  );
}

const STEPS: { n: string; bg: string; label: 'home.step1' | 'home.step2' | 'home.step3' }[] = [
  { n: '1', bg: palette.pink, label: 'home.step1' },
  { n: '2', bg: palette.sun, label: 'home.step2' },
  { n: '3', bg: palette.mint, label: 'home.step3' },
];

export default function HomeScreen() {
  const router = useRouter();
  const profile = useStore((state) => state.profile);
  const auth = useAuth();
  const currency = useDisplayCurrency();
  const { t, fromPrice } = useI18n();

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Wordmark height={38} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.profileA11y')}
            hitSlop={8}
            style={({ pressed }) => [styles.profileBtn, pressed && styles.pressedSmall]}
            onPress={() => router.push('/profile')}
          >
            <Ionicons name="person-outline" size={22} color={palette.ink} />
          </Pressable>
        </View>
        <Text style={styles.tag} accessibilityRole="header">
          <Text style={styles.tagAccent}>{t('home.tagAccent')}</Text>{t('home.tagRest')}
        </Text>
        <View style={styles.chips}>
          <Chip icon="checkmark" label={t('home.chipNoSub')} />
          <Chip icon="globe-outline" label={t('home.chipShips')} />
        </View>
        {!auth.configured ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              {t('home.demoBanner')}
            </Text>
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.surprise.a11y', { price: fromPrice(teePrice('surprise', currency), currency) })}
          style={({ pressed }) => [styles.card, { backgroundColor: palette.mint }, pressed && styles.pressed]}
          onPress={() => { track('mode_selected', { mode: 'surprise' }); router.push(profile ? '/surprise' : '/quiz'); }}
        >
          <View style={styles.cardText}>
            <Text style={styles.kicker}>{t('home.surprise.kicker')}</Text>
            <Text style={styles.cardTitle}>{t('home.surprise.title')}</Text>
            <Text style={styles.cardCopy} numberOfLines={3}>
              {profile ? t('home.surprise.copyProfile', { title: profileTitle(profile) }) : t('home.surprise.copyQuiz')}
            </Text>
          </View>
          <View style={[styles.art, { transform: [{ rotate: '7deg' }] }]} pointerEvents="none">
            <TeeArt size={164} face />
          </View>
          <PriceRow mode="surprise" currency={currency} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.custom.a11y', { price: fromPrice(teePrice('custom', currency), currency) })}
          style={({ pressed }) => [styles.card, { backgroundColor: palette.lilac }, pressed && styles.pressed]}
          onPress={() => { track('mode_selected', { mode: 'custom' }); router.push('/custom'); }}
        >
          <View style={styles.cardText}>
            <Text style={styles.kicker}>{t('home.custom.kicker')}</Text>
            <Text style={styles.cardTitle}>{t('home.custom.title')}</Text>
            <Text style={styles.cardCopy} numberOfLines={3}>{t('home.custom.copy')}</Text>
          </View>
          <View style={[styles.art, { transform: [{ rotate: '-6deg' }] }]} pointerEvents="none">
            <TeeArt size={164} fill={palette.white}>
              <WordsSticker />
            </TeeArt>
          </View>
          <PriceRow mode="custom" currency={currency} />
        </Pressable>
        <View style={styles.how} accessibilityLabel={t('home.how.a11y')}>
          {STEPS.map((step, i) => (
            <React.Fragment key={step.n}>
              {i > 0 ? <Ionicons name="chevron-forward" size={14} color={palette.ink} style={styles.sep} /> : null}
              <View style={styles.step}>
                <View style={[styles.num, { backgroundColor: step.bg }]}>
                  <Text style={styles.numText}>{step.n}</Text>
                </View>
                <Text style={styles.stepText}>{t(step.label)}</Text>
              </View>
            </React.Fragment>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24 },
  header: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  profileBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: palette.white,
    borderWidth: 3,
    borderColor: palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...hardShadow(3),
  },
  pressedSmall: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: `1px 1px 0px ${palette.ink}` },
  tag: { fontFamily: fonts.display, fontSize: 28, lineHeight: 30, color: colors.text, marginTop: 14 },
  tagAccent: { color: palette.cobalt },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: palette.white,
    borderWidth: 2.5,
    borderColor: palette.ink,
    borderRadius: 999,
    paddingLeft: 8,
    paddingRight: 10,
    paddingVertical: 3,
    ...hardShadow(2),
  },
  chipText: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text },
  banner: { ...sticker(palette.cream, 4, 3), borderRadius: 16, padding: 12, marginTop: 16 },
  bannerText: { color: colors.text, lineHeight: 19, fontFamily: fonts.body, fontSize: 13 },
  card: { ...sticker(palette.white, 7, 4), padding: 18, minHeight: 224, marginTop: 16, marginRight: 7, overflow: 'visible' },
  pressed: { transform: [{ translateX: 4 }, { translateY: 4 }], boxShadow: `3px 3px 0px ${palette.ink}` },
  cardText: { width: '60%', gap: 8, zIndex: 2 },
  kicker: type.kicker,
  cardTitle: { fontFamily: fonts.display, fontSize: 27, lineHeight: 28, color: colors.text },
  cardCopy: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.text },
  bottom: {
    marginTop: 'auto',
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 3,
  },
  price: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    backgroundColor: palette.white,
    borderWidth: 3,
    borderColor: palette.ink,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    ...hardShadow(3),
  },
  priceFrom: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.text },
  priceValue: { fontFamily: fonts.display, fontSize: 20, color: colors.text },
  go: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '3px 3px 0px rgba(20,20,20,0.35)',
  },
  art: { position: 'absolute', right: -10, top: 8, zIndex: 1 },
  how: {
    marginTop: 20,
    marginRight: 4,
    backgroundColor: palette.cream,
    borderWidth: 3,
    borderColor: palette.ink,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...hardShadow(4),
  },
  step: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  num: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2.5,
    borderColor: palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { fontFamily: fonts.display, fontSize: 14, color: colors.text, lineHeight: 17 },
  stepText: { fontFamily: fonts.bodyBold, fontSize: 12, lineHeight: 14, color: colors.text },
  sep: { opacity: 0.55 },
});
