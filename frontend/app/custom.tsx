import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { getLocales } from 'expo-localization';
import { useRouter } from 'expo-router';
import { MAX_ARTWORK_BYTES, templateSvg, transformedImageSvg, validateArtwork, wrappedSvgBytes, type TemplateId } from '../../supabase/functions/_shared/artwork.ts';
import { FLAT_SHIPPING, teePrice } from '../../supabase/functions/_shared/pricing.ts';
import { shopForCountry } from '../../supabase/functions/_shared/regions.ts';
import { GARMENT_COLORS, type GarmentColor } from '../../supabase/functions/_shared/types.ts';
import {
  TEXT_COLORS,
  TEXT_HEX,
  isReadable,
  resolveTextColor,
  storedTextColor,
  type TextColor,
  type TextColorChoice,
} from '../../supabase/functions/_shared/textColor.ts';
import {
  emptyRecipient,
  RecipientForm,
  recipientPayload,
  validateRecipient,
  type RecipientDraft,
} from '../src/components/RecipientForm';
import { TeeMockup } from '../src/components/TeeMockup';
import { GuestCheckout } from '../src/components/GuestCheckout';
import { Chip, ErrorText, Field, PrimaryButton, Subtitle, Title } from '../src/components/ui';
import { failureReason, uploadArtwork } from '../src/lib/api';
import { trackOrderOutcome } from '../src/lib/checkoutEvents';
import { artworkOwnedBy, artworkReason, photoResultProps } from '../src/lib/checkoutFlow';
import { useAuth } from '../src/lib/auth';
import { isSupabaseConfigured, requestId } from '../src/lib/config';
import { draftMemory } from '../src/lib/draftMemory';
import { payFor } from '../src/lib/pay';
import { track } from '../src/lib/analytics';
import { tDyn, useI18n } from '../src/i18n';
import { checkArtwork } from '../src/i18n/errors';
import {
  defaultTransform,
  effectiveDpi,
  isDefaultTransform,
  printQuality,
  printSizeCm,
  rotateQuarter,
  type ImageTransform,
} from '../src/lib/imageTransform';
import { imagePlacement } from '../../supabase/functions/_shared/artwork.ts';
import { Screen } from '../src/components/Screen';
import { colors, fonts, hardShadow, palette, sticker, type, GARMENT_HEX, inkFor } from '../src/theme';

type Step = 'source' | 'edit' | 'checkout';

/** Starting points: a tap fills the words, layout and tee colour, so the mockup is one tap away. */
const PRESET_LAYOUTS: { id: string; template: TemplateId; garment: GarmentColor }[] = [
  { id: 'good-vibes', template: 'big-word', garment: 'black' },
  { id: 'not-today', template: 'big-word', garment: 'white' },
  { id: 'birthday', template: 'two-line', garment: 'navy' },
  { id: 'best-friend', template: 'two-line', garment: 'sand' },
  { id: 'chest-note', template: 'chest', garment: 'forest' },
  { id: 'own-words', template: 'big-word', garment: 'pink' },
];

/** Presets in the active language: the printed words are translated too. */
function presets() {
  return PRESET_LAYOUTS.map((layout) => ({
    ...layout,
    label: tDyn('preset', `${layout.id}.label`),
    text: tDyn('preset', `${layout.id}.text`),
    subtitle: tDyn('preset', `${layout.id}.sub`),
  }));
}

// Older drafts used a separate address step and review step. Both are now one checkout step.
function rememberedStep(step: string | undefined): Step {
  if (step === 'edit' || step === 'checkout') return step;
  if (step === 'ship' || step === 'review') return 'checkout';
  return 'source';
}

async function readUri(uri: string): Promise<Uint8Array> {
  const response = await fetch(uri);
  return new Uint8Array(await response.arrayBuffer());
}

