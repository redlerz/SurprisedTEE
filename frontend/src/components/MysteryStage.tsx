import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { palette } from '../theme';
import { TeeArt } from './TeeArt';

export function burst(cx: number, cy: number, inner: number, outer: number, points: number) {
  const out: string[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / points + 0.05;
    out.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return out.join(' ');
}

/** The "?!" tee on a starburst. Tinted with the first colour picked on quiz step 1. */
export function MysteryStage({ tint }: { tint: string }) {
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

const styles = StyleSheet.create({
  stage: { alignSelf: 'center', width: 320, height: 290, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
});
