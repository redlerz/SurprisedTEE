import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { getLocales } from 'expo-localization';
import { FLAT_SHIPPING, teePrice } from '../../supabase/functions/_shared/pricing.ts';
import { shopForCountry } from '../../supabase/functions/_shared/regions.ts';
import { SealedTee } from '../src/components/TeeMockup';
import { GuestCheckout } from '../src/components/GuestCheckout';
import {
  emptyRecipient,
  RecipientForm,
  recipientPayload,
  validateRecipient,
  type RecipientDraft,
} from '../src/components/RecipientForm';
import { ErrorText, PrimaryButton, Subtitle, Title } from '../src/components/ui';
import { useAuth } from '../src/lib/auth';
import { requestId } from '../src/lib/config';
import { draftMemory } from '../src/lib/draftMemory';
import { payFor } from '../src/lib/pay';
import { failureReason } from '../src/lib/api';
import { track } from '../src/lib/analytics';
import { useStore } from '../src/store/useStore';
import { profileSummary, profileTitle, useI18n } from '../src/i18n';
import { Screen } from '../src/components/Screen';
import { colors, fonts, hardShadow, palette, sticker } from '../src/theme';

export default function SurpriseScreen() {
  const router = useRouter();
  const profile = useStore((state) => state.profile);
  const auth = useAuth();
  const { t, money } = useI18n();
  const region = getLocales()[0]?.regionCode ?? 'US';
  const initialCountry = shopForCountry(region)?.region === 'EU' ? region.toUpperCase() : 'US';
  const [step, setStep] = useState<'ship' | 'review'>('ship');
  const [draft, setDraft] = useState<RecipientDraft>(() => draftMemory.surprise() ?? emptyRecipient(initialCountry));
  const updateDraft = (next: RecipientDraft) => {
    draftMemory.setSurprise(next);
    setDraft(next);
  };
  const [error, setError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [loading, setLoading] = useState(false);
  const validation = validateRecipient(draft, { requireEmail: !auth.user });
  const fieldErrors = showErrors ? validation.errors : {};
  const clientRequestId = useMemo(() => requestId(), []);
  const shop = shopForCountry(draft.country);
  const currency = shop?.currency ?? 'usd';
  const total = teePrice('surprise', currency) + FLAT_SHIPPING[currency];

  useEffect(() => {
    if (step === 'review') track('checkout_review_viewed', { mode: 'surprise', is_guest: !auth.user });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  if (!profile) {
    return (
      <Screen>
        <View style={styles.body}>
          <Title>{t('surprise.startTitle')}</Title>
          <Subtitle>{t('surprise.startSub')}</Subtitle>
          <PrimaryButton label={t('common.takeQuiz')} onPress={() => router.replace('/quiz')} />
        </View>
      </Screen>
    );
  }

  const review = () => {
    if (validation.first) {
      setShowErrors(true);
      setError(t('checkout.checkFields', { detail: validation.first.error }));
      return;
    }
    setError(null);
    setStep('review');
  };

  const pay = async () => {
    if (validation.first) {
      setShowErrors(true);
      setError(t('checkout.checkFields', { detail: validation.first.error }));
      setStep('ship');
      return;
    }
    setLoading(true);
    setError(null);
    let started = false;
    try {
      // Guests get an anonymous session. If the server does not allow that, fall back to sign-in.
      const session = await auth.ensureSession();
      if (!session) {
        track('signin_prompt_shown', { where: 'surprise_pay', reason: 'guest_unavailable' });
        router.push({ pathname: '/auth', params: { next: '/surprise' } });
        return;
      }
      track('checkout_started', { amount: total / 100, currency, mode: 'surprise', is_gift: draft.forWhom === 'gift', is_guest: session.guest });
      started = true;
      const order = await payFor({
        mode: 'surprise',
        clientRequestId,
        quiz: profile,
        recipient: recipientPayload(draft),
      });
      draftMemory.clear();
      if (!['pending_payment', 'cancelled', 'failed'].includes(order.status)) {
        track('order_completed', { amount: total / 100, currency, mode: 'surprise', is_gift: draft.forWhom === 'gift', is_guest: session.guest });
      }
      if (['pending_payment', 'cancelled', 'failed'].includes(order.status)) {
        router.replace(`/order/${order.id}`);
      } else {
        // Paid: play the unboxing. Only a gift recipient's first name rides along, for the end card and teaser.
        const first = draft.forWhom === 'gift' ? (draft.name.trim().split(/\s+/)[0] ?? '') : '';
        router.replace({ pathname: '/sealed', params: { id: order.id, name: first } });
      }
    } catch (err) {
      if (started) {
        const failure = failureReason(err);
        track('checkout_failed', { ...failure, mode: 'surprise', is_gift: draft.forWhom === 'gift' });
      }
      setError(err instanceof Error && err.message ? err.message : t('checkout.placeFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.back} onPress={() => (step === 'review' ? setStep('ship') : router.back())}>{t('common.back')}</Text>
        {step === 'ship' ? (
          <>
            <Title>{t('surprise.shipTitle')}</Title>
            <Subtitle>{`${profileTitle(profile)}. ${profileSummary(profile)}`}</Subtitle>
            <RecipientForm value={draft} onChange={updateDraft} errors={fieldErrors} requireEmail={!auth.user} />
            <ErrorText>{showErrors && validation.first ? t('checkout.checkFields', { detail: validation.first.error }) : null}</ErrorText>
            <PrimaryButton label={t('surprise.review')} onPress={review} />
          </>
        ) : (
          <>
            <Title>{t('surprise.lockedTitle')}</Title>
            <Subtitle>{t('surprise.lockedSub')}</Subtitle>
            <SealedTee />
            <View style={styles.card}>
              <Text style={styles.line}>{t(draft.forWhom === 'gift' ? 'surprise.giftFor' : 'surprise.for', { name: draft.name || '—' })}</Text>
              <Text style={styles.line}>{t('surprise.sizeLine', { size: draft.size, city: draft.city || t('surprise.cityMissing'), country: draft.country })}</Text>
              {draft.giftMessage ? <Text style={styles.line}>“{draft.giftMessage}”</Text> : null}
              <Text style={styles.price}>{money(total, currency)}</Text>
              <Text style={styles.hint}>{t('surprise.breakdown', { tee: money(teePrice('surprise', currency), currency), shipping: money(FLAT_SHIPPING[currency], currency) })}</Text>
            </View>
            <GuestCheckout mode="surprise" />
            <ErrorText>{error}</ErrorText>
            <PrimaryButton
              label={auth.configured ? t('checkout.pay', { total: money(total, currency) }) : t('checkout.paySandbox', { total: money(total, currency) })}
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
