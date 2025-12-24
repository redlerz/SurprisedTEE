import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, Subscription, GiftCard, Size } from '../types';

interface AppState {
  user: User | null;
  subscriptions: Subscription[];
  selectedSize: Size;
  isLoading: boolean;
  
  setUser: (user: User | null) => void;
  setSubscriptions: (subs: Subscription[]) => void;
  setSelectedSize: (size: Size) => void;
  setLoading: (loading: boolean) => void;
  loadUserFromStorage: () => Promise<void>;
  saveUserToStorage: (user: User) => Promise<void>;
  clearUser: () => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
  user: null,
  subscriptions: [],
  selectedSize: 'M',
  isLoading: false,

  setUser: (user) => set({ user }),
  setSubscriptions: (subscriptions) => set({ subscriptions }),
  setSelectedSize: (selectedSize) => set({ selectedSize }),
  setLoading: (isLoading) => set({ isLoading }),

  loadUserFromStorage: async () => {
    try {
      const userData = await AsyncStorage.getItem('tee_surprise_user');
      if (userData) {
        set({ user: JSON.parse(userData) });
      }
    } catch (error) {
      console.error('Error loading user from storage:', error);
    }
  },

  saveUserToStorage: async (user) => {
    try {
      await AsyncStorage.setItem('tee_surprise_user', JSON.stringify(user));
      set({ user });
    } catch (error) {
      console.error('Error saving user to storage:', error);
    }
  },

  clearUser: async () => {
    try {
      await AsyncStorage.removeItem('tee_surprise_user');
      set({ user: null, subscriptions: [] });
    } catch (error) {
      console.error('Error clearing user:', error);
    }
  },
}));
