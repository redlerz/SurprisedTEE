import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Text as SvgText } from 'react-native-svg';
import { teePrice } from '../../supabase/functions/_shared/pricing.ts';
import { track } from '../src/lib/analytics';
import { useDisplayCurrency } from '../src/lib/currency';
import { markWelcomeSeen } from '../src/lib/welcome';
import { WELCOME_STEPS } from '../src/lib/welcomeRoute';
import { useI18n } from '../src/i18n';
import { Screen } from '../src/components/Screen';
import { Wordmark } from '../src/components/Wordmark';
import { MysteryStage } from '../src/components/MysteryStage';
import { FlipWordsTee, LivingTee } from '../src/components/HomeFun';
import { HowItWorks } from '../src/components/HowItWorks';
import { TeeArt } from '../src/components/TeeArt';
import { PrimaryButton } from '../src/components/ui';
import { colors, fonts, hardShadow, palette, sticker } from '../src/theme';

const NEVER = { reduceMotion: ReduceMotion.Never };

/** The "?!" tee rocks gently. Reduced motion keeps it still. */
function RockingMystery({ still }: { still: boolean }) {
  const rot = useSharedValue(-2);
  useEffect(() => {
    if (still) {
      rot.value = 0;
      return;
    }
    rot.value = withRepeat(
      withSequence(
        withTiming(2.5, { duration: 1400, easing: Easing.inOut(Easing.quad), ...NEVER }),
        withTiming(-2.5, { duration: 1400, easing: Easing.inOut(Easing.quad), ...NEVER }),
      ),
      -1,
      false,
    );
    return () => {
      rot.value = 0;
    };
  }, [still, rot]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value}deg` }] }));
  return (
    <Animated.View style={style}>
      <MysteryStage tint={palette.pink} />
    </Animated.View>
  );
}

/** The SEALED sticker from the sealed-order screen. */
function SealedSticker() {
  const { t } = useI18n();
  const INK = palette.ink;
  return (
    <Svg width={104} height={104} viewBox="-52 -52 104 104">
      <G rotation={-10}>
        <Circle cx={4} cy={5} r={42} fill={INK} />
        <Circle r={42} fill={palette.sun} stroke={INK} strokeWidth={5} />
        <Circle r={34} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="3 4" />
        <SvgText y={6} textAnchor="middle" fontFamily={fonts.display} fontSize={22} fill={INK}>{t('sealed.sticker')}</SvgText>
        <SvgText y={21} textAnchor="middle" fontFamily={fonts.bodyBold} fontSize={7} letterSpacing={0.4} fill={INK}>{t('sealed.stickerSub')}</SvgText>
        <SvgText y={-14} textAnchor="middle" fontFamily={fonts.display} fontSize={12} fill={palette.pink} stroke={INK} strokeWidth={1.2}>★ ★ ★</SvgText>
      </G>
    </Svg>
  );
}

function Dots({ page }: { page: number }) {
  const { t } = useI18n();
  return (
    <View
      style={styles.dots}
      accessible
      accessibilityLabel={t('welcome.step', { n: page + 1, total: WELCOME_STEPS })}
    >
      {Array.from({ length: WELCOME_STEPS }, (_, i) => (
        <View key={i} style={[styles.dot, i === page && styles.dotOn]} />
      ))}
    </View>
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const { t, fromPrice } = useI18n();
  const currency = useDisplayCurrency();
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const scroller = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);
  const last = page === WELCOME_STEPS - 1;

  useEffect(() => {
    track('onboarding_viewed');
  }, []);
  useEffect(() => {
    track('onboarding_step', { step: page + 1 });
  }, [page]);

  const goTo = useCallback(
    (index: number) => {
      scroller.current?.scrollTo({ x: index * width, animated: !still });
      setPage(index);
    },
    [width, still],
  );

  // Android back: on screens 2 and 3 go to the previous screen. On screen 1 it behaves as usual.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page > 0) {
        goTo(page - 1);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [page, goTo]);

  const leave = (event: 'onboarding_completed' | 'onboarding_skipped') => {
    track(event, { step: page + 1 });
    void markWelcomeSeen();
    router.replace('/(tabs)');
  };

  const onSettle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / width);
    if (index >= 0 && index < WELCOME_STEPS) setPage(index);
  };

  const surprisePrice = fromPrice(teePrice('surprise', currency), currency);
  const customPrice = fromPrice(teePrice('custom', currency), currency);

  return (
    <Screen>
      <View style={styles.top}>
        <Wordmark height={30} />
        <Pressable accessibilityRole="button" onPress={() => leave('onboarding_skipped')} hitSlop={10}>
          <Text style={styles.skip}>{t('common.skip')}</Text>
        </Pressable>
      </View>

      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onSettle}
        scrollEventThrottle={16}
        style={styles.pager}
      >
        {/* 1: what it is */}
        <View style={[styles.page, { width }]}>
          <ScrollView contentContainerStyle={styles.pageBody} showsVerticalScrollIndicator={false}>
            <RockingMystery still={still} />
            <Text style={styles.title} accessibilityRole="header">{t('welcome.s1.title')}</Text>
            <Text style={styles.body}>{t('welcome.s1.body')}</Text>
          </ScrollView>
        </View>

        {/* 2: the two ways, and what "surprise" means */}
        <View style={[styles.page, { width }]}>
          <ScrollView contentContainerStyle={styles.pageBody} showsVerticalScrollIndicator={false}>
            <View style={styles.pair}>
              <View style={[styles.tile, { backgroundColor: palette.mint, transform: [{ rotate: '-2deg' }] }]}>
                <Text style={styles.kicker}>{t('home.surprise.kicker')}</Text>
                <LivingTee size={132} active={page === 1} still={still} poke={0} />
              </View>
              <View style={[styles.tile, { backgroundColor: palette.lilac, transform: [{ rotate: '2deg' }] }]}>
                <Text style={styles.kicker}>{t('home.custom.kicker')}</Text>
                <FlipWordsTee size={132} active={page === 1} still={still} />
              </View>
            </View>
            <Text style={styles.title} accessibilityRole="header">{t('welcome.s2.title')}</Text>
            <Text style={styles.body}>{t('welcome.s2.surprise')}</Text>
            <Text style={styles.body}>{t('welcome.s2.custom')}</Text>
          </ScrollView>
        </View>

        {/* 3: how it works, price, shipping */}
        <View style={[styles.page, { width }]}>
          <ScrollView contentContainerStyle={styles.pageBody} showsVerticalScrollIndicator={false}>
            <View style={styles.sealedStage} pointerEvents="none">
              <View style={{ transform: [{ rotate: '-4deg' }] }}>
                <TeeArt size={176} fill={palette.pink} face />
              </View>
              <View style={styles.sealedSticker}>
                <SealedSticker />
              </View>
            </View>
            <Text style={styles.title} accessibilityRole="header">{t('welcome.s3.title')}</Text>
            <Text style={styles.body}>{t('welcome.s3.body', { surprisePrice, customPrice })}</Text>
            <HowItWorks style={styles.how} />
          </ScrollView>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Dots page={page} />
        <PrimaryButton
          label={last ? t('welcome.go') : t('welcome.next')}
          onPress={() => (last ? leave('onboarding_completed') : goTo(page + 1))}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 10, height: 56 },
  skip: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.text,
    backgroundColor: palette.white,
    borderWidth: 3,
    borderColor: palette.ink,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 5,
    overflow: 'hidden',
    ...hardShadow(3),
  },
  pager: { flex: 1 },
  page: { flex: 1 },
  pageBody: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 16, gap: 12, flexGrow: 1, justifyContent: 'center' },
  title: { fontFamily: fonts.display, fontSize: 33, lineHeight: 35, color: colors.text, marginTop: 6 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.text },
  kicker: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.text },
  pair: { flexDirection: 'row', gap: 12, justifyContent: 'center', marginBottom: 6 },
  tile: { ...sticker(palette.white, 5, 3), flex: 1, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6, gap: 6, marginRight: 5 },
  sealedStage: { alignSelf: 'center', width: 260, height: 210, alignItems: 'center', justifyContent: 'center' },
  sealedSticker: { position: 'absolute', right: 0, bottom: 0 },
  how: { marginTop: 6 },
  footer: { paddingHorizontal: 20, paddingBottom: 16, paddingTop: 8, gap: 16 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: palette.white, borderWidth: 3, borderColor: palette.ink },
  dotOn: { width: 34, backgroundColor: palette.pink },
});
