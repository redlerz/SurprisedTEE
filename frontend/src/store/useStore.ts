import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, Size } from '../types';

interface AppState {
  user: User | null;
  selectedSize: Size;
  onboardingViewCount: number;
  setUser: (user: User | null) => void;
  setSelectedSize: (size: Size) => void;
  incrementOnboardingCount: () => void;
  resetOnboarding: () => void;
  shouldShowOnboarding: () => boolean;
  clearUser: () => void;
  loadUserFromStorage: () => Promise<void>;
}

// Show onboarding on first 2 app launches
const MAX_ONBOARDING_VIEWS = 2;

export const useStore = create<AppState>((set, get) => ({
  user: null,
  selectedSize: 'L',
  onboardingViewCount: 0,
  
  setUser: (user) => {
    set({ user });
    if (user) {
      AsyncStorage.setItem('user', JSON.stringify(user));
    }
  },
  
  setSelectedSize: (size) => set({ selectedSize: size }),
  
  incrementOnboardingCount: () => {
    const newCount = get().onboardingViewCount + 1;
    set({ onboardingViewCount: newCount });
    AsyncStorage.setItem('onboardingViewCount', JSON.stringify(newCount));
  },
  
  resetOnboarding: () => {
    set({ onboardingViewCount: 0 });
    AsyncStorage.setItem('onboardingViewCount', '0');
  },
  
  shouldShowOnboarding: () => {
    return get().onboardingViewCount < MAX_ONBOARDING_VIEWS;
  },
  
  clearUser: () => {
    set({ user: null });
    AsyncStorage.removeItem('user');
  },
  
  loadUserFromStorage: async () => {
    try {
      const [userJson, countJson] = await Promise.all([
        AsyncStorage.getItem('user'),
        AsyncStorage.getItem('onboardingViewCount'),
      ]);
      
      if (userJson) {
        set({ user: JSON.parse(userJson) });
      }
      
      if (countJson) {
        set({ onboardingViewCount: JSON.parse(countJson) });
      }
    } catch (error) {
      console.error('Error loading from storage:', error);
    }
  },
}));
