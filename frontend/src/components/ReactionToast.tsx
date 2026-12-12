import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { colors, fonts, hardShadow, palette } from '../theme';

/** Small sticker toast after a quiz answer. About 1.2 s, never takes touches. */
export function ReactionToast({ text, nonce }: { text: string | null; nonce: number }) {
  const shown = useSharedValue(0);
  useEffect(() => {
    if (!text) return;
    const config = { reduceMotion: ReduceMotion.Never };
    shown.value = 0;
    shown.value = withSequence(
      withTiming(1, { duration: 160, ...config }),
      withDelay(860, withTiming(0, { duration: 200, ...config })),
    );
  }, [text, nonce, shown]);
  const style = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: (1 - shown.value) * 10 }, { rotate: '-2deg' }, { scale: 0.94 + shown.value * 0.06 }],
  }));
  if (!text) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.toast, style]} accessibilityLiveRegion="polite">
      <Text style={styles.text}>{text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 92,
    backgroundColor: palette.white,
    borderWidth: 3,
    borderColor: palette.ink,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 10,
    zIndex: 20,
    ...hardShadow(4),
  },
  text: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.text },
});
