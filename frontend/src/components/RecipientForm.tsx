import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { EU_COUNTRIES, US_COUNTRY, countryName } from '../../../supabase/functions/_shared/regions.ts';
import { cmFromFeet, kgFromPounds, recommendSize } from '../../../supabase/functions/_shared/sizing.ts';
import type { Fit, Occasion, Size } from '../../../supabase/functions/_shared/types.ts';
import { FITS, OCCASIONS, SIZES } from '../../../supabase/functions/_shared/types.ts';
import { OCCASION_OPTIONS } from '../../../supabase/functions/_shared/quiz.ts';
import {
  GIFT_MESSAGE_MAX,
  recipientIssues,
  type RecipientField,
} from '../../../supabase/functions/_shared/orderModel.ts';
import { colors, fonts, palette, sticker } from '../theme';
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
  const issues: { field: string; error: string }[] = [...recipientIssues(recipientPayload(draft))];
  const errors: RecipientErrors = {};
  // Guests have no account email, so we need one for the receipt and shipping updates.
  const email = draft.email.trim();
  if (options.requireEmail && !EMAIL_PATTERN.test(email)) {
    issues.unshift({ field: 'email', error: 'Add your email for the receipt and shipping updates.' });
  } else if (email && !EMAIL_PATTERN.test(email)) {
    issues.push({ field: 'email', error: 'That email does not look right.' });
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
      setHelpNote(result.note);
      setHelpError(null);
    } catch (err) {
      setHelpError(err instanceof Error ? err.message : 'Check the height and weight.');
    }
  };

  const emailField = (
    <Field
      label={requireEmail ? 'Your email (receipt and shipping updates)' : 'Email for shipping updates, optional'}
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
        <Chip label="For me" selected={value.forWhom === 'self'} onPress={() => patch({ forWhom: 'self', giftMessage: '' })} />
        <Chip label="A gift" selected={value.forWhom === 'gift'} onPress={() => patch({ forWhom: 'gift' })} />
      </View>
      <Text style={styles.legend}>
        <Text style={styles.required}>*</Text> Required
      </Text>
      <Field
        label={value.forWhom === 'gift' ? 'Recipient name' : 'Your name'}
        required
        error={errors.name}
        value={value.name}
        onChangeText={(name) => patch({ name })}
        autoCapitalize="words"
        autoComplete="name"
      />
      {requireEmail ? emailField : null}
      <Field label="Street" required error={errors.line1} value={value.line1} onChangeText={(line1) => patch({ line1 })} autoComplete="street-address" />
      <Field label="Apartment, optional" value={value.line2} onChangeText={(line2) => patch({ line2 })} />
      <Field label="City" required error={errors.city} value={value.city} onChangeText={(city) => patch({ city })} />
      <Field
        label={value.country === 'US' ? 'State' : 'Region, optional'}
        required={value.country === 'US'}
        error={errors.regionCode}
        value={value.regionCode}
        onChangeText={(regionCode) => patch({ regionCode })}
        autoCapitalize="characters"
        placeholder={value.country === 'US' ? 'NY' : undefined}
      />
      <Field
        label="Postal code"
        required
        error={errors.postalCode}
        value={value.postalCode}
        onChangeText={(postalCode) => patch({ postalCode })}
        autoComplete="postal-code"
      />
      <Pressable onPress={() => setCountriesOpen((open) => !open)} style={styles.country}>
        <Text style={styles.countryLabel}>Ship to <Text style={styles.required}>*</Text></Text>
        <Text style={styles.countryValue}>{countryName(value.country) ?? value.country}</Text>
        <Text style={styles.countryHint}>We ship to the EU and the United States. Tap to change.</Text>
      </Pressable>
      <FieldError>{errors.country}</FieldError>
      {countriesOpen ? (
        <View style={styles.row}>
          {countries.map(([code, name]) => (
            <Chip key={code} label={name} selected={value.country === code} onPress={() => { patch({ country: code }); setCountriesOpen(false); }} />
          ))}
        </View>
      ) : null}
      <Text style={styles.label}>Size <Text style={styles.required}>*</Text></Text>
      <View style={styles.row}>
        {SIZES.map((size) => (
          <Chip key={size} label={size} selected={value.size === size} onPress={() => patch({ size })} />
        ))}
      </View>
      <FieldError>{errors.size}</FieldError>
      {value.forWhom === 'gift' ? (
        <Field
          label="Gift message (in the box, no price)"
          required
          error={errors.giftMessage}
          value={value.giftMessage}
          onChangeText={(giftMessage) => patch({ giftMessage })}
          multiline
          maxLength={GIFT_MESSAGE_MAX}
          placeholder="Happy birthday! Thought of you."
        />
      ) : null}
      <Pressable onPress={() => setMoreOpen((open) => !open)} accessibilityRole="button">
        <Text style={styles.link}>{moreOpen ? 'Hide extra options' : 'Extra options: size help, occasion, need-by date, email'}</Text>
      </Pressable>
      {moreOpen || errors.needBy || errors.email ? (
        <View style={styles.wrap}>
          {requireEmail ? null : emailField}
      <Pressable onPress={() => setHelp((open) => !open)}>
        <Text style={styles.link}>{help ? 'Hide size help' : 'Help me pick a size'}</Text>
      </Pressable>
      {help ? (
        <View style={styles.help}>
          <View style={styles.row}>
            <Chip label="cm / kg" selected={metric} onPress={() => setMetric(true)} />
            <Chip label="ft / lb" selected={!metric} onPress={() => setMetric(false)} />
          </View>
          <Field label={metric ? 'Height (cm)' : 'Height (feet)'} value={height} onChangeText={setHeight} keyboardType="decimal-pad" />
          {metric ? null : <Field label="Inches" value={inches} onChangeText={setInches} keyboardType="decimal-pad" />}
          <Field label={metric ? 'Weight (kg)' : 'Weight (lb)'} value={weight} onChangeText={setWeight} keyboardType="decimal-pad" />
          <View style={styles.row}>
            {FITS.map((item) => (
              <Chip key={item} label={item} selected={fit === item} onPress={() => setFit(item)} />
            ))}
          </View>
          <Pressable onPress={applyHelp} style={styles.apply}>
            <Text style={styles.applyText}>Recommend a size</Text>
          </Pressable>
          {helpNote ? <Text style={styles.note}>{helpNote}</Text> : null}
          {helpError ? <Text style={styles.error}>{helpError}</Text> : null}
        </View>
      ) : null}
      <Text style={styles.label}>Occasion</Text>
      <View style={styles.row}>
        {OCCASIONS.map((id) => (
          <Chip
            key={id}
            label={OCCASION_OPTIONS.find((option) => option.id === id)?.label ?? id}
            selected={value.occasion === id}
            onPress={() => patch({ occasion: id })}
          />
        ))}
      </View>
      <Field label="Need it by (YYYY-MM-DD), optional" error={errors.needBy} value={value.needBy} onChangeText={(needBy) => patch({ needBy })} placeholder="2026-12-20" />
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
