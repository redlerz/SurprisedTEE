import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { getLocales } from 'expo-localization';
import { useRouter } from 'expo-router';
import { templateSvg, type TemplateId } from '../../supabase/functions/_shared/artwork.ts';
import { FLAT_SHIPPING, teePrice } from '../../supabase/functions/_shared/pricing.ts';
import { shopForCountry } from '../../supabase/functions/_shared/regions.ts';
import { GARMENT_COLORS, type GarmentColor } from '../../supabase/functions/_shared/types.ts';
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
import { useAuth } from '../src/lib/auth';
import { isSupabaseConfigured, requestId } from '../src/lib/config';
import { draftMemory } from '../src/lib/draftMemory';
import { payFor } from '../src/lib/pay';
import { track } from '../src/lib/analytics';
import { tDyn, useI18n } from '../src/i18n';
import { checkArtwork } from '../src/i18n/errors';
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
  const [imageUri, setImageUri] = useState<string | null>(remembered?.imageUri ?? null);
  const [kind, setKind] = useState<'png' | 'jpeg' | 'svg' | 'template'>(remembered?.kind ?? 'template');
  const [width, setWidth] = useState<number | undefined>(remembered?.width);
  const [height, setHeight] = useState<number | undefined>(remembered?.height);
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
  const designKey = `${kind}|${template}|${text}|${subtitle}|${garment}|${imageUri ?? ''}`;
  const lastDesignKey = useRef(designKey);
  useEffect(() => {
    if (lastDesignKey.current !== designKey) {
      lastDesignKey.current = designKey;
      setArtworkPath(null);
    }
  }, [designKey]);
  useEffect(() => {
    draftMemory.setCustom({ step, template, text, subtitle, garment, imageUri, kind, width, height, byteSize, artworkPath, draft });
  }, [step, template, text, subtitle, garment, imageUri, kind, width, height, byteSize, artworkPath, draft]);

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
    setWarning(null);
    setError(null);
    setStep('edit');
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
    setTemplate('big-word');
    const check = checkArtwork({ kind: nextKind, width: asset.width, height: asset.height, byteSize: asset.fileSize ?? 1 });
    setWarning(check.warnings[0] ?? null);
    setError(check.ok ? null : check.errors[0]);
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
      const svg = templateSvg({ template, text, subtitle, ink: inkFor(garment) });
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
    }
    if (!isSupabaseConfigured) return `${userId}/demo.${extension}`;
    return uploadArtwork(bytes, contentType, extension);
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
      const path = artworkPath ?? (await prepareFile(session.id));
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
        recipient: recipientPayload(draft),
      });
      draftMemory.clear();
      if (!['pending_payment', 'cancelled', 'failed'].includes(order.status)) {
        track('order_completed', { amount: total / 100, currency, mode: 'custom', is_gift: draft.forWhom === 'gift', is_guest: session.guest });
      }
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

  const mockup = (
    <TeeMockup
      color={garment}
      imageUri={kind === 'template' ? null : imageUri}
      text={kind === 'template' ? text || t('custom.yourLine') : undefined}
      subtitle={template === 'two-line' ? subtitle : undefined}
      small={template === 'chest'}
    />
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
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
                <Pressable key={color} accessibilityRole="button" accessibilityLabel={t('custom.colourA11y', { colour: tDyn('garment', color) })} accessibilityState={{ selected: garment === color }} onPress={() => setGarment(color)} style={[styles.swatch, { backgroundColor: GARMENT_HEX[color] }, garment === color && styles.swatchOn]} />
              ))}
            </View>
            {kind === 'template' ? (
              <View style={styles.row}>
                <Chip label={t('custom.tplBigWord')} selected={template === 'big-word'} onPress={() => setTemplate('big-word')} />
                <Chip label={t('custom.tplTwoLine')} selected={template === 'two-line'} onPress={() => setTemplate('two-line')} />
                <Chip label={t('custom.tplChest')} selected={template === 'chest'} onPress={() => setTemplate('chest')} />
              </View>
            ) : null}
            {warning ? <Text style={styles.warn}>{warning}</Text> : null}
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
                {kind === 'template' ? t('custom.summaryText', { text, colour: tDyn('garment', garment) }) : t('custom.summaryArtwork', { colour: tDyn('garment', garment) })}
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
            <GuestCheckout mode="custom" />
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
  card: { ...sticker(palette.white, 5, 3), padding: 16, gap: 6, marginRight: 5 },
  line: { color: colors.text, lineHeight: 22, fontFamily: fonts.body },
  hint: { color: colors.muted, lineHeight: 19, fontFamily: fonts.body, fontSize: 13 },
  price: { color: colors.price, fontSize: 26, fontFamily: fonts.display, marginTop: 6 },
  hidden: { width: 0, height: 0 },
});
