import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Animated, {
  Easing,
  ReduceMotion,
  SensorType,
  runOnJS,
  useAnimatedReaction,
  useAnimatedSensor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { G, Line, Rect, Path, Text as SvgText } from 'react-native-svg';
import { useI18n, type Key } from '../i18n';
import { createShakeDetector } from '../lib/shake';
import { TEASER_EMOJI, teaserKey } from '../lib/teasers';
import { colors, fonts, hardShadow, palette, type } from '../theme';
import { TEE_VIEWBOX, TeeArt } from './TeeArt';

const NEVER = { reduceMotion: ReduceMotion.Never };
const VIEWBOX = `${TEE_VIEWBOX.x} ${TEE_VIEWBOX.y} ${TEE_VIEWBOX.size} ${TEE_VIEWBOX.size}`;

/** Ambient home motion runs only while the Create tab is focused and the app is in front. */
export function useHomeMotion(): { active: boolean; still: boolean } {
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const [foreground, setForeground] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setForeground(state === 'active'));
    return () => sub.remove();
  }, []);
  const still = useReducedMotion();
  return { active: focused && foreground, still };
}

/** Bang marks and shock lines around the tee, drawn in the tee's 258 box. */
function Bangs() {
  const bang = (x: number, y: number, rot: number, s: number) => (
    <G key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <SvgText textAnchor="middle" fontFamily={fonts.display} fontSize={54} fill={palette.ink} stroke={palette.ink} strokeWidth={12} strokeLinejoin="round">!</SvgText>
      <SvgText textAnchor="middle" fontFamily={fonts.display} fontSize={54} fill={palette.pink}>!</SvgText>
    </G>
  );
  const rays = [0, 1, 2, 3, 4].map((i) => {
    const a = ((-150 + i * 27) * Math.PI) / 180;
    return (
      <Line key={i} x1={120 + 128 * Math.cos(a)} y1={110 + 128 * Math.sin(a)} x2={120 + 150 * Math.cos(a)} y2={110 + 150 * Math.sin(a)} stroke={palette.ink} strokeWidth={6} strokeLinecap="round" />
    );
  });
  return (
    <>
      {rays}
      {bang(-22, 40, -22, 1)}
      {bang(236, 18, 16, 1.05)}
      {bang(200, -22, -8, 0.7)}
    </>
  );
}

/**
 * The surprised tee on the home card: blinks every 3 to 6 s, wobbles every 6 to 10 s, and jumps with
 * wide eyes when poke changes (the card's press-in). Reduced motion: no idle motion, a small pulse on poke.
 */
export function LivingTee({ size, active, still, poke }: { size: number; active: boolean; still: boolean; poke: number }) {
  const [blink, setBlink] = useState(0);
  const [shock, setShock] = useState(0);
  const rot = useSharedValue(0);
  const ty = useSharedValue(0);
  const sx = useSharedValue(1);
  const sy = useSharedValue(1);
  const bang = useSharedValue(0);

  useEffect(() => {
    if (!active || still) return;
    let open: ReturnType<typeof setTimeout> | undefined;
    let close: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      open = setTimeout(() => {
        setBlink(1);
        close = setTimeout(() => {
          setBlink(0);
          schedule();
        }, 140);
      }, 3000 + Math.random() * 3000);
    };
    schedule();
    return () => {
      clearTimeout(open);
      clearTimeout(close);
      setBlink(0);
    };
  }, [active, still]);

  useEffect(() => {
    if (!active || still) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      timer = setTimeout(() => {
        rot.value = withSequence(
          withTiming(-5.5, { duration: 110, ...NEVER }),
          withTiming(4.5, { duration: 140, ...NEVER }),
          withTiming(-3, { duration: 140, ...NEVER }),
          withTiming(1.5, { duration: 140, ...NEVER }),
          withTiming(0, { duration: 160, ...NEVER }),
        );
        schedule();
      }, 6000 + Math.random() * 4000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [active, still, rot]);

  const firstPoke = useRef(poke);
  useEffect(() => {
    if (poke === firstPoke.current) return;
    if (still) {
      sx.value = withSequence(withTiming(1.06, { duration: 90, ...NEVER }), withTiming(1, { duration: 120, ...NEVER }));
      sy.value = withSequence(withTiming(1.06, { duration: 90, ...NEVER }), withTiming(1, { duration: 120, ...NEVER }));
      return;
    }
    setShock(1);
    const done = setTimeout(() => setShock(0), 700);
    const up = { duration: 220, easing: Easing.out(Easing.quad), ...NEVER };
    const down = { duration: 240, easing: Easing.in(Easing.quad), ...NEVER };
    ty.value = withSequence(withTiming(-34, up), withTiming(0, down));
    rot.value = withSequence(withTiming(-14, up), withTiming(3, down), withTiming(0, { duration: 160, ...NEVER }));
    sy.value = withSequence(
      withTiming(0.88, { duration: 70, ...NEVER }),
      withTiming(1.06, { duration: 150, ...NEVER }),
      withTiming(1, { duration: 240, ...NEVER }),
      withTiming(0.88, { duration: 80, ...NEVER }),
      withTiming(1, { duration: 140, ...NEVER }),
    );
    sx.value = withSequence(
      withTiming(1.1, { duration: 70, ...NEVER }),
      withTiming(0.97, { duration: 150, ...NEVER }),
      withTiming(1, { duration: 240, ...NEVER }),
      withTiming(1.1, { duration: 80, ...NEVER }),
      withTiming(1, { duration: 140, ...NEVER }),
    );
    bang.value = withSequence(withTiming(1, { duration: 180, ...NEVER }), withDelay(320, withTiming(0, { duration: 300, ...NEVER })));
    return () => clearTimeout(done);
  }, [poke, still, rot, ty, sx, sy, bang]);

  const teeStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: ty.value }, { rotate: `${rot.value}deg` }, { scaleX: sx.value }, { scaleY: sy.value }],
  }));
  const bangStyle = useAnimatedStyle(() => ({ opacity: bang.value, transform: [{ scale: 0.7 + 0.3 * bang.value }] }));

  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[styles.origin, teeStyle]}>
        <TeeArt size={size} face blink={blink} shock={shock} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, bangStyle]}>
        <Svg width={size} height={size} viewBox={VIEWBOX} style={styles.overflow}>
          <Bangs />
        </Svg>
      </Animated.View>
    </View>
  );
}

