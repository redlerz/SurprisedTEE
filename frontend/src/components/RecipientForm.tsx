import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { EU_COUNTRIES, US_COUNTRY, countryName } from '../../../supabase/functions/_shared/regions.ts';
import { cmFromFeet, kgFromPounds, recommendSize } from '../../../supabase/functions/_shared/sizing.ts';
import type { Fit, Occasion, Size } from '../../../supabase/functions/_shared/types.ts';
import { FITS, OCCASIONS, SIZES } from '../../../supabase/functions/_shared/types.ts';
import {
  GIFT_MESSAGE_MAX,
  recipientIssues,
  type RecipientField,
} from '../../../supabase/functions/_shared/orderModel.ts';
import { colors, fonts, palette, sticker } from '../theme';
import { countryLabel, t, tDyn, useI18n, type Key } from '../i18n';
import { issueMessage } from '../i18n/errors';
import { Chip, Field, FieldError } from './ui';

export type RecipientDraft = {
  forWhom: 'self' | 'gift';
  name: string;
  line1: string;
  line2: string;
  city: string;
  regionCode: string;
  postalCode: string;
  country: string;
  email: string;
  size: Size;
  occasion: Occasion;
  needBy: string;
  giftMessage: string;
};

export function emptyRecipient(country: string): RecipientDraft {
  return {
    forWhom: 'self',
    name: '',
    line1: '',
    line2: '',
    city: '',
    regionCode: '',
    postalCode: '',
    country,
    email: '',
    size: 'M',
    occasion: 'just_because',
    needBy: '',
    giftMessage: '',
  };
}

export type RecipientErrors = Partial<Record<RecipientField | 'email', string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** The recipient object both screens send to create-tee-order. */
export function recipientPayload(draft: RecipientDraft) {
  return { ...draft, needBy: draft.needBy.trim() || null };
}

/**
 * Runs the exact checks create-tee-order runs (shared from orderModel.ts),
 * so Pay is only offered when the server will accept the address.
 */
export function validateRecipient(
  draft: RecipientDraft,
  options: { requireEmail?: boolean } = {},
): { errors: RecipientErrors; first: { field: string; error: string } | null } {
  // The shared checks give English text. Show the same issues in the active language, by code.
  const issues: { field: string; error: string }[] = recipientIssues(recipientPayload(draft)).map((issue) => ({
    field: issue.field,
    error: issueMessage(issue.code, draft.forWhom, issue.error),
  }));
  const errors: RecipientErrors = {};
  // Guests have no account email, so we need one for the receipt and shipping updates.
  const email = draft.email.trim();
  if (options.requireEmail && !EMAIL_PATTERN.test(email)) {
    issues.unshift({ field: 'email', error: t('err.email_required') });
  } else if (email && !EMAIL_PATTERN.test(email)) {
    issues.push({ field: 'email', error: t('err.email_invalid') });
  }
  for (const issue of issues) {
    const key = issue.field as keyof RecipientErrors;
    if (!errors[key]) errors[key] = issue.error;
  }
  return { errors, first: issues[0] ?? null };
}

