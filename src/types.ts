export type LangCode = 'en' | 'de';
export type GermanArticle = 'der' | 'die' | 'das' | '';

export type ToeicLevel = '400' | '550' | '700' | '850' | '950';
export type GermanLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export type StudyMode = 'flashcard' | 'quiz' | 'article' | 'spelling';
export type NavTab = 'home' | 'study' | 'words' | 'stats' | 'settings';

export interface LevelOption<T extends string> {
  value: T;
  label: string;
  shortLabel: string;
  badge: string;
  description: string;
  promptGuide: string;
}

export const TOEIC_LEVELS: LevelOption<ToeicLevel>[] = [
  {
    value: '400',
    label: 'TOEIC 400 · 基礎入門',
    shortLabel: 'TOEIC 400',
    badge: '入門',
    description: '超短句、最常用基本詞彙、單純現在/過去式',
    promptGuide: 'TOEIC 400 (CEFR A1-A2 beginner): very short, simple everyday sentence (6-10 words), basic vocabulary and simple grammar.',
  },
  {
    value: '550',
    label: 'TOEIC 550 · 日常溝通',
    shortLabel: 'TOEIC 550',
    badge: '初階',
    description: '生活與職場常見短句、清晰直白、容易理解',
    promptGuide: 'TOEIC 550 (CEFR A2-B1 elementary): clear, practical everyday or basic office sentence (8-12 words) with familiar vocabulary.',
  },
  {
    value: '700',
    label: 'TOEIC 700 · 商務實戰',
    shortLabel: 'TOEIC 700',
    badge: '中階',
    description: '標準多益商務情境、自然搭配詞與常見複合句',
    promptGuide: 'TOEIC 700 (CEFR B1-B2 intermediate): authentic workplace/business or travel sentence (11-16 words) with natural collocations.',
  },
  {
    value: '850',
    label: 'TOEIC 850 · 金色證書',
    shortLabel: 'TOEIC 850',
    badge: '中高階',
    description: '金色證書水準、進階商務表達與精準句構',
    promptGuide: 'TOEIC 850 (CEFR B2-C1 upper-intermediate): polished professional/business sentence (14-20 words) using idiomatic phrasing and complex clauses.',
  },
  {
    value: '950',
    label: 'TOEIC 950+ · 母語流利',
    shortLabel: 'TOEIC 950+',
    badge: '高階',
    description: '高階精準用字、深度語境與地道母語句型',
    promptGuide: 'TOEIC 950+ (CEFR C1-C2 advanced): sophisticated, nuanced native-level sentence with rich context and refined business/academic register.',
  },
];

export const GERMAN_LEVELS: LevelOption<GermanLevel>[] = [
  {
    value: 'A1',
    label: '德文 A1 · 基礎入門',
    shortLabel: '德文 A1',
    badge: '入門',
    description: '超短句、現在式為主、基本日常詞彙',
    promptGuide: 'German CEFR A1 beginner: very short simple sentence (5-8 words), present tense, basic everyday vocabulary.',
  },
  {
    value: 'A2',
    label: '德文 A2 · 生活會話',
    shortLabel: '德文 A2',
    badge: '初階',
    description: '常見生活情境、現在完成式與簡單連接詞',
    promptGuide: 'German CEFR A2 elementary: practical daily life sentence (7-12 words), Perfekt or modal verbs, clear structure.',
  },
  {
    value: 'B1',
    label: '德文 B1 · 獨立表達',
    shortLabel: '德文 B1',
    badge: '中階',
    description: '歌德 B1 標準、子句 (weil/dass/wenn) 與自然語境',
    promptGuide: 'German CEFR B1 intermediate: natural sentence (10-15 words) with subordinate clauses (weil/dass/obwohl) and idiomatic expressions.',
  },
  {
    value: 'B2',
    label: '德文 B2 · 進階流暢',
    shortLabel: '德文 B2',
    badge: '中高階',
    description: '職場與新聞語境、進階句構與精準動詞搭配',
    promptGuide: 'German CEFR B2 upper-intermediate: sophisticated workplace or news-style sentence (12-18 words) with nuanced phrasing.',
  },
  {
    value: 'C1',
    label: '德文 C1 · 高階母語',
    shortLabel: '德文 C1',
    badge: '高階',
    description: '高階書面語與專業地道表達',
    promptGuide: 'German CEFR C1 advanced: refined native-like sentence with rich context, advanced connectors, and precise register.',
  },
];

export interface CachedExample {
  example: string;
  exampleZh: string;
}

export interface VocabWord {
  id: string;
  lang: LangCode;
  word: string;
  meaning: string;
  partOfSpeech: string;
  phonetic: string;
  emoji: string;
  imageUrl?: string;
  mnemonic: string;
  article: GermanArticle;
  plural: string;
  verbForms: string;
  synonyms: string;
  antonyms: string;
  example: string;
  exampleZh: string;
  exampleLevel: string;
  exampleByLevel?: Record<string, CachedExample>;
  tags: string[];
  // Per-word tracking statistics
  seenCount: number;
  correctCount: number;
  wrongCount: number;
  lastSeenAt: number | null;
  // SRS (SM-2)
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number;
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  activeLang: LangCode;
  toeicLevel: ToeicLevel;
  germanLevel: GermanLevel;
  dailyNewGoal: number;
  dailyReviewGoal: number;
  autoSpeak: boolean;
  speechRate: number;
  soundEnabled: boolean;
  darkMode: boolean;
  gasUrl: string;
  syncPin: string;
  localGeminiKey: string;
  lastSyncedAt: number | null;
}

export interface DayLog {
  reviewed: number;
  correct: number;
  wrong: number;
  xp: number;
}

export interface StudyProfile {
  streak: number;
  lastStudyDate: string;
  totalXp: number;
  history: Record<string, DayLog>;
}

export type SrsRating = 'again' | 'hard' | 'good' | 'easy';