const WORD_KEYS: [Key, Key][] = [
  ['home.wordsYour', 'home.wordsWords'],
  ['home.words2.top', 'home.words2.bottom'],
  ['home.words3.top', 'home.words3.bottom'],
  ['home.words4.top', 'home.words4.bottom'],
];

/** Font size that keeps the longest word inside the 92-wide sticker. */
export function stickerFontSize(top: string, bottom: string): number {
  const longest = Math.max(top.length, bottom.length, 1);
  return Math.min(22, 80 / (longest * 0.58));
}

/** The white Custom tee whose sticker flips like a card through sample words every 3 s. */
export function FlipWordsTee({ size, active, still }: { size: number; active: boolean; still: boolean }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const sx = useSharedValue(1);
  useEffect(() => {
    if (!active || still) return;
    let swap: ReturnType<typeof setTimeout> | undefined;
    const timer = setInterval(() => {
      sx.value = withTiming(0.04, { duration: 200, ...NEVER });
      swap = setTimeout(() => {
        setIndex((i) => (i + 1) % WORD_KEYS.length);
        sx.value = withTiming(1, { duration: 200, ...NEVER });
      }, 200);
    }, 3000);
    return () => {
      clearInterval(timer);
      clearTimeout(swap);
      sx.value = 1;
    };
  }, [active, still, sx]);
  const shown = still ? 0 : index;
  const top = t(WORD_KEYS[shown][0]);
  const bottom = t(WORD_KEYS[shown][1]);
  const fs = stickerFontSize(top, bottom);
  const flip = useAnimatedStyle(() => ({ transform: [{ scaleX: sx.value }] }));
  return (
    <View style={{ width: size, height: size }}>
      <TeeArt size={size} fill={palette.white} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, flip]}>
        <Svg width={size} height={size} viewBox={VIEWBOX}>
          <G rotation={-4} origin="120, 124">
            <Rect x={74} y={92} width={92} height={64} rx={9} fill={palette.sun} stroke={palette.ink} strokeWidth={4} />
            <SvgText x={120} y={119 - (22 - fs) * 0.15} textAnchor="middle" fontFamily={fonts.display} fontSize={fs} fill={palette.ink}>
              {top}
            </SvgText>
            <SvgText x={120} y={143 - (22 - fs) * 0.3} textAnchor="middle" fontFamily={fonts.display} fontSize={fs} fill={palette.pink} stroke={palette.ink} strokeWidth={1.2}>
              {bottom}
            </SvgText>
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
}

const HEADLINES: [Key, Key][] = [
  ['home.tagAccent', 'home.tagRest'],
  ['home.headline2.accent', 'home.headline2.rest'],
  ['home.headline3.accent', 'home.headline3.rest'],
  ['home.headline4.accent', 'home.headline4.rest'],
];

/** Today's headline first, then three more, one every 4 s. Reduced motion keeps the first line. */
export function RotatingHeadline({ active, still }: { active: boolean; still: boolean }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const shown = useSharedValue(1);
  useEffect(() => {
    if (!active || still) return;
    let swap: ReturnType<typeof setTimeout> | undefined;
    const timer = setInterval(() => {
      shown.value = withTiming(0, { duration: 200, ...NEVER });
      swap = setTimeout(() => {
        setIndex((i) => (i + 1) % HEADLINES.length);
        shown.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic), ...NEVER });
      }, 200);
    }, 4000);
    return () => {
      clearInterval(timer);
      clearTimeout(swap);
      shown.value = 1;
    };
  }, [active, still, shown]);
  const line = HEADLINES[still ? 0 : index];
  const style = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateY: (1 - shown.value) * 14 }] }));
  return (
    <Animated.View style={style}>
      <Text
        style={styles.tag}
        accessibilityRole="header"
        accessibilityLabel={`${t(HEADLINES[0][0])}${t(HEADLINES[0][1])}`}
        accessibilityLiveRegion="none"
      >
        <Text style={styles.tagAccent}>{t(line[0])}</Text>
        {t(line[1])}
      </Text>
    </Animated.View>
  );
}

