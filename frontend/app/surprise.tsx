import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { getLocales } from 'expo-localization';
import { formatMoney } from '../../supabase/functions/_shared/pricing.ts';
import { FLAT_SHIPPING, teePrice } from '../../supabase/functions/_shared/pricing.ts';
import { shopForCountry } from '../../supabase/functions/_shared/regions.ts';
import { SealedTee } from '../src/components/TeeMockup';
import { emptyRecipient, RecipientForm, type RecipientDraft } from '../src/components/RecipientForm';
import { ErrorText, PrimaryButton, Subtitle, Title } from '../src/components/ui';
import { useAuth } from '../src/lib/auth';
import { requestId } from '../src/lib/config';
import { draftMemory } from '../src/lib/draftMemory';
import { payFor } from '../src/lib/pay';
import { track } from '../src/lib/analytics';
import { useStore } from '../src/store/useStore';
import { Screen } from '../src/components/Screen';
import { colors, fonts, hardShadow, palette, sticker } from '../src/theme';

export default function SurpriseScreen() {
  const router = useRouter();
  const profile = useStore((state) => state.profile);
  const auth = useAuth();
  const region = getLocales()[0]?.regionCode ?? 'US';
  const initialCountry = shopForCountry(region)?.region === 'EU' ? region.toUpperCase() : 'US';
  const [step, setStep] = useState<'ship' | 'review'>('ship');
  const [draft, setDraft] = useState<RecipientDraft>(() => draftMemory.surprise() ?? emptyRecipient(initialCountry));
  const updateDraft = (next: RecipientDraft) => {
    draftMemory.setSurprise(next);
    setDraft(next);
  };
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const clientRequestId = useMemo(() => requestId(), []);
  const shop = shopForCountry(draft.country);
  const currency = shop?.currency ?? 'usd';
  const total = teePrice('surprise', currency) + FLAT_SHIPPING[currency];

  if (!profile) {
    return (
      <Screen>
        <View style={styles.body}>
          <Title>Start with the quiz</Title>
          <Subtitle>A surprise tee is matched to a style profile. It takes six taps, and you can do it as a guest.</Subtitle>
          <PrimaryButton label="Take the quiz" onPress={() => router.replace('/quiz')} />
        </View>
      </Screen>
    );
  }

  const pay = async () => {
    if (!auth.user) {
      router.push({ pathname: '/auth', params: { next: '/surprise' } });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      track('checkout_started', { amount: total / 100, currency, mode: 'surprise', is_gift: draft.forWhom === 'gift' });
      const order = await payFor({
        mode: 'surprise',
        clientRequestId,
        quiz: profile,
        recipient: {
          ...draft,
          needBy: draft.needBy.trim() || null,
        },
      });
      draftMemory.clear();
      if (!['pending_payment', 'cancelled', 'failed'].includes(order.status)) {
        track('order_completed', { amount: total / 100, currency, mode: 'surprise', is_gift: draft.forWhom === 'gift' });
      }
      router.replace(`/order/${order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place the order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.back} onPress={() => (step === 'review' ? setStep('ship') : router.back())}>Back</Text>
        {step === 'ship' ? (
          <>
            <Title>Where should it go?</Title>
            <Subtitle>{`${profile.title}. ${profile.summary}`}</Subtitle>
            <RecipientForm value={draft} onChange={updateDraft} />
            <PrimaryButton label="Review the sealed order" onPress={() => setStep('review')} />
          </>
        ) : (
          <>
            <Title>Locked in</Title>
            <Subtitle>You will not see the print. Gift orders leave the price out of the box and include your message.</Subtitle>
            <SealedTee />
            <View style={styles.card}>
              <Text style={styles.line}>{draft.forWhom === 'gift' ? 'Gift for' : 'For'} {draft.name || '—'}</Text>
              <Text style={styles.line}>Size {draft.size} · {draft.city || 'city missing'} · {draft.country}</Text>
              {draft.giftMessage ? <Text style={styles.line}>“{draft.giftMessage}”</Text> : null}
              <Text style={styles.price}>{formatMoney(total, currency)}</Text>
              <Text style={styles.hint}>Tee {formatMoney(teePrice('surprise', currency), currency)} + shipping {formatMoney(FLAT_SHIPPING[currency], currency)}. A live printer quote can replace the shipping line before you pay.</Text>
            </View>
            <ErrorText>{error}</ErrorText>
            <PrimaryButton
              label={auth.configured ? `Pay ${formatMoney(total, currency)}` : `Pay in sandbox ${formatMoney(total, currency)}`}
              onPress={() => void pay()}
              loading={loading}
            />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 14, paddingBottom: 40 },
  back: { alignSelf: 'flex-start', fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text, backgroundColor: palette.white, borderWidth: 3, borderColor: palette.ink, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5, overflow: 'hidden', ...hardShadow(3) },
  card: { ...sticker(palette.white, 5, 3), padding: 16, gap: 6, marginRight: 5 },
  line: { color: colors.text, lineHeight: 22, fontFamily: fonts.body },
  price: { color: colors.price, fontSize: 26, fontFamily: fonts.display, marginTop: 6 },
  hint: { color: colors.muted, lineHeight: 19, fontFamily: fonts.body, fontSize: 13 },
});
