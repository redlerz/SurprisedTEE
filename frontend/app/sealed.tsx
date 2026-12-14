import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Text as SvgText } from 'react-native-svg';
import Animated, {
  Easing,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PrimaryButton } from '../src/components/ui';
import { Screen } from '../src/components/Screen';
import { COLLAR, SurprisedFace, TeeArt, shade } from '../src/components/TeeArt';
import { track } from '../src/lib/analytics';
import { useI18n } from '../src/i18n';
import { colors, fonts, palette, type } from '../src/theme';

/*
 * Unboxing reveal after a surprise order is paid. One timeline value t (seconds) drives every layer:
 * 0-1.9 fold + drop into the box, 1.9-3.1 flaps, ribbon, SEALED sticker, 3.5-4.3 "?!" drop + confetti,
 * 4.3-5.2 the box moves up and the end card comes in. Tap skips to the end; reduce motion starts there.
 */
const END = 5.2;
const TIMP = 3.8;
const W = 360;
const H = 520;
/** Stage origin (top-centre of the box front) inside the W x H stage. */
const OX = W / 2 - 17;
const OY = 330;
const VB = `${-OX} ${-OY} ${W} ${H}`;

const INK = palette.ink;
const PINK = palette.pink;
const C_FRONT = palette.cobalt;
const C_TOP = '#6F7BFF';
const C_SIDE = '#2430C8';
const C_IN = '#161C8C';
const S = { stroke: INK, strokeWidth: 5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

function clamp(x: number, a = 0, b = 1) {
  'worklet';
  return Math.min(b, Math.max(a, x));
}
function seg(t: number, a: number, b: number) {
  'worklet';
  return clamp((t - a) / (b - a));
}
function lerp(a: number, b: number, x: number) {
  'worklet';
  return a + (b - a) * x;
}
function eo(x: number) {
  'worklet';
  return 1 - Math.pow(1 - x, 3);
}
function ei(x: number) {
  'worklet';
  return x * x;
}
function eio(x: number) {
  'worklet';
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}
const rad = (d: number) => {
  'worklet';
  return (d * Math.PI) / 180;
};
/** Offset of a stage point from the layer centre, which is where RN transforms pivot. */
function piv(cx: number, cy: number) {
  'worklet';
  return { dx: cx - (W / 2 - OX), dy: cy - (H / 2 - OY) };
}
/** Affine "flap": hinge at (hx, hy), the far edge moves by vector (vx, vy). Drawn 50 deep. */
function flapTransform(hx: number, hy: number, vx: number, vy: number) {
  'worklet';
  const { dx, dy } = piv(hx, hy);
  const sy = Math.abs(vy) < 1 ? (vy < 0 ? -1 : 1) : vy;
  return [
    { translateX: dx },
    { translateY: dy },
    { skewX: `${Math.atan(vx / sy)}rad` },
    { scaleY: sy / 50 },
    { translateX: -dx },
    { translateY: -dy },
  ];
}

function burst(cx: number, cy: number, inner: number, outer: number, points: number) {
  const out: string[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / points + 0.05;
    out.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return out.join(' ');
}

function Layer({ style, children }: { style?: object; children: React.ReactNode }) {
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg width={W} height={H} viewBox={VB}>
        {children}
      </Svg>
    </Animated.View>
  );
}

const MIDT = 'M92 22 C104 50 136 50 148 22 L184 34 L184 214 Q184 222 176 222 L64 222 Q56 222 56 214 L56 34 Z';
const BLK = 'M52 80 Q52 70 62 70 L178 70 Q188 70 188 80 L188 170 Q188 180 178 180 L62 180 Q52 180 52 170 Z';

type Particle = { vx: number; vy: number; w: number; r0: number; life: number; d: number; kind: number; color: string; size: number };

function makeParticles(): Particle[] {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const pal = [PINK, palette.mint, palette.cobalt, palette.lilac, '#fff', PINK, palette.mint, palette.cobalt, INK];
  const out: Particle[] = [];
  for (let i = 0; i < 64; i += 1) {
    const a = rad(-100 + (rnd() - 0.5) * 150);
    const sp = 380 + rnd() * 640;
    out.push({
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      w: (rnd() - 0.5) * 14,
      r0: rnd() * 360,
      life: 1.3 + rnd() * 0.7,
      d: rnd() * 0.06,
      kind: i % 3,
      color: pal[Math.floor(rnd() * pal.length)],
      size: 7 + rnd() * 6,
    });
  }
  return out;
}

function Confetto({ p, t }: { p: Particle; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const u = t.value - TIMP - p.d;
    if (u < 0 || u > p.life || t.value >= END) return { opacity: 0 };
    const k = 2.2;
    const f = (1 - Math.exp(-k * u)) / k;
    return {
      opacity: 1 - seg(u, p.life - 0.45, p.life),
      transform: [{ translateX: p.vx * f }, { translateY: p.vy * f + 360 * u * u }, { rotate: `${p.r0 + p.w * u * 60}deg` }],
    };
  });
  const shape =
    p.kind === 0
      ? { width: p.size, height: p.size * 0.6, borderRadius: 2 }
      : p.kind === 1
        ? { width: p.size * 0.8, height: p.size * 0.8, borderRadius: p.size }
        : { width: p.size * 1.3, height: 5, borderRadius: 3 };
  return <Animated.View style={[styles.confetto, shape, { backgroundColor: p.color }, style]} />;
}

