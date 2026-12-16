import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  CheckCircle2,
  Flame,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  AppSettings,
  GermanArticle,
  GermanLevel,
  SrsRating,
  StudyMode,
  ToeicLevel,
  VocabWord,
} from '../types';
import { aiRegenerateExample } from '../services/aiDictionary';
import { getDisplayExample } from '../services/storage';
import { previewNextInterval } from '../utils/srs';
import { formatWordForSpeech, speakText } from '../utils/speech';
import { playSound } from '../utils/sound';
import { ArticleBadge, WordStatsPills } from './ArticleBadge';
import { LevelQuickBar } from './LevelQuickBar';
import { PurpleOwl, type OwlMood } from './PurpleOwl';

interface StudyArenaProps {
  mode: StudyMode;
  queue: VocabWord[];
  allLangWords: VocabWord[];
  settings: AppSettings;
  onRateWord: (wordId: string, rating: SrsRating, xpGain: number) => void;
  onUpdateWordExample: (wordId: string, levelKey: string, example: string, exampleZh: string) => void;
  onChangeToeic: (level: ToeicLevel) => void;
  onChangeGerman: (level: GermanLevel) => void;
  onExit: () => void;
}

const UMLAUT_KEYS = ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'];

function highlightWordInSentence(sentence: string, word: string): React.ReactNode {
  if (!sentence || !word) return sentence;
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped}\\w*)`, 'gi');
  const parts = sentence.split(regex);
  return parts.map((part, idx) =>
    part.toLowerCase().startsWith(word.toLowerCase()) ? (
      <mark
        key={idx}
        className="bg-owl-200/80 dark:bg-owl-800/70 text-owl-900 dark:text-owl-100 px-1 rounded-md font-extrabold"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export const StudyArena: React.FC<StudyArenaProps> = ({
  mode,
  queue: initialQueue,
  allLangWords,
  settings,
  onRateWord,
  onUpdateWordExample,
  onChangeToeic,
  onChangeGerman,
  onExit,
}) => {
  const [sessionQueue, setSessionQueue] = useState<string[]>(() => initialQueue.map((w) => w.id));
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [feedback, setFeedback] = useState<null | { correct: boolean; message: string }>(null);
  const [combo, setCombo] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionWrong, setSessionWrong] = useState(0);
  const [showLevelDrawer, setShowLevelDrawer] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const wordMap = useMemo(() => {
    const map = new Map<string, VocabWord>();
    allLangWords.forEach((w) => map.set(w.id, w));
    return map;
  }, [allLangWords]);

  const currentWordId = sessionQueue[currentIdx];
  const currentWord = currentWordId ? wordMap.get(currentWordId) : undefined;
  const isFinished = currentIdx >= sessionQueue.length || !currentWord;

  // Build 4-option choices for Quiz mode
  const quizChoices = useMemo(() => {
    if (!currentWord || mode !== 'quiz') return [];
    const distractors = allLangWords
      .filter((w) => w.id !== currentWord.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    return [currentWord, ...distractors].sort(() => Math.random() - 0.5);
  }, [currentWord?.id, mode, currentIdx]);

  // Auto-speak when a new card enters
  useEffect(() => {
    if (!currentWord || isFinished) return;
    if (settings.autoSpeak) {
      speakText(
        formatWordForSpeech(currentWord.word, currentWord.lang, currentWord.article),
        currentWord.lang,
        settings.speechRate
      );
    }
    if (mode === 'spelling') {
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [currentWord?.id, currentIdx, isFinished]);

  // Celebration confetti when session finishes
  useEffect(() => {
    if (isFinished && sessionCorrect + sessionWrong > 0) {
      playSound('complete', settings.soundEnabled);
      confetti({
        particleCount: 85,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#9333EA', '#C084FC', '#58CC02', '#FFC800', '#1CB0F6'],
      });
    }
  }, [isFinished]);

  const advanceCard = (requeueCurrent = false) => {
    setFlipped(false);
    setSelectedChoice(null);
    setTypedAnswer('');
    setFeedback(null);
    setRegenError('');

    if (requeueCurrent && currentWord) {
      // Re-insert failed card a few cards later in the same session (Duolingo style)
      setSessionQueue((prev) => {
        const next = [...prev];
        const insertPos = Math.min(next.length, currentIdx + 3);
        next.splice(insertPos, 0, currentWord.id);
        return next;
      });
    }
    setCurrentIdx((i) => i + 1);
  };

  const handleFlashcardRate = (rating: SrsRating) => {
    if (!currentWord) return;
    const isCorrect = rating !== 'again';
    const xpGain = rating === 'easy' ? 15 : rating === 'good' ? 12 : rating === 'hard' ? 8 : 2;
    playSound(isCorrect ? 'correct' : 'wrong', settings.soundEnabled);

    onRateWord(currentWord.id, rating, xpGain);
    setSessionXp((x) => x + xpGain);
    if (isCorrect) {
      setSessionCorrect((c) => c + 1);
      setCombo((c) => c + 1);
    } else {
      setSessionWrong((w) => w + 1);
      setCombo(0);
    }
    advanceCard(rating === 'again');
  };

  const handleQuizSelect = (choice: VocabWord) => {
    if (!currentWord || feedback) return;
    setSelectedChoice(choice.id);
    const isCorrect = choice.id === currentWord.id;
    const xpGain = isCorrect ? 12 + Math.min(combo, 5) * 2 : 2;
    playSound(isCorrect ? 'correct' : 'wrong', settings.soundEnabled);
    onRateWord(currentWord.id, isCorrect ? 'good' : 'again', xpGain);
    setSessionXp((x) => x + xpGain);
    if (isCorrect) {
      setSessionCorrect((c) => c + 1);
      setCombo((c) => c + 1);
      setFeedback({
        correct: true,
        message: combo >= 2 ? `連對 ${combo + 1} 題！紫梟為你拍拍手！` : '答對了！記憶超清晰！',
      });
    } else {
      setSessionWrong((w) => w + 1);
      setCombo(0);
      setFeedback({
        correct: false,
        message: `正確答案是「${currentWord.meaning}」，稍後再練一次！`,
      });
    }
  };

  const handleArticleSelect = (article: Exclude<GermanArticle, ''>) => {
    if (!currentWord || feedback) return;
    setSelectedChoice(article);
    const isCorrect = currentWord.article === article;
    const xpGain = isCorrect ? 12 : 2;
    playSound(isCorrect ? 'correct' : 'wrong', settings.soundEnabled);
    onRateWord(currentWord.id, isCorrect ? 'good' : 'again', xpGain);
    setSessionXp((x) => x + xpGain);
    if (isCorrect) {
      setSessionCorrect((c) => c + 1);
      setCombo((c) => c + 1);
      speakText(`${currentWord.article} ${currentWord.word}`, 'de', settings.speechRate);
      setFeedback({
        correct: true,
        message: `沒錯！就是 ${currentWord.article} ${currentWord.word}！`,
      });
    } else {
      setSessionWrong((w) => w + 1);
      setCombo(0);
      setFeedback({
        correct: false,
        message: `正確冠詞是 ${currentWord.article} ${currentWord.word}（${currentWord.meaning}）`,
      });
    }
  };

  const handleSpellingSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!currentWord || feedback) return;
    const cleanedInput = typedAnswer.trim().toLowerCase();
    const fullTarget = currentWord.article
      ? `${currentWord.article} ${currentWord.word}`.toLowerCase()
      : currentWord.word.toLowerCase();
    const bareTarget = currentWord.word.toLowerCase();

    const isCorrect = cleanedInput === bareTarget || cleanedInput === fullTarget;
    const xpGain = isCorrect ? 15 : 2;
    playSound(isCorrect ? 'correct' : 'wrong', settings.soundEnabled);
    onRateWord(currentWord.id, isCorrect ? 'good' : 'again', xpGain);
    setSessionXp((x) => x + xpGain);
    if (isCorrect) {
      setSessionCorrect((c) => c + 1);
      setCombo((c) => c + 1);
      setFeedback({
        correct: true,
        message: `拼字完全正確！+${xpGain} XP`,
      });
    } else {
      setSessionWrong((w) => w + 1);
      setCombo(0);
      setFeedback({
        correct: false,
        message: `正確拼法：${currentWord.article ? `${currentWord.article} ` : ''}${currentWord.word}`,
      });
    }
  };

  const handleRegenerateExample = async () => {
    if (!currentWord || regenerating) return;
    setRegenerating(true);
    setRegenError('');
    try {
      const res = await aiRegenerateExample(
        currentWord.word,
        currentWord.lang,
        currentWord.meaning,
        settings
      );
      onUpdateWordExample(currentWord.id, res.exampleLevel, res.example, res.exampleZh);
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : '重新生成例句失敗');
    } finally {
      setRegenerating(false);
    }
  };

  // ==================== FINISHED SUMMARY ====================
  if (isFinished) {
    const total = sessionCorrect + sessionWrong;
    const acc = total > 0 ? Math.round((sessionCorrect / total) * 100) : 100;
    const uniqueWords = Array.from(new Set(sessionQueue))
      .map((id) => wordMap.get(id))
      .filter((w): w is VocabWord => Boolean(w));

    return (
      <div className="max-w-xl mx-auto px-4 py-6 pb-24 flex flex-col items-center text-center animate-pop">
        <PurpleOwl mood="celebrate" size={148} />
        <h2 className="mt-4 text-3xl font-black text-owl-700 dark:text-owl-300">
          關卡完成！太棒了！
        </h2>
        <p className="mt-1 text-slate-500 dark:text-slate-400 font-bold">
          每個單字的出現／答對／答錯次數已即時寫入統計
        </p>

        <div className="grid grid-cols-3 gap-3 w-full mt-6">
          <div className="card-duo p-4">
            <div className="text-xs font-extrabold text-slate-400">獲得經驗</div>
            <div className="text-2xl font-black text-amber-500 mt-1">+{sessionXp} XP</div>
          </div>
          <div className="card-duo p-4">
            <div className="text-xs font-extrabold text-slate-400">本局正確率</div>
            <div className="text-2xl font-black text-duo-green mt-1">{acc}%</div>
          </div>
          <div className="card-duo p-4">
            <div className="text-xs font-extrabold text-slate-400">對 / 錯</div>
            <div className="text-2xl font-black text-owl-600 dark:text-owl-300 mt-1">
              {sessionCorrect} / {sessionWrong}
            </div>
          </div>
        </div>

        <div className="card-duo w-full mt-5 p-4 text-left">
          <div className="text-sm font-black text-slate-700 dark:text-slate-200 mb-3">
            本局複習單字累計統計
          </div>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {uniqueWords.map((w) => (
              <div
                key={w.id}
                className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-slate-50 dark:bg-[#262138]"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xl">{w.emoji}</span>
                  <ArticleBadge article={w.article} size="sm" />
                  <span className="font-black text-slate-800 dark:text-white">{w.word}</span>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {w.meaning}
                  </span>
                </div>
                <WordStatsPills word={w} compact />
              </div>
            ))}
          </div>
        </div>

        <div className="w-full mt-6 flex gap-3">
          <button type="button" onClick={onExit} className="btn-duo-purple flex-1 py-4 text-lg">
            回到主畫面
          </button>
        </div>
      </div>
    );
  }

  const progressPct = Math.round((currentIdx / Math.max(1, sessionQueue.length)) * 100);
  const displayEx = getDisplayExample(currentWord, settings);
  const owlMood: OwlMood = feedback
    ? feedback.correct
      ? 'celebrate'
      : 'encourage'
    : flipped
    ? 'happy'
    : 'idle';

  const modeLabel: Record<StudyMode, string> = {
    flashcard: '🃏 圖文翻卡 SRS',
    quiz: '🎯 圖文四選一',
    article: '🇩🇪 冠詞快閃',
    spelling: '⌨️ 拼字挑戰',
  };

  return (
    <div className="max-w-2xl mx-auto px-4 pt-3 pb-8 min-h-[calc(100dvh-20px)] flex flex-col">
      {/* Top Progress Bar */}
      <div className="flex items-center gap-3 mb-4">
        <button
          type="button"
          onClick={onExit}
          aria-label="退出學習"
          className="p-2.5 rounded-2xl bg-white dark:bg-[#231F33] border-2 border-slate-200 dark:border-slate-700 text-slate-500 hover:text-owl-600 transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex-1 h-4 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden p-0.5">
          <div
            className="h-full bg-gradient-to-r from-owl-500 via-fuchsia-500 to-duo-green rounded-full transition-all duration-300"
            style={{ width: `${Math.max(8, progressPct)}%` }}
          />
        </div>

        <div className="flex items-center gap-1.5 text-sm font-black text-amber-500 shrink-0">
          <Flame className="w-4 h-4 fill-amber-500" />
          <span>{combo}</span>
        </div>
      </div>

      {/* Mode + Per-word live stats bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="text-xs font-black px-3 py-1 rounded-full bg-owl-100 dark:bg-owl-950/70 text-owl-700 dark:text-owl-300">
          {modeLabel[mode]} · {currentIdx + 1} / {sessionQueue.length}
        </span>
        <WordStatsPills word={currentWord} compact />
      </div>

      {/* ================= MODE 1: FLASHCARD ================= */}
      {mode === 'flashcard' && (
        <div className="flex-1 flex flex-col justify-between gap-4">
          <div
            onClick={() => {
              if (!flipped) {
                playSound('flip', settings.soundEnabled);
                setFlipped(true);
              }
            }}
            className={`card-duo p-5 sm:p-7 flex-1 flex flex-col justify-center relative overflow-hidden transition-all ${
              !flipped ? 'cursor-pointer hover:border-owl-400' : ''
            }`}
          >
            {/* Visual Banner */}
            <div className="flex flex-col items-center text-center">
              {currentWord.imageUrl ? (
                <img
                  src={currentWord.imageUrl}
                  alt={currentWord.word}
                  className="w-24 h-24 rounded-3xl object-cover border-4 border-owl-100 dark:border-owl-900 shadow-md mb-3"
                />
              ) : (
                <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-owl-100 to-fuchsia-100 dark:from-owl-950 dark:to-purple-900/60 flex items-center justify-center text-5xl shadow-inner mb-3 animate-pop">
                  {currentWord.emoji || '📘'}
                </div>
              )}

              <div className="flex items-center justify-center gap-2.5 flex-wrap">
                {currentWord.lang === 'de' && currentWord.article && (
                  <ArticleBadge article={currentWord.article} size="lg" />
                )}
                <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                  {currentWord.word}
                </h1>
              </div>

              <div className="flex items-center gap-2 mt-2 text-sm font-bold text-slate-400">
                {currentWord.partOfSpeech && (
                  <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {currentWord.partOfSpeech}
                  </span>
                )}
                {currentWord.phonetic && <span>{currentWord.phonetic}</span>}
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakText(
                      formatWordForSpeech(currentWord.word, currentWord.lang, currentWord.article),
                      currentWord.lang,
                      settings.speechRate
                    );
                  }}
                  className="btn-duo-ghost px-4 py-2 text-sm"
                >
                  <Volume2 className="w-4 h-4 text-owl-600 dark:text-owl-400" />
                  播放發音
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakText(
                      formatWordForSpeech(currentWord.word, currentWord.lang, currentWord.article),
                      currentWord.lang,
                      0.68
                    );
                  }}
                  className="btn-duo-ghost px-3 py-2 text-xs text-slate-500"
                  title="慢速清晰朗讀"
                >
                  🐢 慢速
                </button>
              </div>
            </div>

            {/* Revealed Back Side */}
            {flipped ? (
              <div className="mt-6 pt-5 border-t-2 border-dashed border-slate-200 dark:border-slate-700 space-y-4 animate-pop">
                <div className="text-center">
                  <div className="text-2xl sm:text-3xl font-black text-owl-700 dark:text-owl-300">
                    {currentWord.meaning}
                  </div>
                  {(currentWord.plural ||
                    currentWord.verbForms ||
                    currentWord.synonyms ||
                    currentWord.antonyms) && (
                    <div className="mt-2.5 flex flex-wrap justify-center gap-2 text-xs font-extrabold">
                      {currentWord.plural && (
                        <span className="px-3 py-1 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
                          複數：{currentWord.plural}
                        </span>
                      )}
                      {currentWord.verbForms && (
                        <span className="px-3 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                          變化：{currentWord.verbForms}
                        </span>
                      )}
                      {currentWord.synonyms && (
                        <button
                          type="button"
                          onClick={() => speakText(currentWord.synonyms, currentWord.lang, settings.speechRate)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:brightness-95 transition"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          同義：{currentWord.synonyms}
                        </button>
                      )}
                      {currentWord.antonyms && (
                        <button
                          type="button"
                          onClick={() => speakText(currentWord.antonyms, currentWord.lang, settings.speechRate)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:brightness-95 transition"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          反義：{currentWord.antonyms}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Memory Mnemonic with Purple Owl */}
                {currentWord.mnemonic && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-owl-50 dark:bg-owl-950/40 border border-owl-200 dark:border-owl-900">
                    <PurpleOwl mood="happy" size={44} />
                    <div className="text-sm font-bold text-owl-900 dark:text-owl-100 leading-relaxed">
                      <span className="text-xs font-black uppercase text-owl-500 block mb-0.5">
                        紫梟記憶口訣
                      </span>
                      {currentWord.mnemonic}
                    </div>
                  </div>
                )}

                {/* Level-Calibrated Example Sentence Box */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#262138] border border-slate-200 dark:border-slate-700/80 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black px-2.5 py-0.5 rounded-lg bg-owl-600 text-white">
                        {displayEx.levelLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakText(displayEx.example, currentWord.lang, settings.speechRate)}
                        className="inline-flex items-center gap-1 text-xs font-extrabold text-owl-600 dark:text-owl-300 hover:underline"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> 念例句
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowLevelDrawer((s) => !s)}
                      className="text-xs font-extrabold text-owl-600 dark:text-owl-300 hover:underline"
                    >
                      {showLevelDrawer ? '收起難度調整' : '太深 / 太淺？調整等級'}
                    </button>
                  </div>

                  {displayEx.example ? (
                    <>
                      <p className="text-base font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
                        {highlightWordInSentence(displayEx.example, currentWord.word)}
                      </p>
                      {displayEx.exampleZh && (
                        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                          {displayEx.exampleZh}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-slate-400 font-bold">尚無例句，可點擊下方依目前等級生成。</p>
                  )}

                  {showLevelDrawer && (
                    <div className="pt-2 space-y-2 animate-pop">
                      <LevelQuickBar
                        lang={currentWord.lang}
                        settings={settings}
                        onChangeToeic={onChangeToeic}
                        onChangeGerman={onChangeGerman}
                        compact
                      />
                      {!displayEx.isMatched && (
                        <button
                          type="button"
                          disabled={regenerating}
                          onClick={handleRegenerateExample}
                          className="btn-duo-purple w-full py-2.5 text-xs"
                        >
                          {regenerating ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          {regenerating
                            ? 'Gemini 正在依新等級改寫例句...'
                            : `用 AI 依目前選取等級生成新例句`}
                        </button>
                      )}
                      {regenError && (
                        <p className="text-xs font-bold text-rose-500">{regenError}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-8 text-center">
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-owl-500 bg-owl-50 dark:bg-owl-950/50 px-4 py-2 rounded-full">
                  👆 點一下卡片或下方按鈕查看答案
                </span>
              </div>
            )}
          </div>

          {/* Thumb-Zone Action Buttons (Optimized for iPhone 17 Pro Max 6.9" one-hand use) */}
          <div className="safe-bottom pt-1">
            {!flipped ? (
              <button
                type="button"
                onClick={() => {
                  playSound('flip', settings.soundEnabled);
                  setFlipped(true);
                }}
                className="btn-duo-purple w-full py-4 text-lg"
              >
                翻開看答案
              </button>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    { rating: 'again', label: '忘記', cls: 'btn-duo-red' },
                    { rating: 'hard', label: '困難', cls: 'btn-duo-orange' },
                    { rating: 'good', label: '記得', cls: 'btn-duo-green' },
                    { rating: 'easy', label: '秒答', cls: 'btn-duo-blue' },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.rating}
                    type="button"
                    onClick={() => handleFlashcardRate(btn.rating)}
                    className={`${btn.cls} flex-col py-3 px-1`}
                  >
                    <span className="text-base font-black">{btn.label}</span>
                    <span className="text-[11px] font-bold opacity-90">
                      {previewNextInterval(currentWord, btn.rating)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= MODE 2: DUOLINGO 4-CHOICE QUIZ ================= */}
      {mode === 'quiz' && (
        <div className="flex-1 flex flex-col justify-between gap-4">
          <div className="card-duo p-5 sm:p-6 flex flex-col items-center text-center">
            <PurpleOwl
              mood={owlMood}
              size={84}
              speech={
                feedback
                  ? feedback.message
                  : `聽聽發音，選出「${
                      currentWord.article ? `${currentWord.article} ` : ''
                    }${currentWord.word}」的意思！`
              }
            />

            <div className="mt-5 flex items-center gap-2.5 flex-wrap justify-center">
              <ArticleBadge article={currentWord.article} size="lg" />
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
                {currentWord.word}
              </h2>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    formatWordForSpeech(currentWord.word, currentWord.lang, currentWord.article),
                    currentWord.lang,
                    settings.speechRate
                  )
                }
                className="p-2.5 rounded-2xl bg-owl-100 dark:bg-owl-900/60 text-owl-600 dark:text-owl-300 hover:scale-105 transition"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>
            {currentWord.phonetic && (
              <div className="text-sm font-bold text-slate-400 mt-1">{currentWord.phonetic}</div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mt-6">
              {quizChoices.map((choice) => {
                const isSelected = selectedChoice === choice.id;
                const isRight = choice.id === currentWord.id;
                let style =
                  'bg-white dark:bg-[#252038] border-slate-200 dark:border-slate-700 hover:border-owl-400 shadow-[0_4px_0_0_#CBD5E1] dark:shadow-[0_4px_0_0_#0E0C17]';

                if (feedback) {
                  if (isRight) {
                    style =
                      'bg-emerald-50 dark:bg-emerald-950/70 border-duo-green text-emerald-700 dark:text-emerald-200 shadow-[0_4px_0_0_#46A302]';
                  } else if (isSelected && !isRight) {
                    style =
                      'bg-rose-50 dark:bg-rose-950/70 border-duo-red text-rose-700 dark:text-rose-200 shadow-[0_4px_0_0_#DC2626]';
                  } else {
                    style = 'opacity-50 border-slate-200 dark:border-slate-800';
                  }
                }

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => handleQuizSelect(choice)}
                    className={`flex items-center gap-3 p-4 rounded-2xl border-2 text-left transition-all active:translate-y-[2px] ${style}`}
                  >
                    <span className="text-3xl shrink-0">{choice.emoji || '📘'}</span>
                    <div className="min-w-0">
                      <div className="font-black text-base leading-snug">{choice.meaning}</div>
                      {choice.partOfSpeech && (
                        <div className="text-xs font-bold opacity-60">{choice.partOfSpeech}</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {feedback && (
            <FeedbackFooter
              correct={feedback.correct}
              message={feedback.message}
              subtext={displayEx.example ? `例句 (${displayEx.levelLabel})：${displayEx.example}` : undefined}
              onContinue={() => advanceCard(!feedback.correct)}
            />
          )}
        </div>
      )}

      {/* ================= MODE 3: GERMAN DER / DIE / DAS ================= */}
      {mode === 'article' && (
        <div className="flex-1 flex flex-col justify-between gap-4">
          <div className="card-duo p-6 flex-1 flex flex-col items-center justify-center text-center">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-owl-100 to-sky-100 dark:from-owl-950 dark:to-sky-950 flex items-center justify-center text-5xl mb-4">
              {currentWord.emoji || '🇩🇪'}
            </div>
            <p className="text-sm font-extrabold text-slate-400 mb-1">選出正確的德文定冠詞</p>
            <div className="flex items-center gap-2 justify-center">
              <span className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 font-black text-2xl">
                {feedback ? currentWord.article : '???'}
              </span>
              <h2 className="text-4xl font-black text-slate-900 dark:text-white">
                {currentWord.word}
              </h2>
            </div>
            <div className="mt-2 text-xl font-extrabold text-owl-600 dark:text-owl-300">
              {currentWord.meaning}
            </div>
            {currentWord.plural && feedback && (
              <div className="mt-2 text-xs font-extrabold text-slate-500">
                複數：{currentWord.plural}
              </div>
            )}

            <div className="grid grid-cols-3 gap-3 w-full mt-8">
              {(
                [
                  { art: 'der', label: '陽性', cls: 'btn-duo-blue' },
                  { art: 'die', label: '陰性', cls: 'btn-duo-red' },
                  { art: 'das', label: '中性', cls: 'btn-duo-green' },
                ] as const
              ).map((item) => (
                <button
                  key={item.art}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handleArticleSelect(item.art)}
                  className={`${item.cls} flex-col py-5 text-2xl ${
                    feedback && currentWord.article !== item.art ? 'opacity-40' : ''
                  }`}
                >
                  <span>{item.art}</span>
                  <span className="text-xs font-bold opacity-90">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {feedback && (
            <FeedbackFooter
              correct={feedback.correct}
              message={feedback.message}
              subtext={currentWord.mnemonic || undefined}
              onContinue={() => advanceCard(!feedback.correct)}
            />
          )}
        </div>
      )}

      {/* ================= MODE 4: SPELLING / DICTATION ================= */}
      {mode === 'spelling' && (
        <div className="flex-1 flex flex-col justify-between gap-4">
          <form onSubmit={handleSpellingSubmit} className="card-duo p-6 flex flex-col items-center text-center">
            <div className="w-20 h-20 rounded-3xl bg-owl-100 dark:bg-owl-950 flex items-center justify-center text-4xl mb-3">
              {currentWord.emoji || '⌨️'}
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {currentWord.meaning}
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs font-extrabold text-slate-400">
              {currentWord.partOfSpeech && <span>{currentWord.partOfSpeech}</span>}
              <span>提示：{currentWord.word[0]}{'•'.repeat(Math.max(1, currentWord.word.length - 1))} ({currentWord.word.length} 字母)</span>
            </div>

            <button
              type="button"
              onClick={() =>
                speakText(
                  formatWordForSpeech(currentWord.word, currentWord.lang, currentWord.article),
                  currentWord.lang,
                  settings.speechRate
                )
              }
              className="mt-3 btn-duo-ghost px-4 py-2 text-sm"
            >
              <Volume2 className="w-4 h-4 text-owl-600" />
              聽發音拼字
            </button>

            <input
              ref={inputRef}
              type="text"
              value={typedAnswer}
              disabled={Boolean(feedback)}
              onChange={(e) => setTypedAnswer(e.target.value)}
              placeholder={
                currentWord.lang === 'de' ? '輸入德文單字（可含或不含冠詞）...' : '輸入英文單字...'
              }
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="mt-5 w-full text-center text-xl font-black px-4 py-3.5 rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] focus:outline-none focus:border-owl-500"
            />

            {/* German Umlaut Helper Bar */}
            {currentWord.lang === 'de' && !feedback && (
              <div className="flex flex-wrap justify-center gap-1.5 mt-3">
                {UMLAUT_KEYS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => {
                      setTypedAnswer((prev) => prev + ch);
                      inputRef.current?.focus();
                    }}
                    className="btn-duo-ghost w-10 h-10 text-base font-black"
                  >
                    {ch}
                  </button>
                ))}
              </div>
            )}

            {!feedback && (
              <div className="flex gap-2 w-full mt-5">
                <button
                  type="button"
                  onClick={() => {
                    setTypedAnswer('');
                    handleSpellingSubmit();
                  }}
                  className="btn-duo-ghost px-4 py-3.5 text-sm"
                >
                  <RotateCcw className="w-4 h-4" /> 跳過看答案
                </button>
                <button
                  type="submit"
                  disabled={!typedAnswer.trim()}
                  className="btn-duo-purple flex-1 py-3.5 text-base disabled:opacity-40"
                >
                  送出檢查
                </button>
              </div>
            )}
          </form>

          {feedback && (
            <FeedbackFooter
              correct={feedback.correct}
              message={feedback.message}
              subtext={currentWord.mnemonic || undefined}
              onContinue={() => advanceCard(!feedback.correct)}
            />
          )}
        </div>
      )}
    </div>
  );
};

const FeedbackFooter: React.FC<{
  correct: boolean;
  message: string;
  subtext?: string;
  onContinue: () => void;
}> = ({ correct, message, subtext, onContinue }) => (
  <div
    className={`rounded-3xl p-4 border-2 safe-bottom animate-pop ${
      correct
        ? 'bg-emerald-50 dark:bg-emerald-950/70 border-duo-green'
        : 'bg-rose-50 dark:bg-rose-950/70 border-duo-red'
    }`}
  >
    <div className="flex items-start gap-2.5 mb-3">
      {correct ? (
        <CheckCircle2 className="w-6 h-6 text-duo-green shrink-0 mt-0.5" />
      ) : (
        <XCircle className="w-6 h-6 text-duo-red shrink-0 mt-0.5" />
      )}
      <div className="min-w-0">
        <div
          className={`font-black text-base ${
            correct ? 'text-emerald-700 dark:text-emerald-200' : 'text-rose-700 dark:text-rose-200'
          }`}
        >
          {message}
        </div>
        {subtext && (
          <div className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
            {subtext}
          </div>
        )}
      </div>
    </div>
    <button
      type="button"
      onClick={onContinue}
      className={`${correct ? 'btn-duo-green' : 'btn-duo-red'} w-full py-3.5 text-base`}
    >
      繼續下一題
    </button>
  </div>
);
