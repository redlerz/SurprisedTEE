import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';
import { colors } from '../theme';

/** Yellow halftone dot field that sits behind every screen. */
export function Halftone() {
  const id = `dots${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width={16} height={16} patternUnits="userSpaceOnUse">
            <Circle cx={8} cy={8} r={1.5} fill={colors.dot} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** SafeAreaView with the theme background and halftone. */
export function Screen({ children, edges, style }: { children: React.ReactNode; edges?: Edge[]; style?: ViewStyle }) {
  return (
    <SafeAreaView style={[styles.safe, style]} edges={edges}>
      <Halftone />
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
});
