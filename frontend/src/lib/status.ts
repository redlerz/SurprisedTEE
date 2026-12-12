import type { OrderStatus } from '../../../supabase/functions/_shared/types.ts';
import { t, type Key } from '../i18n';

export const STATUS_FLOW: OrderStatus[] = [
  'pending_payment',
  'paid',
  'submitted_to_print',
  'in_production',
  'shipped',
  'delivered',
];

export function statusLabel(status: OrderStatus): string {
  return t(`status.${status}` as Key);
}
