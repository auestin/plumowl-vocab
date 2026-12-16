import { SEED_WORDS } from '../data/seedWords';
import {
  GERMAN_LEVELS,
  TOEIC_LEVELS,
  type AppSettings,
  type LangCode,
  type StudyProfile,
  type VocabWord,
} from '../types';
import { getTodayKey } from '../utils/srs';

const KEYS = {
  WORDS: 'plumowl_words_v1',
  SETTINGS: 'plumowl_settings_v1',
  PROFILE: 'plumowl_profile_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  activeLang: 'en',
  toeicLevel: '700',
  germanLevel: 'A2',
  dailyNewGoal: 15,
  dailyReviewGoal: 30,
  autoSpeak: true,
  speechRate: 0.95,
  soundEnabled: true,
  darkMode: false,
  gasUrl: '',
  syncPin: '',
  localGeminiKey: '',
  lastSyncedAt: null,
};

export const DEFAULT_PROFILE: StudyProfile = {
  streak: 0,
  lastStudyDate: '',
  totalXp: 0,
  history: {},
};

export function loadWords(): VocabWord[] {
  try {
    const raw = localStorage.getItem(KEYS.WORDS);
    if (!raw) return SEED_WORDS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return SEED_WORDS;
    return parsed.map((w) => ({
      ...w,
      seenCount: Number(w.seenCount) || 0,
      correctCount: Number(w.correctCount) || 0,
      wrongCount: Number(w.wrongCount) || 0,
      tags: Array.isArray(w.tags) ? w.tags : [],
      article: w.article || '',
      plural: w.plural || '',
      verbForms: w.verbForms || '',
      synonyms: w.synonyms || '',
      antonyms: w.antonyms || '',
      emoji: w.emoji || '📘',
      mnemonic: w.mnemonic || '',
      exampleLevel: w.exampleLevel || (w.lang === 'de' ? '德文 A2' : 'TOEIC 700'),
    }));
  } catch {
    return SEED_WORDS;
  }
}

export function saveWords(words: VocabWord[]): void {
  localStorage.setItem(KEYS.WORDS, JSON.stringify(words));
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export function loadProfile(): StudyProfile {
  try {
    const raw = localStorage.getItem(KEYS.PROFILE);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: StudyProfile): void {
  localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
}

export function recordStudyOutcome(
  profile: StudyProfile,
  isCorrect: boolean,
  xpGain: number
): StudyProfile {
  const today = getTodayKey();
  const prevLog = profile.history[today] || { reviewed: 0, correct: 0, wrong: 0, xp: 0 };

  let streak = profile.streak;
  if (profile.lastStudyDate !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = getTodayKey(yesterday);
    streak = profile.lastStudyDate === yesterdayKey ? streak + 1 : 1;
  }

  return {
    streak,
    lastStudyDate: today,
    totalXp: profile.totalXp + xpGain,
    history: {
      ...profile.history,
      [today]: {
        reviewed: prevLog.reviewed + 1,
        correct: prevLog.correct + (isCorrect ? 1 : 0),
        wrong: prevLog.wrong + (isCorrect ? 0 : 1),
        xp: prevLog.xp + xpGain,
      },
    },
  };
}

export function getActiveLevelKey(lang: LangCode, settings: AppSettings): string {
  if (lang === 'en') return `TOEIC ${settings.toeicLevel}`;
  return `德文 ${settings.germanLevel}`;
}

export function getActiveLevelOption(lang: LangCode, settings: AppSettings) {
  if (lang === 'en') {
    return TOEIC_LEVELS.find((l) => l.value === settings.toeicLevel) || TOEIC_LEVELS[2];
  }
  return GERMAN_LEVELS.find((l) => l.value === settings.germanLevel) || GERMAN_LEVELS[1];
}

export function getDisplayExample(
  word: VocabWord,
  settings: AppSettings
): { example: string; exampleZh: string; levelLabel: string; isMatched: boolean } {
  const targetKey = getActiveLevelKey(word.lang, settings);
  const cached = word.exampleByLevel?.[targetKey];
  if (cached && cached.example) {
    return {
      example: cached.example,
      exampleZh: cached.exampleZh,
      levelLabel: targetKey,
      isMatched: true,
    };
  }
  return {
    example: word.example,
    exampleZh: word.exampleZh,
    levelLabel: word.exampleLevel || targetKey,
    isMatched: word.exampleLevel === targetKey,
  };
}
