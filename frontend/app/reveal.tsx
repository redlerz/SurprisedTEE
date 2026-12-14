import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { useRouter } from 'expo-router';
import { ErrorText, PrimaryButton, Title } from '../src/components/ui';
import { saveProfile } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { track } from '../src/lib/analytics';
import { ARCHETYPE_EMOJI, archetypeFor, traitChips, type TraitChip } from '../src/lib/archetype';
import { tDyn, useI18n, type Key } from '../src/i18n';
import { useStore } from '../src/store/useStore';
import { Screen } from '../src/components/Screen';
import { TeeArt } from '../src/components/TeeArt';
import { Wordmark } from '../src/components/Wordmark';
import { colors, fonts, hardShadow, palette, type } from '../src/theme';

/** Same swatches as the quiz chips. */
export const QUIZ_HEX: Record<string, string> = {
  black: '#1E1E1E',
  white: '#F7F4EF',
  navy: '#1B2A4A',
  sand: '#D9C7A3',
  forest: '#1E3A32',
  red: '#E5372F',
  pink: '#FF4F9A',
  yellow: '#FFD93B',
};

const CHIP_EMOJI: Record<string, string> = {
  minimal: '🤍', retro: '📼', funny: '😜', typography: '🔤',
  subtle: '🤫', loud: '📢',
  just_because: '💛', birthday: '🎂', thank_you: '🙏', holiday: '⭐',
};

