export type PrintAddress = {
  name: string;
  line1: string;
  line2: string | null;
  city: string;
  regionCode: string | null;
  postalCode: string;
  country: string;
  email: string | null;
};

export type PrintJob = {
  orderId: string;
  userId: string;
  currency: 'EUR' | 'USD';
  productUid: string;
  /** Printful map key, "colour|size". Gelato ignores it. */
  variantKey: string;
  printFileUrl: string;
  address: PrintAddress;
  giftMessage: string | null;
  hidePrice: boolean;
  needBy: string | null;
  retailCents: number;
};

export type PrintSubmission = {
  provider: 'gelato' | 'printful' | 'mock';
  providerOrderId: string;
  status: 'submitted_to_print';
};

export type PrintQuote = {
  amountCents: number;
  currency: 'eur' | 'usd';
  source: 'provider' | 'flat';
};

export interface PrintProvider {
  readonly name: 'gelato' | 'printful' | 'mock';
  quote(input: { country: string; productUid: string; currency: 'eur' | 'usd' }): Promise<PrintQuote>;
  createOrder(job: PrintJob): Promise<PrintSubmission>;
}
