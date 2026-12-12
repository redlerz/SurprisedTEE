import { FLAT_SHIPPING } from '../pricing.ts';
import { toGelatoOrderBody } from './payloads.ts';
import type { PrintJob, PrintProvider, PrintQuote, PrintSubmission } from './types.ts';

const GELATO_ORDERS = 'https://order.gelatoapis.com/v4/orders';

export class GelatoProvider implements PrintProvider {
  readonly name = 'gelato' as const;
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;
  private readonly orderType: 'order' | 'draft';

  constructor(apiKey: string, fetchImpl: typeof fetch = fetch, orderType: 'order' | 'draft' = 'order') {
    this.apiKey = apiKey;
    this.fetchImpl = fetchImpl;
    this.orderType = orderType;
  }

  async quote(input: { country: string; productUid: string; currency: 'eur' | 'usd' }): Promise<PrintQuote> {
    try {
      const response = await this.fetchImpl(`${GELATO_ORDERS}:quote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': this.apiKey,
        },
        body: JSON.stringify({
          orderReferenceId: `quote-${Date.now()}`,
          customerReferenceId: 'quote',
          currency: input.currency.toUpperCase(),
          allowMultipleQuotes: false,
          products: [{ itemReferenceId: 'tee', productUid: input.productUid, quantity: 1, files: [] }],
          recipient: { country: input.country },
        }),
      });
      if (!response.ok) throw new Error(`Gelato quote ${response.status}`);
      const payload = (await response.json()) as { quotes?: Array<{ price?: number; shipmentMethods?: Array<{ price?: number }> }> };
      const raw = payload.quotes?.[0]?.shipmentMethods?.[0]?.price ?? payload.quotes?.[0]?.price;
      if (typeof raw !== 'number') throw new Error('Gelato quote had no price');
      return { amountCents: Math.round(raw * 100), currency: input.currency, source: 'provider' };
    } catch {
      return { amountCents: FLAT_SHIPPING[input.currency], currency: input.currency, source: 'flat' };
    }
  }

  async createOrder(job: PrintJob): Promise<PrintSubmission> {
    const response = await this.fetchImpl(GELATO_ORDERS, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': this.apiKey,
      },
      body: JSON.stringify({ ...toGelatoOrderBody(job), orderType: this.orderType }),
    });
    const payload = (await response.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!response.ok || !payload.id) {
      throw new Error(payload.message || `Gelato order failed (${response.status}).`);
    }
    return { provider: 'gelato', providerOrderId: payload.id, status: 'submitted_to_print' };
  }
}
