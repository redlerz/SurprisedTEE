import * as WebBrowser from 'expo-web-browser';
import { t } from '../i18n';
import { ApiError, confirmMock, createOrder, getOrder, startCheckout } from './api';
import { sessionChanged, stripeFailure } from './checkoutFlow';
import { supabase } from './supabase';
import type { PublicOrder } from '../../../supabase/functions/_shared/orderModel.ts';

async function currentUserId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function payFor(body: unknown): Promise<PublicOrder> {
  const startedAs = await currentUserId();
  const created = await createOrder(body);
  const checkout = await startCheckout(created.id);
  if (checkout.mode === 'stripe' && checkout.url) {
    // The order belongs to the user who created it. If the shopper signed in as someone else meanwhile
    // (guest to Google), they could pay for an order they can no longer read or see confirmed. Stop before Stripe.
    if (sessionChanged(startedAs, await currentUserId())) {
      throw new ApiError(t('checkout.sessionChanged'), { fn: 'stripe_checkout', code: 'session_changed', detail: 'before_browser' });
    }
    const result = await WebBrowser.openAuthSessionAsync(checkout.url, 'surprisetee://checkout');
    const switched = sessionChanged(startedAs, await currentUserId());
    let lastStatus: string | null = null;
    let polls = 0;
    // With another user signed in the order is invisible (row security), so polling can only fail slowly.
    for (let attempt = 0; attempt < 6 && !switched; attempt += 1) {
      polls += 1;
      const latest = await getOrder(created.id);
      lastStatus = latest?.status ?? null;
      if (latest && latest.status !== 'pending_payment') return latest;
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    if (result.type !== 'success' || switched) {
      const failure = stripeFailure({ resultType: result.type, sessionSwitched: switched, lastStatus, polls });
      const message = failure.code === 'session_changed' ? t('checkout.sessionChanged') : t('checkout.paymentNotCompleted');
      throw new ApiError(message, { fn: 'stripe_checkout', code: failure.code, detail: failure.detail });
    }
    return (await getOrder(created.id)) ?? checkout.order;
  }
  return confirmMock(created.id);
}