export function RecipientForm({
  value,
  onChange,
  errors = {},
  requireEmail = false,
}: {
  value: RecipientDraft;
  onChange: (next: RecipientDraft) => void;
  errors?: RecipientErrors;
  /** Guests have no account email. */
  requireEmail?: boolean;
}) {
  const { t } = useI18n();
  const [moreOpen, setMoreOpen] = useState(false);
  const [countriesOpen, setCountriesOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const [metric, setMetric] = useState(true);
  const [height, setHeight] = useState('');
  const [inches, setInches] = useState('');
  const [weight, setWeight] = useState('');
  const [fit, setFit] = useState<Fit>('regular');
  const [helpNote, setHelpNote] = useState<string | null>(null);
  const [helpError, setHelpError] = useState<string | null>(null);
  const patch = (part: Partial<RecipientDraft>) => onChange({ ...value, ...part });
  const countries = useMemo(() => [US_COUNTRY, ...EU_COUNTRIES], []);

  const applyHelp = () => {
    try {
      const heightCm = metric ? Number(height) : cmFromFeet(Number(height), Number(inches || 0));
      const weightKg = metric ? Number(weight) : kgFromPounds(Number(weight));
      const result = recommendSize({ heightCm, weightKg, fit });
      patch({ size: result.size });
      setHelpNote(
        t('size.note', {
          height: Math.round(heightCm),
          weight: Math.round(weightKg),
          fit: t(`size.fit.${fit}` as Key),
        }),
      );
      setHelpError(null);
    } catch (err) {
      // recommendSize only throws for numbers outside its range; its message is English.
      setHelpError(err instanceof Error ? t('size.range') : t('size.check'));
    }
  };

  const emailField = (
    <Field
      label={requireEmail ? t('form.emailRequired') : t('form.emailOptional')}
      required={requireEmail}
      error={errors.email}
      value={value.email}
      onChangeText={(email) => patch({ email })}
      keyboardType="email-address"
      autoCapitalize="none"
      autoComplete="email"
    />
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Chip label={t('form.forMe')} selected={value.forWhom === 'self'} onPress={() => patch({ forWhom: 'self', giftMessage: '' })} />
        <Chip label={t('form.gift')} selected={value.forWhom === 'gift'} onPress={() => patch({ forWhom: 'gift' })} />
      </View>
      <Text style={styles.legend}>
        <Text style={styles.required}>*</Text> {t('form.legend')}
      </Text>
      <Field
        label={value.forWhom === 'gift' ? t('form.recipientName') : t('form.yourName')}
        required
        error={errors.name}
        value={value.name}
        onChangeText={(name) => patch({ name })}
        autoCapitalize="words"
        autoComplete="name"
      />
      {requireEmail ? emailField : null}
      <Field label={t('form.street')} required error={errors.line1} value={value.line1} onChangeText={(line1) => patch({ line1 })} autoComplete="street-address" />
      <Field label={t('form.apartment')} value={value.line2} onChangeText={(line2) => patch({ line2 })} />
      <Field label={t('form.city')} required error={errors.city} value={value.city} onChangeText={(city) => patch({ city })} />
      <Field
        label={value.country === 'US' ? t('form.state') : t('form.region')}
        required={value.country === 'US'}
        error={errors.regionCode}
        value={value.regionCode}
        onChangeText={(regionCode) => patch({ regionCode })}
        autoCapitalize="characters"
        placeholder={value.country === 'US' ? 'NY' : undefined}
      />
      <Field
        label={t('form.postal')}
        required
        error={errors.postalCode}
        value={value.postalCode}
        onChangeText={(postalCode) => patch({ postalCode })}
        autoComplete="postal-code"
      />
      <Pressable onPress={() => setCountriesOpen((open) => !open)} style={styles.country}>
        <Text style={styles.countryLabel}>{t('form.shipTo')} <Text style={styles.required}>*</Text></Text>
        <Text style={styles.countryValue}>{countryLabel(value.country, countryName(value.country))}</Text>
        <Text style={styles.countryHint}>{t('form.shipHint')}</Text>
      </Pressable>
      <FieldError>{errors.country}</FieldError>
      {countriesOpen ? (
        <View style={styles.row}>
          {countries.map(([code, name]) => (
            <Chip key={code} label={countryLabel(code, name)} selected={value.country === code} onPress={() => { patch({ country: code }); setCountriesOpen(false); }} />
          ))}
        </View>
      ) : null}
      <Text style={styles.label}>{t('form.size')} <Text style={styles.required}>*</Text></Text>
      <View style={styles.row}>
        {SIZES.map((size) => (
          <Chip key={size} label={size} selected={value.size === size} onPress={() => patch({ size })} />
        ))}
      </View>
      <FieldError>{errors.size}</FieldError>
      {value.forWhom === 'gift' ? (
        <Field
          label={t('form.giftMessage')}
          required
          error={errors.giftMessage}
          value={value.giftMessage}
          onChangeText={(giftMessage) => patch({ giftMessage })}
          multiline
          maxLength={GIFT_MESSAGE_MAX}
          placeholder={t('form.giftPlaceholder')}
        />
      ) : null}
      <Pressable onPress={() => setMoreOpen((open) => !open)} accessibilityRole="button">
        <Text style={styles.link}>{moreOpen ? t('form.moreHide') : t('form.moreShow')}</Text>
      </Pressable>
      {moreOpen || errors.needBy || errors.email ? (
        <View style={styles.wrap}>
          {requireEmail ? null : emailField}
      <Pressable onPress={() => setHelp((open) => !open)}>
        <Text style={styles.link}>{help ? t('form.helpHide') : t('form.helpShow')}</Text>
      </Pressable>
      {help ? (
        <View style={styles.help}>
          <View style={styles.row}>
            <Chip label="cm / kg" selected={metric} onPress={() => setMetric(true)} />
            <Chip label="ft / lb" selected={!metric} onPress={() => setMetric(false)} />
          </View>
          <Field label={metric ? t('form.heightCm') : t('form.heightFt')} value={height} onChangeText={setHeight} keyboardType="decimal-pad" />
          {metric ? null : <Field label={t('form.inches')} value={inches} onChangeText={setInches} keyboardType="decimal-pad" />}
          <Field label={metric ? t('form.weightKg') : t('form.weightLb')} value={weight} onChangeText={setWeight} keyboardType="decimal-pad" />
          <View style={styles.row}>
            {FITS.map((item) => (
              <Chip key={item} label={tDyn('quiz.fit', item)} selected={fit === item} onPress={() => setFit(item)} />
            ))}
          </View>
          <Pressable onPress={applyHelp} style={styles.apply}>
            <Text style={styles.applyText}>{t('form.recommend')}</Text>
          </Pressable>
          {helpNote ? <Text style={styles.note}>{helpNote}</Text> : null}
          {helpError ? <Text style={styles.error}>{helpError}</Text> : null}
        </View>
      ) : null}
      <Text style={styles.label}>{t('form.occasion')}</Text>
      <View style={styles.row}>
        {OCCASIONS.map((id) => (
          <Chip
            key={id}
            label={tDyn('quiz.occasion', id)}
            selected={value.occasion === id}
            onPress={() => patch({ occasion: id })}
          />
        ))}
      </View>
      <Field label={t('form.needBy')} error={errors.needBy} value={value.needBy} onChangeText={(needBy) => patch({ needBy })} placeholder="2026-12-20" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { color: colors.text, fontSize: 13, fontFamily: fonts.bodyBold },
  country: { ...sticker(palette.white, 3, 3), borderRadius: 18, padding: 14, marginRight: 3 },
  countryLabel: { color: colors.muted, fontSize: 13, fontFamily: fonts.bodySemi },
  countryValue: { color: colors.text, fontSize: 18, fontFamily: fonts.display, marginTop: 4 },
  countryHint: { color: colors.muted, fontSize: 12, fontFamily: fonts.body, marginTop: 4 },
  legend: { color: colors.muted, fontSize: 12, fontFamily: fonts.bodySemi },
  required: { color: colors.danger, fontFamily: fonts.bodyBold },
  link: { color: colors.link, fontFamily: fonts.bodyBold, textDecorationLine: 'underline' },
  help: { ...sticker(palette.cream, 3, 3), gap: 10, padding: 12, borderRadius: 18 },
  apply: { alignSelf: 'flex-start' },
  applyText: { color: colors.link, fontFamily: fonts.bodyBold, textDecorationLine: 'underline' },
  note: { color: colors.text, lineHeight: 20, fontFamily: fonts.body },
  error: { color: colors.danger, lineHeight: 20, fontFamily: fonts.bodyBold },
});
