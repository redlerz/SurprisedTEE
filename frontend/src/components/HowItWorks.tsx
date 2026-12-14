import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useI18n } from '../i18n';
import { colors, fonts, hardShadow, palette } from '../theme';

const STEPS: { n: string; bg: string; label: 'home.step1' | 'home.step2' | 'home.step3' }[] = [
  { n: '1', bg: palette.pink, label: 'home.step1' },
  { n: '2', bg: palette.sun, label: 'home.step2' },
  { n: '3', bg: palette.mint, label: 'home.step3' },
];

/** "Pick a mode › See your mockup › We print & ship it". Shared by home and the welcome intro. */
export function HowItWorks({ style }: { style?: object }) {
  const { t } = useI18n();
  return (
    <View style={[styles.how, style]} accessibilityLabel={t('home.how.a11y')}>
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
  );
}

const styles = StyleSheet.create({
  how: {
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
