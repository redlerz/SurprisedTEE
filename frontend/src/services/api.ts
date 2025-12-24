import Constants from 'expo-constants';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8001';

class ApiService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = `${API_URL}/api`;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    console.log('API Request:', url);
    
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // Plans
  async getSubscriptionPlans() {
    return this.request<{ plans: Record<string, any> }>('/plans/subscription');
  }

  async getGiftPlans() {
    return this.request<{ plans: Record<string, any> }>('/plans/gift');
  }

  async getSizes() {
    return this.request<{ sizes: string[] }>('/sizes');
  }

  // Users
  async createUser(userData: any) {
    return this.request('/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async getUser(userId: string) {
    return this.request(`/users/${userId}`);
  }

  async updateUser(userId: string, userData: any) {
    return this.request(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  }

  // Subscriptions
  async createSubscription(subData: any) {
    return this.request('/subscriptions', {
      method: 'POST',
      body: JSON.stringify(subData),
    });
  }

  async getUserSubscriptions(userId: string) {
    return this.request(`/subscriptions/user/${userId}`);
  }

  async updateSubscriptionStatus(subId: string, status: string) {
    return this.request(`/subscriptions/${subId}/status?status=${status}`, {
      method: 'PUT',
    });
  }

  // Gift Cards
  async createGiftCard(giftData: any) {
    return this.request('/gift-cards', {
      method: 'POST',
      body: JSON.stringify(giftData),
    });
  }

  async getGiftCard(code: string) {
    return this.request(`/gift-cards/${code}`);
  }

  async redeemGiftCard(code: string, userId: string) {
    return this.request(`/gift-cards/redeem?code=${code}&user_id=${userId}`, {
      method: 'POST',
    });
  }

  // Orders
  async getUserOrders(userId: string) {
    return this.request(`/orders/user/${userId}`);
  }

  // Payments
  async createPaymentIntent(amount: number, description?: string) {
    return this.request<{ client_secret: string; payment_intent_id: string }>(
      '/create-payment-intent',
      {
        method: 'POST',
        body: JSON.stringify({ amount, currency: 'usd', description }),
      }
    );
  }

  async createPaymentSheet(amount: number, customerEmail: string, description?: string) {
    return this.request<{ 
      payment_intent: string; 
      ephemeral_key: string; 
      customer: string;
      publishable_key: string;
    }>(
      '/create-payment-sheet',
      {
        method: 'POST',
        body: JSON.stringify({ 
          amount, 
          currency: 'usd', 
          customer_email: customerEmail,
          description 
        }),
      }
    );
  }
}

export const api = new ApiService();
