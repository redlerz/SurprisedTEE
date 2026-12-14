/**
 * Pure helpers for the checkout flow (no React Native imports, so they run under node --test).
 * See tests/checkout-flow.test.ts.
 */

type Prop = string | number | boolean | null;
export type EventProps = Record<string, Prop>;

/** Order statuses that mean the payment went through (set by the Stripe webhook). */
const PAID_STATUSES = ['paid', 'submitted_to_print', 'in_production', 'shipped', 'delivered'] as const;

export function isPaidStatus(status: string | null | undefined): boolean {
  return PAID_STATUSES.includes(status as (typeof PAID_STATUSES)[number]);
}

/**
 * True when the signed-in user changed between two reads (e.g. a guest tapped "Continue with Google"
 * while paying). The order belongs to the first user and RLS hides it from the second one.
 */
export function sessionChanged(before: string | null | undefined, after: string | null | undefined): boolean {
  return Boolean(before) && Boolean(after) && before !== after;
}

/** An artwork file uploaded under another user id is rejected by create-tee-order, so it must be uploaded again. */
export function artworkOwnedBy(path: string | null | undefined, userId: string): boolean {
  return typeof path === 'string' && path.startsWith(userId + '/') && !path.includes('..');
}

/** Why the Stripe step did not end in a paid order. A closed browser tab is not a payment error. */
export function stripeFailure(input: {
  resultType: string;
  sessionSwitched: boolean;
  lastStatus: string | null;
  polls: number;
}): { code: 'session_changed' | 'payment_not_completed'; detail: string } {
  const detail = 'browser=' + input.resultType + ';order=' + (input.lastStatus ?? 'unreadable') + ';polls=' + input.polls;
  return { code: input.sessionSwitched ? 'session_changed' : 'payment_not_completed', detail };
}

/** Raw reason for a rejected artwork file, from the shared English validator message. */
export function artworkReason(message: string | undefined): string {
  if (!message) return 'unknown';
  if (message === 'The file is empty.') return 'empty';
  if (message === 'Keep the file under 15 MB.') return 'too_big';
  if (message === 'This SVG looks too small to be a print.') return 'svg_small';
  if (/^This image is \d+×\d+px/.test(message)) return 'low_res';
  return 'other';
}

/** Properties for photo_upload_result. Sizes only, never the file name, path or content. */
export function photoResultProps(input: {
  stage: 'pick' | 'upload';
  ok: boolean;
  reason?: string | null;
  kind: string;
  width?: number | null;
  height?: number | null;
  bytes?: number | null;
  edited?: boolean;
}): EventProps {
  return {
    stage: input.stage,
    success: input.ok,
    reason: input.ok ? null : input.reason ?? 'unknown',
    kind: input.kind,
    width: input.width ?? null,
    height: input.height ?? null,
    megabytes: typeof input.bytes === 'number' ? Math.round((input.bytes / 1048576) * 10) / 10 : null,
    edited: input.edited ?? false,
  };
}

/** Shortens an error message for analytics. Messages here come from our own code or Supabase, not from the shopper. */
export function shortMessage(message: unknown): string | null {
  return typeof message === 'string' && message ? message.replace(/\s+/g, ' ').slice(0, 100) : null;
}

/** Properties for checkout_failed, from a failure reason plus the raw error details. */
export function failureProps(input: {
  status: number | null;
  reason: string;
  step: string;
  detail?: string | null;
  errorName?: string | null;
  rawCode?: string | null;
  message?: unknown;
}): EventProps {
  return {
    status: input.status,
    reason: input.reason,
    step: input.step,
    detail: input.detail ?? null,
    error_name: input.errorName ?? null,
    raw_code: input.rawCode ?? null,
    error_message: shortMessage(input.message),
  };
}