function Haptic(kind: 'light' | 'medium' | 'heavy' | 'success') {
  const run =
    kind === 'success'
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : Haptics.impactAsync(kind === 'light' ? Haptics.ImpactFeedbackStyle.Light : kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Heavy);
  void run.catch(() => undefined);
}

export default function SealedScreen() {
  const router = useRouter();
  const { id, name, t: startAt } = useLocalSearchParams<{ id?: string; name?: string; t?: string }>();
  const { t } = useI18n();
  const reduced = useReducedMotion();
  // ?t= freezes the timeline at one moment (web screenshots and QA only).
  const frozen = startAt !== undefined && startAt !== '' ? Math.min(END, Math.max(0, Number(startAt) || 0)) : null;
  const time = useSharedValue(reduced ? END : (frozen ?? 0));
  const [done, setDone] = useState(reduced || frozen !== null);
  const [height, setHeight] = useState(820);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const particles = useMemo(makeParticles, []);

  useEffect(() => {
    track('sealed_viewed', { reduced_motion: reduced });
    if (reduced || frozen !== null) return;
    time.value = withTiming(END, { duration: END * 1000, easing: Easing.linear, reduceMotion: ReduceMotion.Never });
    const at = (s: number, fn: () => void) => timers.current.push(setTimeout(fn, s * 1000));
    at(0.7, () => Haptic('light'));
    at(1.1, () => Haptic('light'));
    at(1.75, () => Haptic('light'));
    at(3.1, () => Haptic('medium'));
    at(TIMP, () => Haptic('heavy'));
    at(TIMP + 0.12, () => Haptic('success'));
    at(END, () => setDone(true));
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const skip = () => {
    if (done) return;
    timers.current.forEach(clearTimeout);
    cancelAnimation(time);
    time.value = END;
    setDone(true);
    track('sealed_skipped');
  };

  const fit = Math.max(0.72, Math.min(1, height / 840));

  const stageStyle = useAnimatedStyle(() => {
    const e = eio(seg(time.value, 4.3, 4.95));
    return { transform: [{ translateY: -100 * e * fit }, { scale: lerp(1, 0.95, e) * fit }] };
  });
  const backFlap = useAnimatedStyle(() => {
    const th = rad(100 * (1 - eio(seg(time.value, 1.9, 2.3))));
    return { transform: flapTransform(-86, -42, -17 * Math.cos(th), 21 * Math.cos(th) - 46 * Math.sin(th)) };
  });
  const frontFlap = useAnimatedStyle(() => {
    const th = rad(100 * (1 - eio(seg(time.value, 2.1, 2.42))));
    return { transform: flapTransform(-120, 0, 17 * Math.cos(th), -21 * Math.cos(th) + 46 * Math.sin(th)) };
  });
  const tee = useAnimatedStyle(() => {
    const v = time.value;
    const enter = eo(seg(v, 0, 0.5));
    const drop = ei(seg(v, 1.35, 1.75));
    const settle = Math.sin(seg(v, 1.75, 2.0) * Math.PI) * -5;
    const sink = eio(seg(v, 1.95, 2.4));
    let ty = lerp(-330, -170, enter);
    ty = lerp(ty, 6, drop) + settle;
    ty = lerp(ty, 50, sink);
    const wob = Math.sin(v * 7) * 3 * (1 - seg(v, 1.3, 1.4)) * enter;
    const rot = lerp(14, -3, enter) * (1 - drop) + wob;
    const { dy } = piv(17, 0);
    return { opacity: seg(v, 0, 0.12), transform: [{ translateY: dy + ty }, { rotate: `${rot}deg` }, { translateY: -dy }] };
  });
  const teeFull = useAnimatedStyle(() => {
    const a = eio(seg(time.value, 0.5, 0.9));
    return { opacity: 1 - a, transform: [{ scaleX: 1 - 0.18 * a }] };
  });
  const teeMid = useAnimatedStyle(() => {
    const a = eio(seg(time.value, 0.5, 0.9));
    const b = eio(seg(time.value, 0.9, 1.3));
    const { dy } = piv(17, 0);
    return { opacity: a * (1 - b), transform: [{ translateY: dy }, { scaleY: 1 - 0.12 * b }, { translateY: -dy }] };
  });
  const teeBlock = useAnimatedStyle(() => {
    const b = eio(seg(time.value, 0.9, 1.3));
    const { dy } = piv(17, 0);
    return { opacity: b, transform: [{ translateY: dy }, { scaleY: lerp(0.86, 1, b) }, { translateY: -dy }] };
  });
  const motion = useAnimatedStyle(() => ({ opacity: seg(time.value, 1.4, 1.5) * (1 - seg(time.value, 1.7, 1.78)) }));
  const ribbon = useAnimatedStyle(() => ({ height: eo(seg(time.value, 2.42, 2.85)) * 196 }));
  const sticker = useAnimatedStyle(() => {
    const v = time.value;
    const sl = seg(v, 2.9, 3.1);
    const over = sl >= 1 ? 1 + 0.08 * Math.sin(seg(v, 3.1, 3.3) * Math.PI) * (1 - seg(v, 3.1, 3.3)) : 1;
    const { dx, dy } = piv(60, 84);
    return {
      opacity: seg(v, 2.9, 2.97),
      transform: [{ translateX: dx }, { translateY: dy }, { rotate: '-12deg' }, { scale: lerp(2.6, 1, eo(sl)) * over }, { translateX: -dx }, { translateY: -dy }],
    };
  });
  const impact = useAnimatedStyle(() => {
    const im = seg(time.value, 3.1, 3.45);
    const { dx, dy } = piv(60, 84);
    return {
      opacity: im > 0 && im < 1 ? 1 - im : 0,
      transform: [{ translateX: dx }, { translateY: dy }, { scale: lerp(0.7, 1.15, eo(im)) }, { translateX: -dx }, { translateY: -dy }],
    };
  });
  const badge = useAnimatedStyle(() => {
    const v = time.value;
    const by = lerp(-420, -30, ei(seg(v, 3.5, TIMP)));
    let sx = 1;
    let sy = 1;
    let bo = 0;
    if (v > TIMP) {
      const k = seg(v, TIMP, TIMP + 0.16);
      sx = 1 + 0.22 * Math.sin(k * Math.PI);
      sy = 1 - 0.22 * Math.sin(k * Math.PI);
      bo = -16 * Math.sin(seg(v, TIMP + 0.12, TIMP + 0.5) * Math.PI);
    }
    const { dy } = piv(17, 0);
    return { opacity: seg(v, 3.5, 3.56), transform: [{ translateY: dy + by + bo }, { scaleX: sx }, { scaleY: sy }, { translateY: -dy }] };
  });
  // Helpers take the time as an argument: an updater must read time.value itself so Reanimated tracks it.
  const ring = (v: number, k: number) => {
    'worklet';
    const rr = seg(v, TIMP, TIMP + 0.45);
    const r = 30 + rr * 130 * k;
    return { opacity: rr > 0 && rr < 1 ? (1 - rr) * 0.9 : 0, transform: [{ scaleX: r / 50 }, { scaleY: (r / 50) * 0.35 }] };
  };
  const ring1 = useAnimatedStyle(() => ring(time.value, 1));
  const ring2 = useAnimatedStyle(() => ring(time.value, 0.8));
  const cap = (now: number, a: number, b: number, c: number, d: number) => {
    'worklet';
    const v = seg(now, a, b) * (1 - seg(now, c, d));
    return { opacity: v, transform: [{ translateY: (1 - v) * 10 }] };
  };
  const c1 = useAnimatedStyle(() => cap(time.value, -1, 0, 1.55, 1.75));
  const c2 = useAnimatedStyle(() => cap(time.value, 1.75, 1.95, 3.3, 3.45));
  const c3 = useAnimatedStyle(() => cap(time.value, 3.45, 3.6, 4.2, 4.4));
  const c4 = useAnimatedStyle(() => cap(time.value, 4.5, 4.9, 99, 100));
  const end = useAnimatedStyle(() => {
    const en = eo(seg(time.value, 4.55, 5.1));
    return { opacity: en, transform: [{ translateY: (1 - en) * 40 }] };
  });
  const steps = useAnimatedStyle(() => ({ opacity: 1 - seg(time.value, 4.2, 4.4) }));
  const stepOn = (now: number, at: number) => {
    'worklet';
    return { backgroundColor: now > at ? PINK : palette.white };
  };
  const s1 = useAnimatedStyle(() => stepOn(time.value, 1.0));
  const s2 = useAnimatedStyle(() => stepOn(time.value, 2.3));
  const s3 = useAnimatedStyle(() => stepOn(time.value, 3.6));

  const recipient = typeof name === 'string' && name.trim() ? name.trim() : null;
  const teaser = async () => {
    Haptic('light');
    track('teaser_shared', { named: Boolean(recipient) });
    try {
      await Share.share({ message: recipient ? t('sealed.teaserTextNamed', { name: recipient }) : t('sealed.teaserText') });
    } catch {
      // A dismissed or missing share sheet is fine.
    }
  };
  const seeOrder = () => {
    Haptic('light');
    if (id) router.replace(`/order/${id}`);
    else router.replace('/(tabs)/orders');
  };

  const stickerSvg = (
    <G transform="translate(60 84)">
      <Circle cx={4} cy={5} r={42} fill={INK} />
      <Circle r={42} fill={palette.sun} stroke={INK} strokeWidth={5} />
      <Circle r={34} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="3 4" />
      <SvgText y={6} textAnchor="middle" fontFamily={fonts.display} fontSize={22} fill={INK}>{t('sealed.sticker')}</SvgText>
      <SvgText y={21} textAnchor="middle" fontFamily={fonts.bodyBold} fontSize={7} letterSpacing={0.4} fill={INK}>{t('sealed.stickerSub')}</SvgText>
      <SvgText y={-14} textAnchor="middle" fontFamily={fonts.display} fontSize={12} fill={PINK} stroke={INK} strokeWidth={1.2}>★ ★ ★</SvgText>
    </G>
  );

  return (
    <Screen>
      <View style={styles.fill} onLayout={(e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height)}>
        <View style={styles.caps} pointerEvents="none">
          <Animated.View style={[styles.cap, c1]}>
            <Text style={styles.kicker}>{t('sealed.kicker', { n: 1 })}</Text>
            <Text style={styles.capTitle}>{t('sealed.fold.title')}</Text>
            <Text style={styles.capSub}>{t('sealed.fold.sub')}</Text>
          </Animated.View>
          <Animated.View style={[styles.cap, c2]}>
            <Text style={styles.kicker}>{t('sealed.kicker', { n: 2 })}</Text>
            <Text style={styles.capTitle}>{t('sealed.wrap.title')}</Text>
            <Text style={styles.capSub}>{t('sealed.wrap.sub')}</Text>
          </Animated.View>
          <Animated.View style={[styles.cap, c3]}>
            <Text style={styles.kicker}>{t('sealed.kicker', { n: 3 })}</Text>
            <Text style={styles.capTitle}>{t('sealed.mystery.title')}</Text>
            <Text style={styles.capSub}>{t('sealed.mystery.sub')}</Text>
          </Animated.View>
          <Animated.View style={[styles.cap, c4]}>
            <Text style={[styles.kicker, styles.kickerPlaced]}>{t('sealed.placed')}</Text>
          </Animated.View>
        </View>

        <Animated.View style={[styles.stage, stageStyle]} pointerEvents="none">
          <Layer>
            <Polygon points="-111,9 -77,-33 163,-33 163,107 129,149 -111,149" fill={INK} />
            <Polygon points="120,0 154,-42 154,98 120,140" fill={C_SIDE} {...S} />
            <Polygon points="-120,0 -86,-42 154,-42 120,0" fill={C_IN} {...S} />
          </Layer>
          <Layer style={backFlap}>
            <Polygon points="-86,-42 154,-42 154,8 -86,8" fill={C_TOP} {...S} />
          </Layer>
          <Animated.View style={[StyleSheet.absoluteFill, tee]} pointerEvents="none">
            <Animated.View style={[styles.teeFull, teeFull]}>
              <TeeArt size={217} fill={PINK} face />
            </Animated.View>
            <Layer style={teeMid}>
              <G transform="translate(17 0) scale(0.84) translate(-120 -120)">
                <Path d={MIDT} fill={INK} stroke={INK} strokeWidth={6} strokeLinejoin="round" translateX={7} translateY={8} />
                <Path d={MIDT} fill={PINK} />
                <Path d={COLLAR} fill={shade(PINK, 0.35)} />
                <Path d={MIDT} fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
                <SurprisedFace cx={120} cy={128} />
                <Path d="M56 34 L56 112 L112 74 Z" fill={shade(PINK, 0.14)} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
                <Path d="M184 34 L184 112 L128 74 Z" fill={shade(PINK, 0.14)} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
              </G>
            </Layer>
            <Layer style={teeBlock}>
              <G transform="translate(17 0) scale(0.92) translate(-120 -125)">
                <Path d={BLK} fill={INK} stroke={INK} strokeWidth={6} strokeLinejoin="round" translateX={7} translateY={8} />
                <Path d={BLK} fill={PINK} />
                <Path d="M92 70 Q120 92 148 70 Z" fill={shade(PINK, 0.35)} />
                <Path d="M52 118 L188 118" stroke="#000" strokeOpacity={0.12} strokeWidth={5} />
                <Path d={BLK} fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
                <Path d="M92 70 Q120 92 148 70" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
                <SurprisedFace cx={120} cy={126} scale={0.62} />
              </G>
            </Layer>
            <Layer style={motion}>
              <Path d="M-23 -150 v-44 M17 -165 v-60 M57 -150 v-44" stroke={INK} strokeWidth={5} strokeLinecap="round" />
            </Layer>
          </Animated.View>
          <Layer>
            <Polygon points="-120,0 120,0 120,140 -120,140" fill={C_FRONT} {...S} />
            <SvgText x={-110} y={128} fontFamily={fonts.bodyBold} fontSize={8.5} letterSpacing={0.6} fill={palette.cream} opacity={0.85}>{t('sealed.box')}</SvgText>
          </Layer>
          <Layer style={frontFlap}>
            <Polygon points="-120,0 120,0 120,50 -120,50" fill={C_TOP} {...S} />
          </Layer>
          <Animated.View style={[styles.ribbon, ribbon]} pointerEvents="none">
            <Svg width={140} height={196} viewBox="-60 -50 140 196">
              <Polygon points="18,-42 50,-42 16,0 16,140 -16,140 -16,0" fill={PINK} {...S} />
              <Polygon points="26,-38 34,-38 3,0 3,136 -4,136 -4,0" fill="#fff" opacity={0.35} />
            </Svg>
          </Animated.View>
          <Layer style={sticker}>{stickerSvg}</Layer>
          <Layer style={impact}>
            <G transform="translate(60 84)">
              {Array.from({ length: 10 }, (_, i) => {
                const a = rad(i * 36 + 10);
                const r2 = 60 + (i % 2) * 9;
                return <Path key={i} d={`M${Math.cos(a) * 50} ${Math.sin(a) * 50} L${Math.cos(a) * r2} ${Math.sin(a) * r2}`} stroke={INK} strokeWidth={5} strokeLinecap="round" />;
              })}
            </G>
          </Layer>
          <Layer style={badge}>
            <G transform="translate(17 0)">
              <Polygon points={burst(5, 6, 40, 60, 14)} fill={INK} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <Polygon points={burst(0, 0, 40, 60, 14)} fill="#fff" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <Polygon points={burst(0, 0, 31, 43, 14)} fill={palette.mint} />
              <G rotation={-6}>
                <SvgText y={17} textAnchor="middle" fontFamily={fonts.display} fontSize={50} fill={INK} stroke={INK} strokeWidth={9} strokeLinejoin="round">?!</SvgText>
                <SvgText y={17} textAnchor="middle" fontFamily={fonts.display} fontSize={50} fill={palette.sun}>?!</SvgText>
              </G>
            </G>
          </Layer>
          <Animated.View style={[styles.ring, { borderColor: INK, borderWidth: 4 }, ring1]} />
          <Animated.View style={[styles.ring, { borderColor: '#fff', borderWidth: 5 }, ring2]} />
          <View style={styles.confettiOrigin}>
            {particles.map((p, index) => (
              <Confetto key={index} p={p} t={time} />
            ))}
          </View>
        </Animated.View>

        <Animated.View style={[styles.steps, steps]} pointerEvents="none">
          <Animated.View style={[styles.step, s1]} />
          <Animated.View style={[styles.step, s2]} />
          <Animated.View style={[styles.step, s3]} />
        </Animated.View>

        <Animated.View style={[styles.end, end]} pointerEvents={done ? 'auto' : 'none'}>
          <Text style={styles.endTitle}>
            {t('sealed.endA')} <Text style={styles.endTitleB}>{t('sealed.endB')}</Text>
          </Text>
          <Text style={styles.endSub}>{recipient ? t('sealed.endGift', { name: recipient }) : t('sealed.endSelf')}</Text>
          <View style={styles.endButtons}>
            <PrimaryButton label={t('sealed.teaser')} onPress={() => void teaser()} />
            <PrimaryButton label={t('sealed.seeOrder')} secondary onPress={seeOrder} />
          </View>
        </Animated.View>

        {done ? null : (
          <Pressable style={StyleSheet.absoluteFill} onPress={skip} accessibilityRole="button" accessibilityLabel={t('sealed.skipA11y')} />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  caps: { position: 'absolute', left: 20, right: 20, top: 14, height: 130, zIndex: 6 },
  cap: { position: 'absolute', left: 0, right: 0, top: 0 },
  kicker: { ...type.kicker, marginBottom: 10 },
  kickerPlaced: { backgroundColor: palette.cobalt, color: palette.white },
  capTitle: { fontFamily: fonts.display, fontSize: 35, lineHeight: 38, color: colors.text },
  capSub: { fontFamily: fonts.bodySemi, fontSize: 15, lineHeight: 20, marginTop: 6, color: colors.muted },
  stage: { position: 'absolute', top: 64, alignSelf: 'center', width: W, height: H },
  teeFull: { position: 'absolute', left: OX + 17 - 108.5, top: OY - 108.5, width: 217, height: 217 },
  ribbon: { position: 'absolute', left: OX - 60, top: OY - 50, width: 140, overflow: 'hidden' },
  ring: { position: 'absolute', left: OX + 17 - 50, top: OY - 30 - 50, width: 100, height: 100, borderRadius: 50 },
  confettiOrigin: { position: 'absolute', left: OX + 17, top: OY - 30, width: 0, height: 0, overflow: 'visible' },
  confetto: { position: 'absolute', borderWidth: 2, borderColor: INK },
  steps: { position: 'absolute', left: 20, right: 25, bottom: 40, flexDirection: 'row', gap: 6 },
  step: { flex: 1, height: 14, borderRadius: 8, borderWidth: 3, borderColor: INK },
  end: { position: 'absolute', left: 20, right: 20, bottom: 22, zIndex: 8 },
  endTitle: { fontFamily: fonts.display, fontSize: 38, lineHeight: 41, color: colors.text, textShadowColor: PINK, textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0.1 },
  endTitleB: { color: palette.cobalt, textShadowColor: INK, textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0.1 },
  endSub: { fontFamily: fonts.bodySemi, fontSize: 14.5, lineHeight: 20, marginTop: 10, color: colors.muted },
  endButtons: { gap: 12, marginTop: 18 },
});
