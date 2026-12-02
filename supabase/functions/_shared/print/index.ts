import { GelatoProvider } from './gelato.ts';
import { MockPrintProvider } from './mock.ts';
import { PrintfulProvider } from './printful.ts';
import type { PrintProvider } from './types.ts';

export type ProviderEnv = {
  PRINT_PROVIDER?: string;
  GELATO_API_KEY?: string;
  PRINTFUL_API_KEY?: string;
  PRINTFUL_VARIANT_IDS?: string;
};

export function createPrintProvider(env: ProviderEnv, fetchImpl: typeof fetch = fetch): PrintProvider {
  const choice = (env.PRINT_PROVIDER ?? '').toLowerCase();
  if (choice === 'printful') {
    if (!env.PRINTFUL_API_KEY) return new MockPrintProvider();
    let variants: Record<string, number> = {};
    try {
      variants = env.PRINTFUL_VARIANT_IDS ? (JSON.parse(env.PRINTFUL_VARIANT_IDS) as Record<string, number>) : {};
    } catch {
      variants = {};
    }
    return new PrintfulProvider(env.PRINTFUL_API_KEY, variants, fetchImpl);
  }
  if (choice === 'mock' || !env.GELATO_API_KEY) return new MockPrintProvider();
  if (choice === 'gelato' || choice === '') return new GelatoProvider(env.GELATO_API_KEY, fetchImpl);
  return new GelatoProvider(env.GELATO_API_KEY, fetchImpl);
}
