import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, Size } from '../types';

interface AppState {
  user: User | null;
  selectedSize: Size;
  hasSeenOnboarding: boolean;
  setUser: (user: User | null) => void;
  setSelectedSize: (size: Size) => void;
  setHasSeenOnboarding: (seen: boolean) => void;
  clearUser: () => void;
  loadUserFromStorage: () => Promise<void>;
}

export const useStore = create<AppState>((set) => ({
  user: null,
  selectedSize: 'L',
  hasSeenOnboarding: false,
  
  setUser: (user) => {
    set({ user });
    if (user) {
      AsyncStorage.setItem('user', JSON.stringify(user));
    }
  },
  
  setSelectedSize: (size) => set({ selectedSize: size }),
  
  setHasSeenOnboarding: (seen) => {
    set({ hasSeenOnboarding: seen });
    AsyncStorage.setItem('hasSeenOnboarding', JSON.stringify(seen));
  },
  
  clearUser: () => {
    set({ user: null });
    AsyncStorage.removeItem('user');
  },
  
  loadUserFromStorage: async () => {
    try {
      const [userJson, onboardingJson] = await Promise.all([
        AsyncStorage.getItem('user'),
        AsyncStorage.getItem('hasSeenOnboarding'),
      ]);
      
      if (userJson) {
        set({ user: JSON.parse(userJson) });
      }
      
      if (onboardingJson) {
        set({ hasSeenOnboarding: JSON.parse(onboardingJson) });
      }
    } catch (error) {
      console.error('Error loading from storage:', error);
    }
  },
}));
