import React, { useState } from 'react';
import { Image, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import type { GarmentColor } from '../../../supabase/functions/_shared/types.ts';
import { GARMENT_HEX, colors, fonts, inkFor, palette, sticker } from '../theme';
import { CHEST, TEE_VIEWBOX, TeeArt } from './TeeArt';
import { WORDS_LAYOUT, layoutSubtitle, layoutWords } from '../../../supabase/functions/_shared/textLayout.ts';
import type { TemplateId } from '../../../supabase/functions/_shared/artwork.ts';
import { useI18n } from '../i18n';

/** Live mockup: the drawn tee in the chosen colour with the artwork or words on the chest. */
export function TeeMockup({
  color,
  imageUri,
  text,
  subtitle,
  small,
  template,
  ink: inkOverride,
  imageFit,
}: {
  color: GarmentColor;
  imageUri?: string | null;
  text?: string;
  subtitle?: string;
  small?: boolean;
  /** Words layout. Defaults from small: chest when small, big word otherwise. */
  template?: TemplateId;
  /** Text colour for words; defaults to the automatic black or white. */
  ink?: string;
  /** Printed size of a photo as a share of the print area (imagePlacement). Defaults to filling it. */
  imageFit?: { widthFrac: number; heightFrac: number };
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
  // Same layout as the print SVG (textLayout.ts): lines break only at spaces, and a word that is
  // too wide shrinks the font instead of breaking. Units: em of the base font.
  const layoutId: TemplateId = template ?? (small ? 'chest' : 'big-word');
  const spec = WORDS_LAYOUT[layoutId];
  const baseFont = (small ? 13 : 30) * (box / 260);
  const layout = layoutWords(text ?? '', spec);
  const word = baseFont * layout.fontSize;
  const sub = layoutSubtitle(subtitle ?? '', spec.maxWidth, 0.4);
  const subSize = Math.max(10 * (box / 260), baseFont * sub.fontSize);
  // Chest: keep the old top offset. Other layouts: centre the block where the old single line sat.
  const blockShift = small ? 0 : -((layout.lines.length - 1) * word * layout.lineHeight) / 2;
  return (
    <View style={styles.panel} onLayout={onLayout}>
      <View style={{ width: box, height: box }}>
        <TeeArt size={box} fill={GARMENT_HEX[color]} />
        <View
          style={[styles.chest, chest, small && styles.chestSmall]}
          pointerEvents="none"
        >
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={imageFit ? { width: ((imageFit.widthFrac * 100).toFixed(2) + '%') as `${number}%`, height: ((imageFit.heightFrac * 100).toFixed(2) + '%') as `${number}%` } : styles.image}
              resizeMode="contain"
            />
          ) : text ? (
            <View style={{ transform: [{ translateY: blockShift }] }}>
              {layout.lines.map((line, i) => (
                <Text
                  key={i}
                  style={[styles.word, { color: ink, fontSize: word, lineHeight: word * layout.lineHeight }]}
                  numberOfLines={1}
                >
                  {line}
                </Text>
              ))}
            </View>
                    ) : null}
          {subtitle ? (
            <Text style={[styles.sub, { color: ink, fontSize: subSize, transform: [{ translateY: blockShift }] }]} numberOfLines={1}>
              {sub.text}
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
