import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { GarmentColor } from '../../../supabase/functions/_shared/types.ts';
import { GARMENT_HEX, inkFor } from '../theme';

export function TeeMockup({
  color,
  imageUri,
  text,
  subtitle,
  small,
}: {
  color: GarmentColor;
  imageUri?: string | null;
  text?: string;
  subtitle?: string;
  small?: boolean;
}) {
  const ink = inkFor(color);
  return (
    <View style={[styles.wrap, { backgroundColor: GARMENT_HEX[color] }]}>
      <View style={[styles.sleeve, styles.left, { backgroundColor: GARMENT_HEX[color] }]} />
      <View style={[styles.sleeve, styles.right, { backgroundColor: GARMENT_HEX[color] }]} />
      <View style={styles.neck} />
      <View style={styles.print}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} resizeMode="contain" />
        ) : text ? (
          <Text style={[styles.word, small && styles.chest, { color: ink }]} numberOfLines={2}>
            {text}
          </Text>
        ) : null}
        {subtitle ? (
          <Text style={[styles.sub, { color: ink }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function SealedTee() {
  return (
    <View style={styles.sealed}>
      <View style={styles.seal}>
        <Text style={styles.sealMark}>S</Text>
      </View>
      <Text style={styles.sealedTitle}>Mystery locked in</Text>
      <Text style={styles.sealedCopy}>
        A print from the catalog was matched to your style profile. It stays sealed until the package arrives.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: 280,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  sleeve: { position: 'absolute', top: 36, width: 54, height: 70, borderRadius: 16, opacity: 0.85 },
  left: { left: -10, transform: [{ rotate: '18deg' }] },
  right: { right: -10, transform: [{ rotate: '-18deg' }] },
  neck: {
    position: 'absolute',
    top: 0,
    width: 70,
    height: 22,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    backgroundColor: '#0a0a0a55',
  },
  print: { width: '62%', minHeight: 120, alignItems: 'center', justifyContent: 'center', gap: 6 },
  image: { width: '100%', height: 140 },
  word: { fontSize: 32, fontWeight: '800', textAlign: 'center' },
  chest: { fontSize: 16 },
  sub: { fontSize: 14, textAlign: 'center', opacity: 0.8 },
  sealed: {
    backgroundColor: '#141414',
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  seal: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#FF3366',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealMark: { color: '#fff', fontSize: 36, fontWeight: '900' },
  sealedTitle: { color: '#fff', fontSize: 22, fontWeight: '800' },
  sealedCopy: { color: '#8e8e93', textAlign: 'center', lineHeight: 20 },
});
