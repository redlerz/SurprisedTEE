import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { getLocales } from 'expo-localization';
import { useRouter } from 'expo-router';
import { templateSvg, validateArtwork, type TemplateId } from '../../supabase/functions/_shared/artwork.ts';
import { FLAT_SHIPPING, formatMoney, teePrice } from '../../supabase/functions/_shared/pricing.ts';
import { shopForCountry } from '../../supabase/functions/_shared/regions.ts';
import { GARMENT_COLORS, type GarmentColor } from '../../supabase/functions/_shared/types.ts';
import { emptyRecipient, RecipientForm, type RecipientDraft } from '../src/components/RecipientForm';
import { TeeMockup } from '../src/components/TeeMockup';
import { Chip, ErrorText, Field, PrimaryButton, Subtitle, Title } from '../src/components/ui';
import { uploadArtwork } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { isSupabaseConfigured, requestId } from '../src/lib/config';
import { draftMemory } from '../src/lib/draftMemory';
import { payFor } from '../src/lib/pay';
import { GARMENT_HEX, colors, inkFor } from '../src/theme';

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
  const [loading, setLoading] = useState(false);
  const clientRequestId = useMemo(() => requestId(), []);
  useEffect(() => {
    draftMemory.setCustom({ step, template, text, subtitle, garment, imageUri, kind, width, height, byteSize, artworkPath, draft });
  }, [step, template, text, subtitle, garment, imageUri, kind, width, height, byteSize, artworkPath, draft]);

  const shop = shopForCountry(draft.country);
  const currency = shop?.currency ?? 'usd';
  const total = teePrice('custom', currency) + FLAT_SHIPPING[currency];

  const pickImage = async () => {
    setError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Photo access is needed to upload artwork.');
      return;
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

  const pay = async () => {
    if (!auth.user) {
      router.push({ pathname: '/auth', params: { next: '/custom' } });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const path = artworkPath ?? (await prepareFile());
      setArtworkPath(path);
      const order = await payFor({
        mode: 'custom',
        clientRequestId,
        garmentColor: garment,
        artworkPath: path,
        customText: text,
        templateId: kind === 'template' ? template : null,
        recipient: { ...draft, needBy: draft.needBy.trim() || null },
      });
      draftMemory.clear();
      router.replace(`/order/${order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place the order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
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
                <Pressable key={color} onPress={() => setGarment(color)} style={[styles.swatch, { backgroundColor: GARMENT_HEX[color] }, garment === color && styles.swatchOn]} />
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
            <RecipientForm value={draft} onChange={setDraft} />
            <PrimaryButton label="Review" onPress={() => setStep('review')} />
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, gap: 14, paddingBottom: 48 },
  back: { color: colors.pink, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { color: colors.muted, fontWeight: '700' },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.line },
  swatchOn: { borderColor: colors.pink, borderWidth: 3 },
  warn: { color: '#f0d78c', lineHeight: 20 },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 16, gap: 6 },
  line: { color: colors.text, lineHeight: 22 },
  price: { color: colors.teal, fontSize: 22, fontWeight: '800' },
  hidden: { width: 0, height: 0 },
});
