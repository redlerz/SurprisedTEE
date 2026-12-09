import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { getLocales } from 'expo-localization';
import { useRouter } from 'expo-router';
import { templateSvg, validateArtwork, type TemplateId } from '../../supabase/functions/_shared/artwork.ts';
import { FLAT_SHIPPING, formatMoney, teePrice } from '../../supabase/functions/_shared/pricing.ts';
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
import { Chip, ErrorText, Field, PrimaryButton, Subtitle, Title } from '../src/components/ui';
import { failureReason, uploadArtwork } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { isSupabaseConfigured, requestId } from '../src/lib/config';
import { draftMemory } from '../src/lib/draftMemory';
import { payFor } from '../src/lib/pay';
import { track } from '../src/lib/analytics';
import { Screen } from '../src/components/Screen';
import { colors, fonts, hardShadow, palette, sticker, type, GARMENT_HEX, inkFor } from '../src/theme';

type Step = 'source' | 'edit' | 'ship' | 'review';

async function readUri(uri: string): Promise<Uint8Array> {
  const response = await fetch(uri);
  return new Uint8Array(await response.arrayBuffer());
}

export default function CustomScreen() {
  const router = useRouter();
  const auth = useAuth();
  const region = getLocales()[0]?.regionCode ?? 'US';
  const initialCountry = shopForCountry(region)?.region === 'EU' ? region.toUpperCase() : 'US';
  const remembered = draftMemory.custom();
  const [step, setStep] = useState<Step>(remembered?.step ?? 'source');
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
  const validation = validateRecipient(draft);
  const fieldErrors = showErrors ? validation.errors : {};
  const [loading, setLoading] = useState(false);
  const clientRequestId = useMemo(() => requestId(), []);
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

  const pickImage = async () => {
    setError(null);
    // The system photo picker needs no storage permission on Android; only iOS asks.
    if (Platform.OS === 'ios') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Photo access is needed to upload artwork.');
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
    const check = validateArtwork({ kind: nextKind, width: asset.width, height: asset.height, byteSize: asset.fileSize ?? 1 });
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
      setError('Upload an SVG or a PNG.');
      return;
    }
    setKind('svg');
    setImageUri(asset.uri);
    setByteSize(asset.size ?? 1);
    const check = validateArtwork({ kind: 'svg', byteSize: asset.size ?? 1 });
    setError(check.ok ? null : check.errors[0]);
    setWarning(null);
    setStep('edit');
  };

  const prepareFile = async (): Promise<string> => {
    if (!auth.user) throw new Error('Sign in before uploading artwork.');
    let bytes: Uint8Array;
    let contentType: string;
    let extension: string;
    if (kind === 'template') {
      if (text.trim().length < 1) throw new Error('Add the words for the tee.');
      const svg = templateSvg({ template, text, subtitle, ink: inkFor(garment) });
      bytes = new TextEncoder().encode(svg);
      contentType = 'image/svg+xml';
      extension = 'svg';
      const check = validateArtwork({ kind: 'template', byteSize: bytes.byteLength });
      if (!check.ok) throw new Error(check.errors[0]);
    } else {
      if (!imageUri) throw new Error('Choose a file.');
      const check = validateArtwork({ kind, width, height, byteSize: byteSize || 1 });
      if (!check.ok) throw new Error(check.errors[0]);
      bytes = await readUri(imageUri);
      contentType = kind === 'svg' ? 'image/svg+xml' : kind === 'jpeg' ? 'image/jpeg' : 'image/png';
      extension = kind === 'jpeg' ? 'jpg' : kind;
    }
    if (!isSupabaseConfigured) return `${auth.user.id}/demo.${extension}`;
    return uploadArtwork(bytes, contentType, extension);
  };

  const review = () => {
    if (validation.first) {
      setShowErrors(true);
      return;
    }
    setError(null);
    setStep('review');
  };

  const pay = async () => {
    if (validation.first) {
      setShowErrors(true);
      setStep('ship');
      return;
    }
    if (!auth.user) {
      router.push({ pathname: '/auth', params: { next: '/custom' } });
      return;
    }
    setLoading(true);
    setError(null);
    let started = false;
    try {
      const path = artworkPath ?? (await prepareFile());
      setArtworkPath(path);
      track('checkout_started', { amount: total / 100, currency, mode: 'custom', is_gift: draft.forWhom === 'gift' });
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
        track('order_completed', { amount: total / 100, currency, mode: 'custom', is_gift: draft.forWhom === 'gift' });
      }
      router.replace(`/order/${order.id}`);
    } catch (err) {
      if (started) {
        const failure = failureReason(err);
        track('checkout_failed', { ...failure, mode: 'custom', is_gift: draft.forWhom === 'gift' });
      }
      setError(err instanceof Error && err.message ? err.message : 'Could not place the order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.back} onPress={() => router.back()}>Back</Text>
        {step === 'source' ? (
          <>
            <Title>Design the tee</Title>
            <Subtitle>Upload a PNG or SVG, or type a few words. Nothing is generated by AI.</Subtitle>
            <PrimaryButton label="Upload a PNG or JPEG" onPress={() => void pickImage()} />
            <PrimaryButton label="Upload an SVG" secondary onPress={() => void pickSvg()} />
            <PrimaryButton label="Use a text template" secondary onPress={() => { setKind('template'); setImageUri(null); setStep('edit'); }} />
          </>
        ) : null}
        {step === 'edit' ? (
          <>
            <Title>Mockup</Title>
            <TeeMockup
              color={garment}
              imageUri={kind === 'template' ? null : imageUri}
              text={kind === 'template' ? text || 'Your line' : undefined}
              subtitle={template === 'two-line' ? subtitle : undefined}
              small={template === 'chest'}
            />
            {kind === 'template' ? (
              <>
                <View style={styles.row}>
                  <Chip label="Big word" selected={template === 'big-word'} onPress={() => setTemplate('big-word')} />
                  <Chip label="Two lines" selected={template === 'two-line'} onPress={() => setTemplate('two-line')} />
                  <Chip label="Chest" selected={template === 'chest'} onPress={() => setTemplate('chest')} />
                </View>
                <Field label="Text" value={text} onChangeText={setText} maxLength={40} />
                {template === 'two-line' ? <Field label="Second line" value={subtitle} onChangeText={setSubtitle} maxLength={48} /> : null}
              </>
            ) : null}
            {imageUri && kind !== 'template' ? <Image source={{ uri: imageUri }} style={styles.hidden} /> : null}
            <Text style={styles.label}>Tee colour</Text>
            <View style={styles.row}>
              {GARMENT_COLORS.map((color) => (
                <Pressable key={color} accessibilityRole="button" accessibilityLabel={`${color} tee`} accessibilityState={{ selected: garment === color }} onPress={() => setGarment(color)} style={[styles.swatch, { backgroundColor: GARMENT_HEX[color] }, garment === color && styles.swatchOn]} />
              ))}
            </View>
            {warning ? <Text style={styles.warn}>{warning}</Text> : null}
            <ErrorText>{error}</ErrorText>
            <PrimaryButton
              label="Ship it"
              onPress={() => {
                if (kind === 'template' && text.trim().length < 1) {
                  setError('Add the words for the tee.');
                  return;
                }
                if (error) return;
                setStep('ship');
              }}
            />
          </>
        ) : null}
        {step === 'ship' ? (
          <>
            <Title>Where should it go?</Title>
            <RecipientForm value={draft} onChange={setDraft} errors={fieldErrors} />
            <ErrorText>{showErrors && validation.first ? `Check the highlighted fields. ${validation.first.error}` : null}</ErrorText>
            <PrimaryButton label="Review" onPress={review} />
          </>
        ) : null}
        {step === 'review' ? (
          <>
            <Title>Ready to print</Title>
            <TeeMockup
              color={garment}
              imageUri={kind === 'template' ? null : imageUri}
              text={kind === 'template' ? text : undefined}
              subtitle={template === 'two-line' ? subtitle : undefined}
              small={template === 'chest'}
            />
            <View style={styles.card}>
              <Text style={styles.line}>{draft.name || 'Name missing'} · size {draft.size}</Text>
              <Text style={styles.line}>{draft.line1}, {draft.city} {draft.postalCode} {draft.country}</Text>
              {draft.forWhom === 'gift' ? (
                <Text style={styles.line}>
                  {draft.giftMessage ? `“${draft.giftMessage}” goes in the box. The price does not.` : 'Add a gift message. The price stays out of the box.'}
                </Text>
              ) : null}
              <Text style={styles.price}>{formatMoney(total, currency)}</Text>
            </View>
            <ErrorText>{error}</ErrorText>
            <PrimaryButton
              label={auth.configured ? `Pay ${formatMoney(total, currency)}` : `Pay in sandbox ${formatMoney(total, currency)}`}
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
  label: { color: colors.text, fontSize: 13, fontFamily: fonts.bodyBold },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 3, borderColor: palette.ink },
  swatchOn: { borderWidth: 4, transform: [{ scale: 1.12 }], ...hardShadow(3) },
  warn: { ...sticker(palette.cream, 3, 3), borderRadius: 14, padding: 12, color: colors.text, lineHeight: 20, fontFamily: fonts.bodySemi, overflow: 'hidden' },
  card: { ...sticker(palette.white, 5, 3), padding: 16, gap: 6, marginRight: 5 },
  line: { color: colors.text, lineHeight: 22, fontFamily: fonts.body },
  price: { color: colors.price, fontSize: 26, fontFamily: fonts.display, marginTop: 6 },
  hidden: { width: 0, height: 0 },
});
