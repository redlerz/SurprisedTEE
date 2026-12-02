import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { buildStyleProfile } from '../../../supabase/functions/_shared/quiz.ts';
import type { QuizAnswers, StyleProfile } from '../../../supabase/functions/_shared/types.ts';

const KEY = 'st:quiz';

type Persisted = { quizSeen: boolean; answers: Partial<QuizAnswers>; profile: StyleProfile | null };

type Store = Persisted & {
  ready: boolean;
  hydrate: () => Promise<void>;
  setAnswers: (patch: Partial<QuizAnswers>) => void;
  finishQuiz: () => StyleProfile | null;
  adoptProfile: (profile: StyleProfile) => Promise<void>;
  markQuizSeen: () => Promise<void>;
  resetQuiz: () => Promise<void>;
};

async function persist(state: Persisted) {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}

export const useStore = create<Store>((set, get) => ({
  ready: false,
  quizSeen: false,
  answers: {},
  profile: null,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Persisted;
        set({ ...saved, ready: true });
        return;
      }
    } catch {
      // Ignore a corrupt local quiz and start again.
    }
    set({ ready: true });
  },

  setAnswers: (patch) => {
    const answers = { ...get().answers, ...patch };
    set({ answers });
    void persist({ quizSeen: get().quizSeen, answers, profile: get().profile });
  },

  finishQuiz: () => {
    const answers = get().answers;
    if (
      !answers.colours?.length ||
      !answers.vibe ||
      !answers.avoid ||
      !answers.occasion ||
      !answers.boldness ||
      !answers.fit
    ) {
      return null;
    }
    const profile = buildStyleProfile(answers as QuizAnswers);
    set({ profile, quizSeen: true });
    void persist({ quizSeen: true, answers, profile });
    return profile;
  },

  adoptProfile: async (profile) => {
    set({ profile, quizSeen: true, answers: profile });
    await persist({ quizSeen: true, answers: profile, profile });
  },

  markQuizSeen: async () => {
    set({ quizSeen: true });
    await persist({ quizSeen: true, answers: get().answers, profile: get().profile });
  },

  resetQuiz: async () => {
    set({ answers: {}, profile: null });
    await persist({ quizSeen: true, answers: {}, profile: null });
  },
}));
