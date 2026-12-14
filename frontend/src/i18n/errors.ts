import { GIFT_MESSAGE_MAX } from '../../../supabase/functions/_shared/orderModel.ts';
import {
  MIN_SHORT_SIDE_PX,
  SMALL_IMAGE_WARNING,
  imagePlacement,
  inchesToCm,
  validateArtwork,
  type ArtworkCheckInput,
} from '../../../supabase/functions/_shared/artwork.ts';
import { en } from './en';
import { t, type Key } from './index';

/** Server messages that come without a code, matched by their exact English text. */
const SERVER_TEXT: Record<string, Key> = {
  'Sign in to pay.': 'err.signInToPay',
  'Sign in to place an order.': 'err.not_signed_in',
  'Order not found.': 'err.orderNotFound',
  'Missing order.': 'err.missing_order',
  'This order is no longer waiting for payment.': 'err.noLongerWaiting',
  'Sandbox checkout is turned off.': 'err.sandboxOff',
  'Sign in to delete your account.': 'err.signInToDelete',
  'Checkout failed.': 'err.checkoutFailed',
  'Stripe could not start checkout.': 'err.stripeFailed',
  'Could not delete the account.': 'profile.deleteFailed',
  'Supabase is not configured.': 'err.notConfigured',
};

/** Message for a validation code. forWhom picks the self or gift wording for the name. */
export function issueMessage(code: string, forWhom?: string, fallback?: string): string {
  if (code === 'name_required') return t(forWhom === 'gift' ? 'err.name_required_gift' : 'err.name_required');
  const key = `err.${code}`;
  if (key in en) return t(key as Key, { max: GIFT_MESSAGE_MAX });
  return fallback ?? code;
}

/**
 * Turns the {error, code, field} body from an edge function into a message in the active language.
 * Known codes and known plain messages are translated; anything else keeps the server's text.
 */
export function serverMessage(payload: { error?: unknown; code?: unknown } | null, status: number | null): string {
  const text = typeof payload?.error === 'string' && payload.error ? payload.error : null;
  const code = typeof payload?.code === 'string' ? payload.code : null;
  if (code && `err.${code}` in en) {
    return issueMessage(code, text && /recipient/i.test(text) ? 'gift' : 'self', text ?? undefined);
  }
  if (text && SERVER_TEXT[text]) return t(SERVER_TEXT[text]);
  if (text) return text;
  return status ? t('err.http', { status }) : t('err.network_error');
}

/** Supabase auth messages that people actually hit. Anything else keeps its original text. */
export function authMessage(message: string): string {
  const text = message.toLowerCase();
  if (text.includes('invalid login credentials')) return t('err.invalidCredentials');
  if (text.includes('already registered') || text.includes('already been registered')) return t('err.alreadyRegistered');
  if (text.includes('email not confirmed')) return t('err.emailNotConfirmed');
  if (text.includes('at least') && text.includes('characters')) return t('err.passwordShort');
  return message;
}

/** Same checks as the shared validateArtwork, with messages in the active language. A small image is a note, not an error. */
export function checkArtwork(input: ArtworkCheckInput): { ok: boolean; errors: string[]; warnings: string[] } {
  const check = validateArtwork(input);
  const local = (message: string): string => {
    if (message === 'The file is empty.') return t('artwork.empty');
    if (message === 'Keep the file under 15 MB.') return t('artwork.tooBig');
    if (message === 'This SVG looks too small to be a print.') return t('artwork.svgSmall');
    const size = /^This image is (\d+)×(\d+)px/.exec(message);
    if (size) return t('artwork.lowRes', { w: size[1], h: size[2], min: MIN_SHORT_SIDE_PX });
    if (message.startsWith(SMALL_IMAGE_WARNING) && input.width && input.height) {
      const placement = imagePlacement(input.width, input.height);
      const inch = (value: number) => String(Math.round(value * 10) / 10);
      return t('artwork.small', {
        cmW: inchesToCm(placement.printWidthIn),
        cmH: inchesToCm(placement.printHeightIn),
        inW: inch(placement.printWidthIn),
        inH: inch(placement.printHeightIn),
      });
    }
    return message;
  };
  return { ok: check.ok, errors: check.errors.map(local), warnings: check.warnings.map(local) };
}
