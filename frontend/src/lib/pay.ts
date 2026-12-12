import * as WebBrowser from 'expo-web-browser';
import { t } from '../i18n';
import { ApiError, confirmMock, createOrder, getOrder, startCheckout } from './api';
import type { PublicOrder } from '../../../supabase/functions/_shared/orderModel.ts';

export async function payFor(body: unknown): Promise<PublicOrder> {
  const created = await createOrder(body);
  const checkout = await startCheckout(created.id);
  if (checkout.mode === 'stripe' && checkout.url) {
    const result = await WebBrowser.openAuthSessionAsync(checkout.url, 'surprisetee://checkout');
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const latest = await getOrder(created.id);
      if (latest && latest.status !== 'pending_payment') return latest;
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    if (result.type !== 'success') throw new ApiError(t('checkout.paymentNotCompleted'), { fn: 'stripe_checkout', code: 'payment_not_completed' });
    return (await getOrder(created.id)) ?? checkout.order;
  }
  return confirmMock(created.id);
}
