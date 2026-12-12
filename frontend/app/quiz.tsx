import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  AVOID_OPTIONS,
  BOLDNESS_OPTIONS,
  COLOUR_OPTIONS,
  FIT_OPTIONS,
  OCCASION_OPTIONS,
  VIBE_OPTIONS,
} from '../../supabase/functions/_shared/quiz.ts';
import { Chip, PrimaryButton, Subtitle, Title } from '../src/components/ui';
import { track } from '../src/lib/analytics';
import { tDyn, useI18n } from '../src/i18n';
import { useStore } from '../src/store/useStore';
import { Screen } from '../src/components/Screen';
import { TeeArt } from '../src/components/TeeArt';
import { ReactionToast } from '../src/components/ReactionToast';
import { reactionFor } from '../src/lib/reactions';
import type { Key } from '../src/i18n';
import { colors, fonts, hardShadow, palette } from '../src/theme';

const QUIZ_HEX: Record<string, string> = {
  black: '#1E1E1E',
  white: '#F7F4EF',
  navy: '#1B2A4A',
  sand: '#D9C7A3',
  forest: '#1E3A32',
  red: '#E5372F',
  pink: '#FF4F9A',
  yellow: '#FFD93B',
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

/** The "?!" tee on a starburst. Tinted with the first colour picked on step 1. */
function MysteryStage({ tint }: { tint: string }) {
  return (
    <View style={styles.stage} pointerEvents="none">
      <Svg width={320} height={290} viewBox="0 0 320 290" style={StyleSheet.absoluteFill}>
        <Polygon points={burst(160, 145, 106, 140, 14)} fill="#fff" stroke={palette.ink} strokeWidth={4} strokeLinejoin="round" />
        <Polygon points={burst(160, 145, 84, 106, 14)} fill={palette.mint} />
      </Svg>
      <View style={{ transform: [{ rotate: '-4deg' }] }}>
        <TeeArt size={220} fill={tint} mystery />
      </View>
    </View>
  );
}

const STEPS = ['colours', 'vibe', 'avoid', 'occasion', 'boldness', 'fit'] as const;

export default function QuizScreen() {
  const router = useRouter();
  const answers = useStore((state) => state.answers);
  const setAnswers = useStore((state) => state.setAnswers);
  const finishQuiz = useStore((state) => state.finishQuiz);
  const markQuizSeen = useStore((state) => state.markQuizSeen);
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const key = STEPS[step];
  const [toast, setToast] = useState<{ text: string; nonce: number } | null>(null);
  const react = (answer: string, coloursAfter?: readonly string[]) => {
    const line = reactionFor(key, answer, coloursAfter);
    if (line) setToast((current) => ({ text: t(`toast.${line}` as Key), nonce: (current?.nonce ?? 0) + 1 }));
  };

  const tap = () => {
    void Haptics.selectionAsync().catch(() => undefined);
  };

  const advance = () => {
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    const profile = finishQuiz();
    if (profile) {
      track('quiz_completed');
      router.replace('/reveal');
    }
  };

  const choose = (patch: Parameters<typeof setAnswers>[0]) => {
    tap();
    const answer = Object.values(patch)[0];
    if (typeof answer === 'string') react(answer);
    setAnswers(patch);
    if (key !== 'colours') {
      setTimeout(() => {
        if (step < STEPS.length - 1) setStep((current) => current + 1);
        else {
          const profile = finishQuiz();
          if (profile) {
            track('quiz_completed');
            router.replace('/reveal');
          }
        }
      }, 160);
    }
  };

  const tint = QUIZ_HEX[answers.colours?.[0] ?? ''] ?? palette.pink;

  return (
    <Screen>
      <View style={styles.top}>
        <Text style={styles.count}>{t('quiz.count', { n: step + 1, total: STEPS.length })}</Text>
        <Pressable
          onPress={() => {
            void markQuizSeen();
            router.replace('/(tabs)');
          }}
        >
          <Text style={styles.skip}>{t('common.skip')}</Text>
        </Pressable>
      </View>
      <View style={styles.progress}>
        {STEPS.map((name, index) => (
          <View key={name} style={[styles.seg, index <= step && styles.segOn]} />
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {key === 'colours' ? (
          <>
            <Title>{t('quiz.colours.title')}</Title>
            <Subtitle>{t('quiz.colours.sub')}</Subtitle>
            <View style={styles.chips}>
              {COLOUR_OPTIONS.map((option) => {
                const selected = answers.colours?.includes(option.id) ?? false;
                return (
                  <Chip
                    key={option.id}
                    label={tDyn('quiz.colour', option.id)}
                    swatch={QUIZ_HEX[option.id]}
                    selected={selected}
                    onPress={() => {
                      tap();
                      const current = answers.colours ?? [];
                      const next = selected ? current.filter((id) => id !== option.id) : [...current, option.id].slice(0, 3);
                      setAnswers({ colours: next });
                      react(option.id, next);
                    }}
                  />
                );
              })}
            </View>
          </>
        ) : null}
        {key === 'vibe' ? (
          <>
            <Title>{t('quiz.vibe.title')}</Title>
            <Subtitle>{t('quiz.vibe.sub')}</Subtitle>
            <View style={styles.stack}>
              {VIBE_OPTIONS.map((option) => (
                <Pressable accessibilityRole="button" key={option.id} style={[styles.choice, answers.vibe === option.id && styles.choiceOn]} onPress={() => choose({ vibe: option.id })}>
                  <Text style={styles.choiceTitle}>{tDyn('quiz.vibe', option.id)}</Text>
                  <Text style={styles.choiceHint}>{tDyn('quiz.vibe', `${option.id}.hint`)}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
        {key === 'avoid' ? (
          <>
            <Title>{t('quiz.avoid.title')}</Title>
            <View style={styles.chips}>
              {AVOID_OPTIONS.map((option) => (
                <Chip key={option.id} label={tDyn('quiz.avoid', option.id)} selected={answers.avoid === option.id} onPress={() => choose({ avoid: option.id })} />
              ))}
            </View>
          </>
        ) : null}
        {key === 'occasion' ? (
          <>
            <Title>{t('quiz.occasion.title')}</Title>
            <View style={styles.chips}>
              {OCCASION_OPTIONS.map((option) => (
                <Chip key={option.id} label={tDyn('quiz.occasion', option.id)} selected={answers.occasion === option.id} onPress={() => choose({ occasion: option.id })} />
              ))}
            </View>
          </>
        ) : null}
        {key === 'boldness' ? (
          <>
            <Title>{t('quiz.boldness.title')}</Title>
            <View style={styles.chips}>
              {BOLDNESS_OPTIONS.map((option) => (
                <Chip key={option.id} label={tDyn('quiz.boldness', option.id)} selected={answers.boldness === option.id} onPress={() => choose({ boldness: option.id })} />
              ))}
            </View>
          </>
        ) : null}
        {key === 'fit' ? (
          <>
            <Title>{t('quiz.fit.title')}</Title>
            <View style={styles.chips}>
              {FIT_OPTIONS.map((option) => (
                <Chip key={option.id} label={tDyn('quiz.fit', option.id)} selected={answers.fit === option.id} onPress={() => choose({ fit: option.id })} />
              ))}
            </View>
          </>
        ) : null}
        {key !== 'vibe' ? <MysteryStage tint={tint} /> : null}
      </ScrollView>
      {key === 'colours' ? (
        <View style={styles.footer}>
          <PrimaryButton label={t('common.continue')} onPress={advance} disabled={!answers.colours?.length} />
        </View>
      ) : step > 0 ? (
        <Pressable onPress={() => setStep(step - 1)} style={styles.back}>
          <Text style={styles.skip}>{t('common.back')}</Text>
        </Pressable>
      ) : null}
      <ReactionToast text={toast?.text ?? null} nonce={toast?.nonce ?? 0} />
    </Screen>
  );
}

const pill = {
  fontFamily: fonts.bodyBold,
  fontSize: 14,
  color: colors.text,
  backgroundColor: palette.white,
  borderWidth: 3,
  borderColor: palette.ink,
  borderRadius: 999,
  paddingHorizontal: 14,
  paddingVertical: 5,
  overflow: 'hidden' as const,
};

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10 },
  count: { color: colors.text, fontFamily: fonts.bodyBold, fontSize: 14 },
  skip: { ...pill, ...hardShadow(3) },
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingTop: 14 },
  seg: { flex: 1, height: 14, borderRadius: 8, backgroundColor: palette.white, borderWidth: 3, borderColor: palette.ink },
  segOn: { backgroundColor: palette.pink },
  body: { padding: 20, gap: 16, paddingBottom: 40 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingTop: 4 },
  stack: { gap: 12 },
  choice: {
    backgroundColor: palette.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 3,
    borderColor: palette.ink,
    marginRight: 5,
    ...hardShadow(5),
  },
  choiceOn: { backgroundColor: palette.pink, transform: [{ rotate: '-1deg' }] },
  choiceTitle: { color: colors.text, fontSize: 22, fontFamily: fonts.display },
  choiceHint: { color: colors.text, marginTop: 4, fontFamily: fonts.body },
  stage: { alignSelf: 'center', width: 320, height: 290, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  footer: { padding: 20 },
  back: { padding: 20, alignSelf: 'flex-start' },
});
