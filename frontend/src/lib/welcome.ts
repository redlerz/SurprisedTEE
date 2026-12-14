import AsyncStorage from '@react-native-async-storage/async-storage';

/** Kept apart from st:quiz so the quiz logic is untouched. */
export const WELCOME_KEY = 'st:welcome.v1';

/**
 * Has the intro been seen? Fails open: if storage can't be read, treat it as seen so a
 * storage problem can never trap anyone behind the intro.
 */
export async function readWelcomeSeen(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(WELCOME_KEY)) === '1';
  } catch {
    return true;
  }
}

export async function markWelcomeSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(WELCOME_KEY, '1');
  } catch {
    // The intro may show once more next launch. Never block on it.
  }
}