function burst(cx: number, cy: number, inner: number, outer: number, points: number) {
  const out: string[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / points + 0.05;
    out.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return out.join(' ');
}

function TraitChipView({ chip, t }: { chip: TraitChip; t: (key: Key) => string }) {
  if (chip.kind === 'colours') {
    return (
      <View style={styles.chip}>
        <View style={styles.swatches}>
          {chip.ids.map((id, index) => (
            <View key={id} style={[styles.swatch, { backgroundColor: QUIZ_HEX[id] ?? palette.pink, marginLeft: index ? -7 : 0 }]} />
          ))}
        </View>
        <Text style={styles.chipText} numberOfLines={1}>{chip.ids.map((id) => tDyn('quiz.colour', id)).join(' + ')}</Text>
      </View>
    );
  }
  const label =
    chip.kind === 'vibe' ? t(`result.chip.vibe.${chip.id}` as Key) : chip.kind === 'boldness' ? tDyn('quiz.boldness', chip.id) : tDyn('quiz.occasion', chip.id);
  const on = chip.kind !== 'vibe';
  return (
    <View style={[styles.chip, on && styles.chipOn]}>
      <Text style={styles.chipEmoji}>{CHIP_EMOJI[chip.id] ?? '✨'}</Text>
      <Text style={styles.chipText} numberOfLines={1}>{label}</Text>
    </View>
  );
}

export default function RevealScreen() {
  const router = useRouter();
  const profile = useStore((state) => state.profile);
  const resetQuiz = useStore((state) => state.resetQuiz);
  const auth = useAuth();
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const cardRef = useRef<View>(null);

  const archetype = profile ? archetypeFor(profile) : null;
  useEffect(() => {
    if (archetype) track('reveal_viewed', { is_guest: !auth.user, archetype });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [archetype]);

  if (!profile || !archetype) {
    return (
      <Screen>
        <View style={styles.empty}>
          <Title>{t('reveal.none')}</Title>
          <PrimaryButton label={t('common.takeQuiz')} onPress={() => router.replace('/quiz')} />
        </View>
      </Screen>
    );
  }

  const name = t(`archetype.${archetype}.name` as Key);
  const line = t(`archetype.${archetype}.line` as Key);
  const emoji = ARCHETYPE_EMOJI[archetype];
  const words = name.split(' ');
  const longest = Math.max(...words.map((word) => word.length));
  // Lilita is about 0.5em per character; keep the longest word on one line inside the card.
  const titleSize = Math.min(56, Math.floor(272 / (longest * 0.52)));
  const tint = QUIZ_HEX[profile.colours?.[0] ?? ''] ?? palette.pink;
  const chips = traitChips(profile);

  // Ordering never needs an account. A signed-in shopper also saves the profile.
  const seal = async () => {
    track('reveal_continue', { action: auth.user ? 'order_signed_in' : 'order_guest', archetype });
    if (!auth.user) {
      router.replace('/surprise');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveProfile(profile);
      router.replace('/surprise');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('reveal.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const google = async () => {
    track('reveal_continue', { action: 'google' });
    setSaving(true);
    setError(null);
    try {
      await auth.signInWithGoogle();
      await saveProfile(profile);
      router.replace('/surprise');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.googleFailed'));
    } finally {
      setSaving(false);
    }
  };

  const shareText = t('result.shareText', { name, emoji });
  const share = async () => {
    setSharing(true);
    track('result_card_shared', { archetype });
    try {
      if (Platform.OS !== 'web' && (await Sharing.isAvailableAsync())) {
        const uri = await captureRef(cardRef, { format: 'png', quality: 1, result: 'tmpfile' });
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: t('result.shareTitle'), UTI: 'public.png' });
      } else {
        await Share.share({ message: shareText, title: t('result.shareTitle') });
      }
    } catch {
      // Capture or share sheet failed: fall back to text, and ignore a dismissed sheet.
      try {
        await Share.share({ message: shareText, title: t('result.shareTitle') });
      } catch {
        // Ignore.
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <Screen>
      <View style={styles.top}>
        <Text style={styles.count}>{t('result.count')}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            track('reveal_continue', { action: 'retake' });
            void resetQuiz();
            router.replace('/quiz');
          }}
        >
          <Text style={styles.pill}>{t('result.retake')}</Text>
        </Pressable>
      </View>
      <View style={styles.progress}>
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <View key={index} style={styles.seg} />
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.cardWrap}>
          <View
            ref={cardRef}
            collapsable={false}
            style={styles.card}
            accessible
            accessibilityLabel={t('result.cardA11y', { name, line })}
          >
            <Text style={styles.kicker}>{t('result.kicker')}</Text>
            <Text style={[styles.title, { fontSize: titleSize, lineHeight: titleSize * 0.95 }]}>
              <Text style={styles.titleFirst}>{words[0]}</Text>
              {words.length > 1 ? `\n${words.slice(1).join(' ')}` : ''}
            </Text>
            <Text style={styles.line}>{line}</Text>
            <View style={styles.stage} pointerEvents="none">
              <Svg width={300} height={246} viewBox="0 0 320 262" style={StyleSheet.absoluteFill}>
                <Polygon points={burst(160, 131, 102, 134, 14)} fill="#fff" stroke={palette.ink} strokeWidth={4} strokeLinejoin="round" />
                <Polygon points={burst(160, 131, 80, 102, 14)} fill={palette.mint} />
              </Svg>
              <View style={{ transform: [{ rotate: '-4deg' }] }}>
                <TeeArt size={196} fill={tint} mystery />
              </View>
              <Text style={[styles.spark, { left: 4, top: 14, fontSize: 30, color: palette.cobalt, transform: [{ rotate: '-12deg' }] }]}>✦</Text>
              <Text style={[styles.spark, { right: 0, bottom: 30, fontSize: 24, color: palette.pink, transform: [{ rotate: '14deg' }] }]}>✦</Text>
              <Text style={[styles.spark, { left: 36, bottom: 8, fontSize: 18, color: palette.ink, transform: [{ rotate: '8deg' }] }]}>✦</Text>
            </View>
            <View style={styles.chips}>
              {chips.map((chip) => (
                <TraitChipView key={chip.kind} chip={chip} t={t} />
              ))}
            </View>
            <View style={styles.foot}>
              <Wordmark height={22} />
              <Text style={styles.footText}>{t('result.footer')}</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeEmoji}>{emoji}</Text>
            </View>
          </View>
        </View>
        <ErrorText>{error}</ErrorText>
        <View style={styles.buttons}>
          <Pressable
            accessibilityRole="button"
            onPress={() => void share()}
            disabled={sharing}
            style={({ pressed }) => [styles.btn, styles.shareBtn, pressed && styles.pressed]}
          >
            {sharing ? <ActivityIndicator color={colors.text} /> : <Text style={styles.shareText} numberOfLines={1}>{t('result.share')}</Text>}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => void seal()}
            disabled={saving}
            style={({ pressed }) => [styles.btn, styles.sealBtn, pressed && styles.pressed]}
          >
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.sealText} numberOfLines={1} adjustsFontSizeToFit>{t('result.seal')}</Text>}
          </Pressable>
        </View>
        <View style={styles.links}>
          {auth.user ? null : (
            <Pressable accessibilityRole="button" onPress={() => void google()} disabled={saving}>
              <Text style={styles.link}>{t('reveal.google')}</Text>
            </Pressable>
          )}
          <Pressable accessibilityRole="button" onPress={() => { track('reveal_continue', { action: 'browse' }); router.replace('/(tabs)'); }}>
            <Text style={styles.link}>{t('reveal.browse')}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { padding: 20, gap: 16 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10 },
  count: { color: colors.text, fontFamily: fonts.bodyBold, fontSize: 14 },
  pill: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text, backgroundColor: palette.white, borderWidth: 3, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5, overflow: 'hidden', ...hardShadow(3) },
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingTop: 14 },
  seg: { flex: 1, height: 14, borderRadius: 8, backgroundColor: palette.pink, borderWidth: 3, borderColor: palette.ink },
  body: { padding: 20, paddingTop: 18, gap: 14, paddingBottom: 28 },
  cardWrap: { paddingRight: 8, paddingBottom: 8, paddingTop: 6 },
  card: {
    backgroundColor: palette.white,
    borderWidth: 4,
    borderColor: palette.ink,
    borderRadius: 28,
    padding: 16,
    paddingBottom: 14,
    transform: [{ rotate: '-1.2deg' }],
    ...hardShadow(8),
  },
  kicker: { ...type.kicker, fontSize: 12, paddingHorizontal: 11, paddingVertical: 5 },
  title: { fontFamily: fonts.display, color: colors.text, marginTop: 12, textShadowColor: palette.pink, textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0.1, paddingRight: 40 },
  titleFirst: { color: palette.cobalt, textShadowColor: palette.ink, textShadowOffset: { width: 3, height: 3 }, textShadowRadius: 0.1 },
  line: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 22, color: '#2b2618', marginTop: 10, maxWidth: '86%' },
  stage: { alignSelf: 'center', width: 300, height: 246, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  spark: { position: 'absolute', fontFamily: fonts.display, textShadowColor: palette.ink, textShadowOffset: { width: 1.5, height: 1.5 }, textShadowRadius: 0.1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: palette.white, borderWidth: 3, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 5, ...hardShadow(3) },
  chipOn: { backgroundColor: palette.pink, transform: [{ rotate: '-2deg' }] },
  chipText: { fontFamily: fonts.bodyBold, fontSize: 12.5, color: colors.text },
  chipEmoji: { fontSize: 13 },
  swatches: { flexDirection: 'row' },
  swatch: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: palette.ink },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  footText: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 0.6, color: colors.muted, textTransform: 'uppercase' },
  badge: {
    position: 'absolute', right: -16, top: 22, width: 84, height: 84, borderRadius: 42, backgroundColor: palette.sun,
    borderWidth: 4, borderColor: palette.ink, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '12deg' }], ...hardShadow(5),
  },
  badgeEmoji: { fontSize: 44, lineHeight: 52 },
  buttons: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingRight: 5 },
  btn: { minHeight: 58, borderRadius: 999, borderColor: palette.ink, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  shareBtn: { backgroundColor: palette.white, borderWidth: 3, ...hardShadow(4) },
  sealBtn: { flex: 1, backgroundColor: palette.cobalt, borderWidth: 4, ...hardShadow(5) },
  pressed: { transform: [{ translateX: 3 }, { translateY: 3 }], boxShadow: `2px 2px 0px ${palette.ink}` },
  shareText: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.text },
  sealText: { fontFamily: fonts.display, fontSize: 19, color: '#fff', letterSpacing: 0.3 },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 18 },
  link: { color: colors.link, fontFamily: fonts.bodyBold, fontSize: 14, textDecorationLine: 'underline', paddingVertical: 6 },
});
