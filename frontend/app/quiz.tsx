import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
import { useStore } from '../src/store/useStore';
import { colors } from '../src/theme';

const STEPS = ['colours', 'vibe', 'avoid', 'occasion', 'boldness', 'fit'] as const;

export default function QuizScreen() {
  const router = useRouter();
  const answers = useStore((state) => state.answers);
  const setAnswers = useStore((state) => state.setAnswers);
  const finishQuiz = useStore((state) => state.finishQuiz);
  const markQuizSeen = useStore((state) => state.markQuizSeen);
  const [step, setStep] = useState(0);
  const key = STEPS[step];

  const tap = () => {
    void Haptics.selectionAsync().catch(() => undefined);
  };

  const advance = () => {
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    const profile = finishQuiz();
    if (profile) router.replace('/reveal');
  };

  const choose = (patch: Parameters<typeof setAnswers>[0]) => {
    tap();
    setAnswers(patch);
    if (key !== 'colours') {
      setTimeout(() => {
        if (step < STEPS.length - 1) setStep((current) => current + 1);
        else {
          const profile = finishQuiz();
          if (profile) router.replace('/reveal');
        }
      }, 160);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <Text style={styles.count}>{step + 1} of {STEPS.length}</Text>
        <Pressable
          onPress={() => {
            void markQuizSeen();
            router.replace('/(tabs)');
          }}
        >
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {key === 'colours' ? (
          <>
            <Title>Colours you actually wear</Title>
            <Subtitle>Pick one to three. One tap each, then continue.</Subtitle>
            <View style={styles.chips}>
              {COLOUR_OPTIONS.map((option) => {
                const selected = answers.colours?.includes(option.id) ?? false;
                return (
                  <Chip
                    key={option.id}
                    label={option.label}
                    selected={selected}
                    onPress={() => {
                      tap();
                      const current = answers.colours ?? [];
                      const next = selected ? current.filter((id) => id !== option.id) : [...current, option.id].slice(0, 3);
                      setAnswers({ colours: next });
                    }}
                  />
                );
              })}
            </View>
          </>
        ) : null}
        {key === 'vibe' ? (
          <>
            <Title>What should it feel like?</Title>
            <Subtitle>One tap.</Subtitle>
            <View style={styles.stack}>
              {VIBE_OPTIONS.map((option) => (
                <Pressable accessibilityRole="button" key={option.id} style={[styles.choice, answers.vibe === option.id && styles.choiceOn]} onPress={() => choose({ vibe: option.id })}>
                  <Text style={styles.choiceTitle}>{option.label}</Text>
                  <Text style={styles.choiceHint}>{option.hint}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
        {key === 'avoid' ? (
          <>
            <Title>Anything to leave out?</Title>
            <View style={styles.chips}>
              {AVOID_OPTIONS.map((option) => (
                <Chip key={option.id} label={option.label} selected={answers.avoid === option.id} onPress={() => choose({ avoid: option.id })} />
              ))}
            </View>
          </>
        ) : null}
        {key === 'occasion' ? (
          <>
            <Title>What's it for?</Title>
            <View style={styles.chips}>
              {OCCASION_OPTIONS.map((option) => (
                <Chip key={option.id} label={option.label} selected={answers.occasion === option.id} onPress={() => choose({ occasion: option.id })} />
              ))}
            </View>
          </>
        ) : null}
        {key === 'boldness' ? (
          <>
            <Title>How loud?</Title>
            <View style={styles.chips}>
              {BOLDNESS_OPTIONS.map((option) => (
                <Chip key={option.id} label={option.label} selected={answers.boldness === option.id} onPress={() => choose({ boldness: option.id })} />
              ))}
            </View>
          </>
        ) : null}
        {key === 'fit' ? (
          <>
            <Title>How should it fit?</Title>
            <View style={styles.chips}>
              {FIT_OPTIONS.map((option) => (
                <Chip key={option.id} label={option.label} selected={answers.fit === option.id} onPress={() => choose({ fit: option.id })} />
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
      {key === 'colours' ? (
        <View style={styles.footer}>
          <PrimaryButton label="Continue" onPress={advance} disabled={!answers.colours?.length} />
        </View>
      ) : step > 0 ? (
        <Pressable onPress={() => setStep(step - 1)} style={styles.back}>
          <Text style={styles.skip}>Back</Text>
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8 },
  count: { color: colors.muted, fontWeight: '700' },
  skip: { color: colors.pink, fontWeight: '700' },
  body: { padding: 20, gap: 16, paddingBottom: 40 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stack: { gap: 10 },
  choice: { backgroundColor: colors.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.line },
  choiceOn: { borderColor: colors.pink },
  choiceTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  choiceHint: { color: colors.muted, marginTop: 4 },
  footer: { padding: 20 },
  back: { padding: 20 },
});