function ShakeSensorNative({ onShake }: { onShake: () => void }) {
  const sensor = useAnimatedSensor(SensorType.ACCELEROMETER, { interval: 50 });
  const detector = useRef(createShakeDetector()).current;
  const handle = useCallback(
    (x: number, y: number, z: number) => {
      if (detector.push(x, y, z, Date.now())) onShake();
    },
    [detector, onShake],
  );
  useAnimatedReaction(
    () => sensor.sensor.value,
    (value) => {
      runOnJS(handle)(value.x, value.y, value.z);
    },
    [handle],
  );
  return null;
}

/** Listens for a shake while mounted. Uses Reanimated's built-in sensor, so no extra native module. Off on web. */
export function ShakeSensor({ onShake }: { onShake: () => void }) {
  if (Platform.OS === 'web') return null;
  return <ShakeSensorNative onShake={onShake} />;
}

/** Popup with a random teaser print idea. Generic jokes; the real print stays sealed. */
export function ShakeHint({
  idea,
  visible,
  goLabel,
  onAnother,
  onGo,
  onClose,
}: {
  idea: number;
  visible: boolean;
  goLabel: string;
  onAnother: () => void;
  onGo: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.dim} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('home.shake.close')}>
        <Pressable style={styles.pop} onPress={() => undefined} accessibilityViewIsModal>
          <View style={styles.popTop}>
            <Text style={type.kicker}>{t('home.shake.kicker')}</Text>
            <Svg width={30} height={30} viewBox="0 0 30 30">
              <Rect x={9} y={3} width={12} height={22} rx={3} fill="#fff" stroke={palette.ink} strokeWidth={2.5} />
              <Path d="M3 10 Q1 14 3 18 M27 10 Q29 14 27 18" stroke={palette.ink} strokeWidth={2.5} fill="none" strokeLinecap="round" />
            </Svg>
          </View>
          <Text style={styles.popTitle} accessibilityRole="header">{t('home.shake.title')}</Text>
          <View style={styles.idea} accessibilityLiveRegion="polite">
            <Text style={styles.ideaEmoji}>{TEASER_EMOJI[idea]}</Text>
            <Text style={styles.ideaText}>{t(teaserKey(idea))}</Text>
          </View>
          <Text style={styles.fine}>{t('home.shake.fine')}</Text>
          <View style={styles.popButtons}>
            <Pressable accessibilityRole="button" onPress={onAnother} style={({ pressed }) => [styles.pb, pressed && styles.pbPressed]}>
              <Text style={styles.pbText}>{t('home.shake.again')} 🎲</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onGo} style={({ pressed }) => [styles.pb, styles.pbPrimary, pressed && styles.pbPressed]}>
              <Text style={styles.pbPrimaryText} numberOfLines={1}>{goLabel} →</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  origin: { transformOrigin: '50% 90%' },
  overflow: { overflow: 'visible' },
  tag: { fontFamily: fonts.display, fontSize: 28, lineHeight: 30, color: colors.text, marginTop: 14 },
  tagAccent: { color: palette.cobalt },
  dim: { flex: 1, backgroundColor: 'rgba(20,20,20,0.5)', justifyContent: 'center', paddingHorizontal: 26 },
  pop: {
    backgroundColor: palette.white,
    borderWidth: 4,
    borderColor: palette.ink,
    borderRadius: 24,
    padding: 18,
    transform: [{ rotate: '-2deg' }],
    ...hardShadow(7),
  },
  popTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  popTitle: { fontFamily: fonts.display, fontSize: 27, lineHeight: 29, color: colors.text, marginTop: 10 },
  idea: {
    marginTop: 12,
    backgroundColor: palette.cream,
    borderWidth: 3,
    borderColor: palette.ink,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 84,
  },
  ideaEmoji: { fontSize: 36 },
  ideaText: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 18, lineHeight: 23, color: colors.text },
  fine: { fontFamily: fonts.bodySemi, fontSize: 12.5, lineHeight: 17, color: colors.muted, marginTop: 10 },
  popButtons: { flexDirection: 'row', gap: 10, marginTop: 14 },
  pb: {
    flex: 1,
    minHeight: 46,
    borderWidth: 3,
    borderColor: palette.ink,
    borderRadius: 999,
    backgroundColor: palette.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    ...hardShadow(3),
  },
  pbPrimary: { backgroundColor: palette.cobalt, flex: 1.45 },
  pbPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: `1px 1px 0px ${palette.ink}` },
  pbText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text },
  pbPrimaryText: { fontFamily: fonts.display, fontSize: 16, color: palette.white },
});
