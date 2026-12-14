import type { PublicOrder } from '../../../supabase/functions/_shared/orderModel.ts';
import { track } from './analytics';
import { isPaidStatus } from './checkoutFlow';

/**
 * Reports a confirmed payment. order_paid fires only when the server says the order is paid
 * (the Stripe webhook set the status), never just because the Stripe tab closed.
 * order_completed is the older name for the same moment and stays so existing charts keep working.
 */
export function trackOrderOutcome(
  order: Pick<PublicOrder, 'status'>,
  context: { amount: number; currency: string; mode: 'surprise' | 'custom'; isGift: boolean; isGuest: boolean },
): boolean {
  if (!isPaidStatus(order.status)) return false;
  const props = {
    amount: context.amount,
    currency: context.currency,
    mode: context.mode,
    is_gift: context.isGift,
    is_guest: context.isGuest,
  };
  track('order_paid', { ...props, status: order.status });
  track('order_completed', props);
  return true;
}
