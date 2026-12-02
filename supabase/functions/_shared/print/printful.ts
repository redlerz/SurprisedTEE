import type { PrintJob, PrintProvider, PrintQuote, PrintSubmission } from './types.ts';
import { toPrintfulOrderBody } from './payloads.ts';
import { FLAT_SHIPPING } from '../pricing.ts';

/**
 * Swap-in adapter. Selected when PRINT_PROVIDER=printful and PRINTFUL_API_KEY is set.
 * Variant ids come from PRINTFUL_VARIANT_IDS, a JSON object keyed "colour|size".
 */
export class PrintfulProvider implements PrintProvider {
  readonly name = 'printful' as const;
  private readonly apiKey: string;
  private readonly variantIds: Record<string, number>;
  private readonly fetchImpl: typeof fetch;

  constructor(apiKey: string, variantIds: Record<string, number>, fetchImpl: typeof fetch = fetch) {
    this.apiKey = apiKey;
    this.variantIds = variantIds;
    this.fetchImpl = fetchImpl;
  }

  quote(input: { currency: 'eur' | 'usd' }): Promise<PrintQuote> {
    return Promise.resolve({
      amountCents: FLAT_SHIPPING[input.currency],
      currency: input.currency,
      source: 'flat',
    });
  }

  async createOrder(job: PrintJob): Promise<PrintSubmission> {
    const variantId = this.variantIds[job.variantKey];
    if (!variantId) {
      throw new Error(`No Printful variant id configured for ${job.variantKey}. Set PRINTFUL_VARIANT_IDS.`);
    }
    const response = await this.fetchImpl('https://api.printful.com/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(toPrintfulOrderBody(job, variantId)),
    });
    const payload = (await response.json().catch(() => ({}))) as { result?: { id?: number }; error?: { message?: string } };
    if (!response.ok || !payload.result?.id) {
      throw new Error(payload.error?.message || `Printful order failed (${response.status}).`);
    }
    return { provider: 'printful', providerOrderId: String(payload.result.id), status: 'submitted_to_print' };
  }
}
