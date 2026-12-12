import React, { useState } from 'react';
import { Image, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import type { GarmentColor } from '../../../supabase/functions/_shared/types.ts';
import { GARMENT_HEX, colors, fonts, inkFor, palette, sticker } from '../theme';
import { CHEST, TEE_VIEWBOX, TeeArt } from './TeeArt';
import { useI18n } from '../i18n';

/** Live mockup: the drawn tee in the chosen colour with the artwork or words on the chest. */
export function TeeMockup({
  color,
  imageUri,
  text,
  subtitle,
  small,
  ink: inkOverride,
}: {
  color: GarmentColor;
  imageUri?: string | null;
  text?: string;
  subtitle?: string;
  small?: boolean;
  /** Text colour for words; defaults to the automatic black or white. */
  ink?: string;
}) {
  const ink = inkOverride ?? inkFor(color);
  const [box, setBox] = useState(260);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox(Math.min(width - 24, height - 16, 300));
  };
  // Map the chest area of the 240 drawing onto the rendered square.
  const k = box / TEE_VIEWBOX.size;
  const chest = {
    left: (CHEST.x - TEE_VIEWBOX.x) * k,
    top: (CHEST.y - TEE_VIEWBOX.y) * k,
    width: CHEST.w * k,
    height: CHEST.h * k,
  };
  // Shrink long words so they fit the chest (adjustsFontSizeToFit is native-only).
  const longest = Math.max(1, ...(text ?? '').split(/\s+/).map((w) => w.length));
  const fit = (chest.width * 0.98) / (longest * 0.56);
  const word = Math.min(small ? 13 * (box / 260) : 30 * (box / 260), fit);
  return (
    <View style={styles.panel} onLayout={onLayout}>
      <View style={{ width: box, height: box }}>
        <TeeArt size={box} fill={GARMENT_HEX[color]} />
        <View
          style={[styles.chest, chest, small && styles.chestSmall]}
          pointerEvents="none"
        >
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.image} resizeMode="contain" />
          ) : text ? (
            <Text
              style={[styles.word, { color: ink, fontSize: word, lineHeight: word * 1.05 }]}
              numberOfLines={small ? 2 : 3}
              adjustsFontSizeToFit
            >
              {text}
            </Text>
          ) : null}
          {subtitle ? (
            <Text style={[styles.sub, { color: ink, fontSize: Math.max(10, word * 0.4) }]} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

/** Surprise orders: the surprised-face tee, sealed. */
export function SealedTee() {
  const { t } = useI18n();
  return (
    <View style={styles.sealed}>
      <View style={styles.sealArt}>
        <TeeArt size={200} fill={palette.pink} face />
      </View>
      <Text style={styles.sealedTitle}>{t('order.sealedTitle')}</Text>
      <Text style={styles.sealedCopy}>{t('order.sealedCopy')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    ...sticker(palette.lilac, 6, 4),
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  chest: { position: 'absolute', alignItems: 'center', justifyContent: 'center', gap: 4 },
  chestSmall: { justifyContent: 'flex-start', alignItems: 'flex-end', paddingTop: 6 },
  image: { width: '100%', height: '100%' },
  word: { fontFamily: fonts.display, textAlign: 'center' },
  sub: { fontFamily: fonts.bodyBold, textAlign: 'center', opacity: 0.85 },
  sealed: {
    ...sticker(palette.mint, 6, 4),
    padding: 22,
    alignItems: 'center',
    gap: 8,
  },
  sealArt: { transform: [{ rotate: '-4deg' }], marginBottom: 4 },
  sealedTitle: { fontFamily: fonts.display, color: colors.text, fontSize: 28 },
  sealedCopy: { fontFamily: fonts.body, color: colors.text, textAlign: 'center', lineHeight: 20 },
});
