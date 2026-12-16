import type { SrsRating, VocabWord } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getAccuracy(word: Pick<VocabWord, 'seenCount' | 'correctCount'>): number {
  if (!word.seenCount) return 0;
  return Math.round((word.correctCount / word.seenCount) * 100);
}

export function isWordDue(word: VocabWord, now = Date.now()): boolean {
  return word.seenCount > 0 && word.nextReviewAt <= now;
}

export function isWordNew(word: VocabWord): boolean {
  return word.seenCount === 0;
}

export function isWordMastered(word: VocabWord): boolean {
  return word.repetitions >= 3 && word.intervalDays >= 14 && getAccuracy(word) >= 75;
}

export function previewNextInterval(word: VocabWord, rating: SrsRating): string {
  const updated = applySrsReview(word, rating, Date.now());
  if (rating === 'again') return '幾分鐘後';
  if (updated.intervalDays < 1) return '今天';
  if (updated.intervalDays === 1) return '1 天後';
  if (updated.intervalDays < 30) return `${updated.intervalDays} 天後`;
  const months = Math.round((updated.intervalDays / 30) * 10) / 10;
  return `${months} 個月後`;
}

/**
 * Updates BOTH SRS schedule (SM-2) and per-word counts (seenCount, correctCount, wrongCount).
 * - 'again' -> seenCount + 1, wrongCount + 1
 * - 'hard' / 'good' / 'easy' -> seenCount + 1, correctCount + 1
 */
export function applySrsReview(
  word: VocabWord,
  rating: SrsRating,
  now = Date.now()
): VocabWord {
  const isCorrect = rating !== 'again';
  let repetitions = word.repetitions;
  let intervalDays = word.intervalDays;
  let easeFactor = word.easeFactor || 2.5;

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 0;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else if (rating === 'hard') {
    repetitions = Math.max(1, repetitions);
    intervalDays = repetitions <= 1 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
    easeFactor = Math.max(1.3, easeFactor - 0.15);
  } else if (rating === 'good') {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.round(intervalDays * easeFactor);
  } else {
    // easy
    repetitions += 1;
    if (repetitions === 1) intervalDays = 4;
    else if (repetitions === 2) intervalDays = 10;
    else intervalDays = Math.round(intervalDays * easeFactor * 1.3);
    easeFactor = Math.min(3.0, easeFactor + 0.15);
  }

  const nextReviewAt =
    rating === 'again' ? now + 5 * 60 * 1000 : now + intervalDays * DAY_MS;

  return {
    ...word,
    seenCount: (word.seenCount || 0) + 1,
    correctCount: (word.correctCount || 0) + (isCorrect ? 1 : 0),
    wrongCount: (word.wrongCount || 0) + (isCorrect ? 0 : 1),
    lastSeenAt: now,
    repetitions,
    intervalDays,
    easeFactor: Number(easeFactor.toFixed(2)),
    nextReviewAt,
    updatedAt: now,
  };
}

/**
 * Builds the prioritized study queue:
 * 1. Due review words (overdue & higher error rate first)
 * 2. New words (up to dailyNewGoal)
 * 3. Practice fallback if everything is caught up
 */
export function buildStudyQueue(
  words: VocabWord[],
  options: {
    dailyNewGoal: number;
    maxSessionSize?: number;
    tagFilter?: string;
    onlyWeak?: boolean;
    onlyGermanNouns?: boolean;
  }
): VocabWord[] {
  const now = Date.now();
  const maxSession = options.maxSessionSize ?? 12;

  let pool = words;
  if (options.tagFilter && options.tagFilter !== 'ALL') {
    pool = pool.filter((w) => w.tags.includes(options.tagFilter!));
  }
  if (options.onlyGermanNouns) {
    pool = pool.filter((w) => w.lang === 'de' && Boolean(w.article));
  }
  if (options.onlyWeak) {
    const weak = pool.filter((w) => w.wrongCount > 0);
    return weak
      .sort((a, b) => b.wrongCount - a.wrongCount || getAccuracy(a) - getAccuracy(b))
      .slice(0, maxSession);
  }

  const due = pool
    .filter((w) => isWordDue(w, now))
    .sort((a, b) => {
      const aErr = a.wrongCount - a.correctCount;
      const bErr = b.wrongCount - b.correctCount;
      if (bErr !== aErr) return bErr - aErr;
      return a.nextReviewAt - b.nextReviewAt;
    });

  const fresh = pool
    .filter((w) => isWordNew(w))
    .slice(0, options.dailyNewGoal);

  const combined = [...due, ...fresh];
  if (combined.length > 0) {
    return combined.slice(0, maxSession);
  }

  // All caught up -> pick words with lowest accuracy or oldest seen for bonus practice
  return [...pool]
    .sort((a, b) => getAccuracy(a) - getAccuracy(b) || (a.lastSeenAt || 0) - (b.lastSeenAt || 0))
    .slice(0, Math.min(maxSession, pool.length));
}
