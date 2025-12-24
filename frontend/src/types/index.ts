export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  preferred_size?: string;
  created_at?: string;
}

export interface SubscriptionPlan {
  name: string;
  tees_per_month: number;
  price: number;
  description: string;
}

export interface GiftPlan {
  name: string;
  months: number;
  tees_total: number;
  price: number;
  description: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan_name: string;
  tees_per_month: number;
  size: string;
  price_monthly: number;
  status: string;
  stripe_subscription_id?: string;
  created_at: string;
  next_delivery?: string;
}

export interface GiftCard {
  id: string;
  code: string;
  plan_type: string;
  months: number;
  price: number;
  recipient_name?: string;
  recipient_email?: string;
  sender_name?: string;
  message?: string;
  size: string;
  purchased_at: string;
  redeemed: boolean;
}

export interface Order {
  id: string;
  user_id: string;
  subscription_id?: string;
  gift_card_id?: string;
  size: string;
  month_number: number;
  status: string;
  tracking_number?: string;
  created_at: string;
}

export type Size = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'XXXL';
