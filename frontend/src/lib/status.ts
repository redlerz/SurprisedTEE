import type { OrderStatus } from '../../../supabase/functions/_shared/types.ts';

export const STATUS_FLOW: OrderStatus[] = [
  'pending_payment',
  'paid',
  'submitted_to_print',
  'in_production',
  'shipped',
  'delivered',
];

const LABELS: Record<OrderStatus, string> = {
  pending_payment: 'Waiting for payment',
  paid: 'Paid, sending to print',
  submitted_to_print: 'Sent to the printer',
  in_production: 'In production',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  failed: 'Could not be printed',
};

export function statusLabel(status: OrderStatus): string {
  return LABELS[status];
}