export default function CustomScreen() {
  const router = useRouter();
  const auth = useAuth();
  const { t, money } = useI18n();
  const PRESETS = presets();
  const region = getLocales()[0]?.regionCode ?? 'US';
  const initialCountry = shopForCountry(region)?.region === 'EU' ? region.toUpperCase() : 'US';
  const remembered = draftMemory.custom();
  const [step, setStep] = useState<Step>(rememberedStep(remembered?.step));
  const [template, setTemplate] = useState<TemplateId>(remembered?.template ?? 'big-word');
  const [text, setText] = useState(remembered?.text ?? '');
  const [subtitle, setSubtitle] = useState(remembered?.subtitle ?? '');
  const [garment, setGarment] = useState<GarmentColor>(remembered?.garment ?? 'black');
  const [textColor, setTextColor] = useState<TextColorChoice>(remembered?.textColor ?? 'auto');
  const [inkNotice, setInkNotice] = useState<string | null>(null);
  const ink = resolveTextColor(garment, textColor);
  const [imageUri, setImageUri] = useState<string | null>(remembered?.imageUri ?? null);
  const [kind, setKind] = useState<'png' | 'jpeg' | 'svg' | 'template'>(remembered?.kind ?? 'template');
  const [width, setWidth] = useState<number | undefined>(remembered?.width);
  const [height, setHeight] = useState<number | undefined>(remembered?.height);
  // Where the photo sits on the print (print units). Null until a photo is picked.
  const [photoTransform, setPhotoTransform] = useState<ImageTransform | null>(remembered?.imageTransform ?? null);
  const [editingPhoto, setEditingPhoto] = useState(false);
  const isPhoto = (kind === 'png' || kind === 'jpeg') && !!imageUri && !!width && !!height;
  const placed: ImageTransform | null = isPhoto ? photoTransform ?? defaultTransform(width!, height!) : null;
  const [byteSize, setByteSize] = useState(remembered?.byteSize ?? 0);
  const [artworkPath, setArtworkPath] = useState<string | null>(remembered?.artworkPath ?? null);
  const [draft, setDraft] = useState<RecipientDraft>(() => remembered?.draft ?? emptyRecipient(initialCountry));
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const validation = validateRecipient(draft, { requireEmail: !auth.user });
  const fieldErrors = showErrors ? validation.errors : {};
  const [loading, setLoading] = useState(false);
  const clientRequestId = useMemo(() => requestId(), []);
  // A changed design needs a fresh upload, so drop any artwork uploaded for the old one.
  const designKey = `${kind}|${template}|${text}|${subtitle}|${garment}|${ink.hex}|${imageUri ?? ''}|${placed ? JSON.stringify(placed) : ''}`;
  const lastDesignKey = useRef(designKey);
  useEffect(() => {
    if (lastDesignKey.current !== designKey) {
      lastDesignKey.current = designKey;
      setArtworkPath(null);
    }
  }, [designKey]);
  useEffect(() => {
    draftMemory.setCustom({ step, template, text, subtitle, garment, textColor, imageUri, kind, width, height, byteSize, artworkPath, draft, imageTransform: photoTransform });
  }, [step, template, text, subtitle, garment, textColor, imageUri, kind, width, height, byteSize, artworkPath, draft, photoTransform]);

  const shop = shopForCountry(draft.country);
  const currency = shop?.currency ?? 'usd';
  const total = teePrice('custom', currency) + FLAT_SHIPPING[currency];

  const startedTracked = useRef(false);
  useEffect(() => {
    if (step === 'edit' && !startedTracked.current) {
      startedTracked.current = true;
      track('custom_design_started', { source: kind });
    }
  }, [step, kind]);

  useEffect(() => {
    if (step === 'checkout') track('checkout_review_viewed', { mode: 'custom', is_guest: !auth.user });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const pickPreset = (id: string) => {
    const preset = PRESETS.find((item) => item.id === id);
    if (!preset) return;
    track('custom_preset_selected', { preset: id });
    setKind('template');
    setImageUri(null);
    setTemplate(preset.template);
    setText(preset.text);
    setSubtitle(preset.subtitle);
    setGarment(preset.garment);
    setTextColor('auto');
    setInkNotice(null);
    setWarning(null);
    setError(null);
    setStep('edit');
  };

  const chooseInk = (choice: TextColorChoice) => {
    setTextColor(choice);
    setInkNotice(null);
    if (choice !== 'auto') track('custom_text_colour_selected', { colour: choice, garment });
  };

  /** A new tee colour can make the chosen text colour unreadable: go back to Auto and say why. */
  const chooseGarment = (color: GarmentColor) => {
    setGarment(color);
    const next = resolveTextColor(color, textColor);
    if (next.fellBack && kind === 'template') {
      setInkNotice(t('custom.textFellBack', { colour: tDyn('textColour', textColor as TextColor), tee: tDyn('garment', color) }));
      setTextColor('auto');
    } else {
      setInkNotice(null);
    }
  };

  const goBack = () => {
    if (step === 'checkout') setStep('edit');
    else if (step === 'edit') setStep('source');
    else router.back();
  };

  const pickImage = async () => {
    setError(null);
    // The system photo picker needs no storage permission on Android; only iOS asks.
    if (Platform.OS === 'ios') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError(t('custom.photoAccess'));
        return;
      }
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const nextKind = asset.mimeType === 'image/jpeg' || asset.uri.endsWith('.jpg') || asset.uri.endsWith('.jpeg') ? 'jpeg' : 'png';
    setKind(nextKind);
    setImageUri(asset.uri);
    setWidth(asset.width);
    setHeight(asset.height);
    setByteSize(asset.fileSize ?? 1);
    setPhotoTransform(asset.width && asset.height ? defaultTransform(asset.width, asset.height) : null);
    setTemplate('big-word');
    const check = checkArtwork({ kind: nextKind, width: asset.width, height: asset.height, byteSize: asset.fileSize ?? 1 });
    setWarning(check.warnings[0] ?? null);
    setError(check.ok ? null : check.errors[0]);
    // Same check with the shared English messages, so the reason is a stable code.
    const raw = validateArtwork({ kind: nextKind, width: asset.width, height: asset.height, byteSize: asset.fileSize ?? 1 });
    track('photo_upload_result', photoResultProps({
      stage: 'pick',
      ok: check.ok,
      reason: artworkReason(raw.errors[0]),
      kind: nextKind,
      width: asset.width,
      height: asset.height,
      bytes: asset.fileSize ?? null,
    }));
    setStep('edit');
  };

  const pickSvg = async () => {
    setError(null);
    const result = await DocumentPicker.getDocumentAsync({ type: ['image/svg+xml', 'public.svg'], copyToCacheDirectory: true });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (!asset.name.toLowerCase().endsWith('.svg') && asset.mimeType !== 'image/svg+xml') {
      setError(t('custom.svgOrPng'));
      return;
    }
    setKind('svg');
    setImageUri(asset.uri);
    setByteSize(asset.size ?? 1);
    const check = checkArtwork({ kind: 'svg', byteSize: asset.size ?? 1 });
    setError(check.ok ? null : check.errors[0]);
    setWarning(null);
    setStep('edit');
  };

  const prepareFile = async (userId: string): Promise<string> => {
    let bytes: Uint8Array;
    let contentType: string;
    let extension: string;
    if (kind === 'template') {
      if (text.trim().length < 1) throw new Error(t('custom.addWords'));
      // Same colour as the live preview: the print file is the only place Gelato reads it from.
      const svg = templateSvg({ template, text, subtitle, ink: ink.hex });
      bytes = new TextEncoder().encode(svg);
      contentType = 'image/svg+xml';
      extension = 'svg';
      const check = checkArtwork({ kind: 'template', byteSize: bytes.byteLength });
      if (!check.ok) throw new Error(check.errors[0]);
    } else {
      if (!imageUri) throw new Error(t('custom.chooseFile'));
      const check = checkArtwork({ kind, width, height, byteSize: byteSize || 1 });
      if (!check.ok) throw new Error(check.errors[0]);
      bytes = await readUri(imageUri);
      contentType = kind === 'svg' ? 'image/svg+xml' : kind === 'jpeg' ? 'image/jpeg' : 'image/png';
      extension = kind === 'jpeg' ? 'jpg' : kind;
      // The print file is the photo placed on the 3600 × 4800 canvas with the same scale, rotation and
      // offset as the preview. A big photo that was not touched still goes up unchanged (Gelato fits it
      // to the area, which is exactly its default placement).
      if (kind !== 'svg' && width && height && placed) {
        const untouched = isDefaultTransform(placed, width, height);
        const rawIsExact = untouched && imagePlacement(width, height).mode === 'fill';
        if (!rawIsExact) {
          // Keep the 15 MB limit. Base64 makes the file a third bigger, so check before building it.
          const fits = wrappedSvgBytes(bytes.byteLength) <= MAX_ARTWORK_BYTES;
          if (fits) {
            const svg = new TextEncoder().encode(
              transformedImageSvg({ bytes, mime: contentType as 'image/png' | 'image/jpeg', width, height, transform: placed }),
            );
            bytes = svg;
            contentType = 'image/svg+xml';
            extension = 'svg';
          } else if (!untouched) {
            // Too big to wrap: the edits cannot be printed. Untouched small-pixel photos go up as they are.
            throw new Error(t('artwork.editTooBig'));
          }
        }
      }
    }
    if (!isSupabaseConfigured) return `${userId}/demo.${extension}`;
    return uploadArtwork(bytes, contentType, extension);
  };

  // Reports whether the print file made it to storage. Sizes and a short reason only.
  const uploadWithEvent = async (userId: string): Promise<string> => {
    const base = { stage: 'upload' as const, kind, width, height, bytes: byteSize, edited: Boolean(placed && width && height && !isDefaultTransform(placed, width, height)) };
    try {
      const path = await prepareFile(userId);
      track('photo_upload_result', photoResultProps({ ...base, ok: true }));
      return path;
    } catch (err) {
      const raw = err as { code?: unknown; message?: unknown } | null;
      const reason = typeof raw?.code === 'string' ? raw.code : typeof raw?.message === 'string' ? raw.message.slice(0, 60) : 'unknown';
      track('photo_upload_result', photoResultProps({ ...base, ok: false, reason }));
      throw err;
    }
  };

  const toCheckout = () => {
    if (kind === 'template' && text.trim().length < 1) {
      setError(t('custom.addWords'));
      return;
    }
    if (error) return;
    setError(null);
    setStep('checkout');
  };

  const pay = async () => {
    if (validation.first) {
      setShowErrors(true);
      setError(t('checkout.checkFields', { detail: validation.first.error }));
      return;
    }
    setLoading(true);
    setError(null);
    let started = false;
    try {
      // Guests get an anonymous session. If the server does not allow that, fall back to sign-in.
      const session = await auth.ensureSession();
      if (!session) {
        track('signin_prompt_shown', { where: 'custom_pay', reason: 'guest_unavailable' });
        router.push({ pathname: '/auth', params: { next: '/custom' } });
        return;
      }
      // A file uploaded by another user (a guest who has since signed in) is refused by create-tee-order.
      const path = artworkPath && artworkOwnedBy(artworkPath, session.id) ? artworkPath : await uploadWithEvent(session.id);
      setArtworkPath(path);
      track('checkout_started', { amount: total / 100, currency, mode: 'custom', is_gift: draft.forWhom === 'gift', is_guest: session.guest });
      started = true;
      const order = await payFor({
        mode: 'custom',
        clientRequestId,
        garmentColor: garment,
        artworkPath: path,
        customText: text,
        templateId: kind === 'template' ? template : null,
        // null = Auto. Older servers ignore this field; the colour is already in the print file.
        textColor: kind === 'template' ? storedTextColor(garment, textColor) : null,
        recipient: recipientPayload(draft),
      });
      draftMemory.clear();
      trackOrderOutcome(order, { amount: total / 100, currency, mode: 'custom', isGift: draft.forWhom === 'gift', isGuest: session.guest });
      router.replace(`/order/${order.id}`);
    } catch (err) {
      if (started) {
        const failure = failureReason(err);
        track('checkout_failed', { ...failure, mode: 'custom', is_gift: draft.forWhom === 'gift' });
      }
      setError(err instanceof Error && err.message ? err.message : t('checkout.placeFailed'));
    } finally {
      setLoading(false);
    }
  };

  // Live print note for a placed photo: size in cm and how sharp it will be. Never blocks.
  const photoNote = (() => {
    if (!placed || !width || !height) return null;
    const dpi = effectiveDpi(placed);
    const size = printSizeCm(placed, width, height);
    const quality = printQuality(dpi);
    const key = quality === 'sharp' ? 'custom.photoSharp' : quality === 'ok' ? 'custom.photoOk' : 'custom.photoSoft';
    return { quality, text: t(key, { cmW: size.w, cmH: size.h, dpi: Math.round(dpi) }) };
  })();

  const mockup = (
    <TeeMockup
      color={garment}
      imageUri={kind === 'template' ? null : imageUri}
      photo={
        placed && width && height
          ? {
              width,
              height,
              transform: placed,
              editable: step === 'edit',
              onChange: setPhotoTransform,
              onEditing: setEditingPhoto,
            }
          : undefined
      }
      text={kind === 'template' ? text || t('custom.yourLine') : undefined}
      ink={kind === 'template' ? ink.hex : undefined}
      subtitle={template === 'two-line' ? subtitle : undefined}
      small={template === 'chest'}
      template={kind === 'template' ? template : undefined}
    />
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" scrollEnabled={!editingPhoto}>
        <Text style={styles.back} onPress={goBack}>{t('common.back')}</Text>
        {step === 'source' ? (
          <>
            <Title>{t('custom.pickTitle')}</Title>
            <Subtitle>{t('custom.pickSub')}</Subtitle>
            <View style={styles.grid}>
              {PRESETS.map((preset) => (
                <Pressable
                  key={preset.id}
                  accessibilityRole="button"
                  accessibilityLabel={t('custom.teeA11y', { label: preset.label })}
                  onPress={() => pickPreset(preset.id)}
                  style={({ pressed }) => [styles.tile, { backgroundColor: GARMENT_HEX[preset.garment] }, pressed && styles.tilePressed]}
                >
                  <Text style={[styles.tileText, { color: inkFor(preset.garment) }]} numberOfLines={2}>
                    {preset.text || t('custom.yourWords')}
                  </Text>
                  <Text style={[styles.tileLabel, { color: inkFor(preset.garment) }]}>{preset.label}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.label}>{t('custom.ownArtwork')}</Text>
            <PrimaryButton label={t('custom.uploadImage')} secondary onPress={() => void pickImage()} />
            <PrimaryButton label={t('custom.uploadSvg')} secondary onPress={() => void pickSvg()} />
          </>
        ) : null}
        {step === 'edit' ? (
          <>
            <Title>{t('custom.editTitle')}</Title>
            {mockup}
            {kind === 'template' ? (
              <>
                <Field label={t('custom.words')} value={text} onChangeText={setText} maxLength={40} placeholder={t('custom.wordsPlaceholder')} />
                {template === 'two-line' ? <Field label={t('custom.secondLine')} value={subtitle} onChangeText={setSubtitle} maxLength={48} /> : null}
              </>
            ) : null}
            {imageUri && kind !== 'template' ? <Image source={{ uri: imageUri }} style={styles.hidden} /> : null}
            <Text style={styles.label}>{t('custom.teeColour')}</Text>
            <View style={styles.row}>
              {GARMENT_COLORS.map((color) => (
                <Pressable key={color} accessibilityRole="button" accessibilityLabel={t('custom.colourA11y', { colour: tDyn('garment', color) })} accessibilityState={{ selected: garment === color }} onPress={() => chooseGarment(color)} style={[styles.swatch, { backgroundColor: GARMENT_HEX[color] }, garment === color && styles.swatchOn]} />
              ))}
            </View>
            {kind === 'template' ? (
              <>
                <Text style={styles.label}>{t('custom.textColour')}</Text>
                <View style={styles.row}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('custom.textAutoA11y')}
                    accessibilityState={{ selected: textColor === 'auto' }}
                    onPress={() => chooseInk('auto')}
                    style={[styles.inkSwatch, { backgroundColor: GARMENT_HEX[garment] }, textColor === 'auto' && styles.swatchOn]}
                  >
                    <Text style={[styles.inkAuto, { color: resolveTextColor(garment, 'auto').hex }]}>{t('custom.textAuto')}</Text>
                  </Pressable>
                  {TEXT_COLORS.map((color) => {
                    const readable = isReadable(garment, color);
                    const name = tDyn('textColour', color);
                    return (
                      <Pressable
                        key={color}
                        accessibilityRole="button"
                        accessibilityLabel={readable ? t('custom.textColourA11y', { colour: name }) : t('custom.textUnreadableA11y', { colour: name, tee: tDyn('garment', garment) })}
                        accessibilityState={{ selected: textColor === color, disabled: !readable }}
                        disabled={!readable}
                        onPress={() => chooseInk(color)}
                        style={[styles.inkSwatch, { backgroundColor: GARMENT_HEX[garment] }, textColor === color && styles.swatchOn, !readable && styles.inkOff]}
                      >
                        <Text style={[styles.inkAa, { color: TEXT_HEX[color] }]}>Aa</Text>
                        {!readable ? <View style={styles.inkStrike} pointerEvents="none" /> : null}
                      </Pressable>
                    );
                  })}
                </View>
                {inkNotice ? <Text style={styles.warn}>{inkNotice}</Text> : null}
              </>
            ) : null}
            {kind === 'template' ? (
              <View style={styles.row}>
                <Chip label={t('custom.tplBigWord')} selected={template === 'big-word'} onPress={() => setTemplate('big-word')} />
                <Chip label={t('custom.tplTwoLine')} selected={template === 'two-line'} onPress={() => setTemplate('two-line')} />
                <Chip label={t('custom.tplChest')} selected={template === 'chest'} onPress={() => setTemplate('chest')} />
              </View>
            ) : null}
            {placed && width && height ? (
              <>
                <Text style={styles.hint}>{t('custom.photoHint')}</Text>
                <View style={styles.row}>
                  <Chip label={t('custom.rotate90')} onPress={() => setPhotoTransform(rotateQuarter(placed, width, height))} />
                  <Chip label={t('custom.photoReset')} onPress={() => setPhotoTransform(defaultTransform(width, height))} />
                </View>
                {photoNote ? <Text style={[styles.warn, photoNote.quality === 'soft' && styles.warnSoft]}>{photoNote.text}</Text> : null}
              </>
            ) : warning ? (
              <Text style={styles.warn}>{warning}</Text>
            ) : null}
            <ErrorText>{error}</ErrorText>
            <Text style={styles.hint}>
              {t('custom.hint', { tee: money(teePrice('custom', currency), currency), shipping: money(FLAT_SHIPPING[currency], currency) })}
            </Text>
            <PrimaryButton label={t('custom.checkout', { total: money(total, currency) })} onPress={toCheckout} />
          </>
        ) : null}
        {step === 'checkout' ? (
          <>
            <Title>{t('custom.shipTitle')}</Title>
            <View style={styles.card}>
              <Text style={styles.line}>
                {kind === 'template' ? (ink.auto ? t('custom.summaryText', { text, colour: tDyn('garment', garment) }) : t('custom.summaryTextInk', { text, ink: tDyn('textColour', ink.color), colour: tDyn('garment', garment) })) : t('custom.summaryArtwork', { colour: tDyn('garment', garment) })}
              </Text>
            </View>
            <RecipientForm value={draft} onChange={setDraft} errors={fieldErrors} requireEmail={!auth.user} />
            <View style={styles.card}>
              <Text style={styles.line}>
                {draft.line1 ? `${draft.line1}, ${draft.city} ${draft.postalCode} ${draft.country}` : t('custom.addAddress')}
              </Text>
              <Text style={styles.price}>{money(total, currency)}</Text>
              {draft.forWhom === 'gift' ? <Text style={styles.hint}>{t('custom.giftNote')}</Text> : null}
            </View>
            <GuestCheckout mode="custom" disabled={loading} />
            <ErrorText>{error}</ErrorText>
            <PrimaryButton
              label={auth.configured ? t('checkout.pay', { total: money(total, currency) }) : t('checkout.paySandbox', { total: money(total, currency) })}
              onPress={() => void pay()}
              loading={loading}
            />
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 14, paddingBottom: 48 },
  back: { alignSelf: 'flex-start', fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text, backgroundColor: palette.white, borderWidth: 3, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5, overflow: 'hidden', ...hardShadow(3) },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '47%', minHeight: 112, borderWidth: 3, borderColor: palette.ink, borderRadius: 18, padding: 12, justifyContent: 'space-between', ...hardShadow(4) },
  tilePressed: { transform: [{ rotate: '-1deg' }] },
  tileText: { fontFamily: fonts.display, fontSize: 20, lineHeight: 22 },
  tileLabel: { fontFamily: fonts.bodyBold, fontSize: 12, opacity: 0.85 },
  label: { color: colors.text, fontSize: 13, fontFamily: fonts.bodyBold },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 3, borderColor: palette.ink },
  swatchOn: { borderWidth: 4, transform: [{ scale: 1.12 }], ...hardShadow(3) },
  warn: { ...sticker(palette.cream, 3, 3), borderRadius: 14, padding: 12, color: colors.text, lineHeight: 20, fontFamily: fonts.bodySemi, overflow: 'hidden' },
  warnSoft: { borderColor: palette.pink },
  card: { ...sticker(palette.white, 5, 3), padding: 16, gap: 6, marginRight: 5 },
  line: { color: colors.text, lineHeight: 22, fontFamily: fonts.body },
  hint: { color: colors.muted, lineHeight: 19, fontFamily: fonts.body, fontSize: 13 },
  price: { color: colors.price, fontSize: 26, fontFamily: fonts.display, marginTop: 6 },
  hidden: { width: 0, height: 0 },
  inkSwatch: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: palette.ink, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  inkAa: { fontFamily: fonts.display, fontSize: 18, lineHeight: 22 },
  inkAuto: { fontFamily: fonts.bodyBold, fontSize: 11 },
  inkOff: { opacity: 0.35 },
  inkStrike: { position: 'absolute', width: 52, height: 3, backgroundColor: palette.ink, transform: [{ rotate: '-45deg' }] },
});
