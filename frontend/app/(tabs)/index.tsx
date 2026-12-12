import React, { useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { teePrice } from '../../../supabase/functions/_shared/pricing.ts';
import type { Currency, OrderMode } from '../../../supabase/functions/_shared/types.ts';
import { useAuth } from '../../src/lib/auth';
import { track } from '../../src/lib/analytics';
import { useDisplayCurrency } from '../../src/lib/currency';
import { useI18n, type Key } from '../../src/i18n';
import { ARCHETYPE_EMOJI, archetypeFor } from '../../src/lib/archetype';
import { nextTeaser } from '../../src/lib/teasers';
import { useStore } from '../../src/store/useStore';
import { Screen } from '../../src/components/Screen';
import { FlipWordsTee, LivingTee, RotatingHeadline, ShakeHint, ShakeSensor, useHomeMotion } from '../../src/components/HomeFun';
import { Wordmark } from '../../src/components/Wordmark';
import { colors, fonts, hardShadow, palette, sticker, type } from '../../src/theme';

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
  const resetQuiz = useStore((state) => state.resetQuiz);
  const motion = useHomeMotion();
  const archetype = profile ? archetypeFor(profile) : null;
  const archetypeName = archetype ? t(`archetype.${archetype}.name` as Key) : '';
  const [poke, setPoke] = useState(0);
  const [idea, setIdea] = useState<number | null>(null);

  const showHint = useCallback((source: 'shake' | 'long_press') => {
    setIdea((current) => {
      const next = nextTeaser(current);
      track('home_shake_hint', { source, reroll: current !== null });
      return next;
    });
    if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => undefined);
  }, []);
  const onShake = useCallback(() => showHint('shake'), [showHint]);

  const pokeTee = () => {
    setPoke((n) => n + 1);
    if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  };

  const retake = () => {
    track('home_badge_retake', { archetype });
    void resetQuiz();
    router.push('/quiz');
  };

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="image"
            accessibilityLabel="SURPRISE tee"
            accessibilityHint={t('home.wordmarkHint')}
            onLongPress={() => showHint('long_press')}
            delayLongPress={450}
          >
            <Wordmark height={38} />
          </Pressable>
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
        <RotatingHeadline active={motion.active} still={motion.still} />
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
          accessibilityLabel={
            archetype
              ? t('home.badge.a11y', { name: archetypeName, price: fromPrice(teePrice('surprise', currency), currency) })
              : t('home.surprise.a11y', { price: fromPrice(teePrice('surprise', currency), currency) })
          }
          style={({ pressed }) => [styles.card, { backgroundColor: palette.mint }, pressed && styles.pressed]}
          onPressIn={pokeTee}
          onPress={() => { track('mode_selected', { mode: 'surprise' }); router.push(profile ? '/surprise' : '/quiz'); }}
        >
          <View style={styles.cardText}>
            <Text style={styles.kicker}>{t('home.surprise.kicker')}</Text>
            <Text style={styles.cardTitle}>{t('home.surprise.title')}</Text>
            {archetype ? (
              <>
                <View style={styles.badge}>
                  <Text style={styles.badgeEmoji}>{ARCHETYPE_EMOJI[archetype]}</Text>
                  <Text style={styles.badgeName}>{archetypeName}</Text>
                </View>
                <Text style={styles.cardCopy}>{t('home.badge.sealed')}</Text>
                <Pressable accessibilityRole="link" hitSlop={8} onPress={retake} style={styles.retake}>
                  <Ionicons name="refresh" size={13} color={palette.ink} />
                  <Text style={styles.retakeText}>{t('home.badge.retake')}</Text>
                </Pressable>
              </>
            ) : (
              <Text style={styles.cardCopy} numberOfLines={3}>{t('home.surprise.copyQuiz')}</Text>
            )}
          </View>
          <View style={[styles.art, { transform: [{ rotate: '7deg' }] }]} pointerEvents="none">
            <LivingTee size={164} active={motion.active} still={motion.still} poke={poke} />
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
            <FlipWordsTee size={164} active={motion.active} still={motion.still} />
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
      {motion.active ? <ShakeSensor onShake={onShake} /> : null}
      <ShakeHint
        visible={idea !== null}
        idea={idea ?? 0}
        goLabel={profile ? t('home.shake.goOrder') : t('home.shake.goQuiz')}
        onAnother={() => showHint(idea === null ? 'long_press' : 'shake')}
        onGo={() => {
          setIdea(null);
          router.push(profile ? '/surprise' : '/quiz');
        }}
        onClose={() => setIdea(null)}
      />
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
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: palette.white,
    borderWidth: 3,
    borderColor: palette.ink,
    borderRadius: 14,
    paddingVertical: 3,
    paddingLeft: 7,
    paddingRight: 10,
    maxWidth: '100%',
    transform: [{ rotate: '-2deg' }],
    ...hardShadow(3),
  },
  badgeEmoji: { fontSize: 17 },
  badgeName: { fontFamily: fonts.display, fontSize: 17, lineHeight: 21, color: colors.text, flexShrink: 1 },
  retake: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  retakeText: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text, textDecorationLine: 'underline' },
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
