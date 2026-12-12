import { FLAT_SHIPPING } from '../pricing.ts';
import type { PrintJob, PrintProvider, PrintQuote, PrintSubmission } from './types.ts';

export class MockPrintProvider implements PrintProvider {
  readonly name = 'mock' as const;

  quote(input: { currency: 'eur' | 'usd' }): Promise<PrintQuote> {
    return Promise.resolve({
      amountCents: FLAT_SHIPPING[input.currency],
      currency: input.currency,
      source: 'flat',
    });
  }

  createOrder(job: PrintJob): Promise<PrintSubmission> {
    return Promise.resolve({
      provider: 'mock',
      providerOrderId: `mock_${job.orderId}`,
      status: 'submitted_to_print',
    });
  }
}
