import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  GermanArticle,
  GermanLevel,
  LangCode,
  ToeicLevel,
  VocabWord,
} from '../types';
import { aiEnrichWord, aiRegenerateExample } from '../services/aiDictionary';
import {
  downloadExcelTemplate,
  exportWordsToExcel,
  importExcelFile,
} from '../services/excel';
import { getActiveLevelKey, getDisplayExample } from '../services/storage';
import { getAccuracy } from '../utils/srs';
import { formatWordForSpeech, speakText } from '../utils/speech';
import { ArticleBadge, WordStatsPills } from './ArticleBadge';
import { LevelQuickBar } from './LevelQuickBar';

interface WordManagerProps {
  words: VocabWord[];
  settings: AppSettings;
  onAddWord: (word: VocabWord) => void;
  onUpdateWord: (word: VocabWord) => void;
  onDeleteWord: (id: string) => void;
  onBulkImport: (imported: VocabWord[]) => { added: number; updated: number };
  onUpdateWordExample: (wordId: string, levelKey: string, example: string, exampleZh: string) => void;
  onChangeToeic: (level: ToeicLevel) => void;
  onChangeGerman: (level: GermanLevel) => void;
}

type SortKey = 'newest' | 'mostWrong' | 'mostSeen' | 'unseen' | 'alpha';

interface FormState {
  id?: string;
  lang: LangCode;
  word: string;
  meaning: string;
  partOfSpeech: string;
  phonetic: string;
  emoji: string;
  imageUrl: string;
  mnemonic: string;
  article: GermanArticle;
  plural: string;
  verbForms: string;
  synonyms: string;
  antonyms: string;
  example: string;
  exampleZh: string;
  exampleLevel: string;
  tagsText: string;
}

function emptyForm(lang: LangCode, levelLabel: string): FormState {
  return {
    lang,
    word: '',
    meaning: '',
    partOfSpeech: '',
    phonetic: '',
    emoji: lang === 'de' ? '🇩🇪' : '📘',
    imageUrl: '',
    mnemonic: '',
    article: '',
    plural: '',
    verbForms: '',
    synonyms: '',
    antonyms: '',
    example: '',
    exampleZh: '',
    exampleLevel: levelLabel,
    tagsText: '',
  };
}

export const WordManager: React.FC<WordManagerProps> = ({
  words,
  settings,
  onAddWord,
  onUpdateWord,
  onDeleteWord,
  onBulkImport,
  onUpdateWordExample,
  onChangeToeic,
  onChangeGerman,
}) => {
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState<'active' | 'all'>('active');
  const [sortBy, setSortBy] = useState<SortKey>('newest');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(() =>
    emptyForm(settings.activeLang, getActiveLevelKey(settings.activeLang, settings))
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState('');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [regenWordId, setRegenWordId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return words
      .filter((w) => (langFilter === 'all' ? true : w.lang === settings.activeLang))
      .filter((w) => {
        if (!q) return true;
        return (
          w.word.toLowerCase().includes(q) ||
          w.meaning.toLowerCase().includes(q) ||
          w.tags.some((t) => t.toLowerCase().includes(q)) ||
          (w.article && w.article.includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'mostWrong') return b.wrongCount - a.wrongCount || getAccuracy(a) - getAccuracy(b);
        if (sortBy === 'mostSeen') return b.seenCount - a.seenCount;
        if (sortBy === 'unseen') return a.seenCount - b.seenCount;
        if (sortBy === 'alpha') return a.word.localeCompare(b.word);
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
  }, [words, langFilter, settings.activeLang, search, sortBy]);

  const openCreateModal = () => {
    setForm(emptyForm(settings.activeLang, getActiveLevelKey(settings.activeLang, settings)));
    setAiNotice('');
    setModalOpen(true);
  };

  const openEditModal = (w: VocabWord) => {
    const ex = getDisplayExample(w, settings);
    setForm({
      id: w.id,
      lang: w.lang,
      word: w.word,
      meaning: w.meaning,
      partOfSpeech: w.partOfSpeech,
      phonetic: w.phonetic,
      emoji: w.emoji || '📘',
      imageUrl: w.imageUrl || '',
      mnemonic: w.mnemonic || '',
      article: w.article || '',
      plural: w.plural || '',
      verbForms: w.verbForms || '',
      synonyms: w.synonyms || '',
      antonyms: w.antonyms || '',
      example: ex.example,
      exampleZh: ex.exampleZh,
      exampleLevel: ex.levelLabel,
      tagsText: w.tags.join(', '),
    });
    setAiNotice('');
    setModalOpen(true);
  };

  const handleAiFill = async () => {
    if (!form.word.trim() || aiLoading) return;
    setAiLoading(true);
    setAiNotice('');
    try {
      const res = await aiEnrichWord(form.word, form.lang, settings);
      setForm((prev) => ({
        ...prev,
        word: res.word,
        meaning: res.meaning || prev.meaning,
        partOfSpeech: res.partOfSpeech || prev.partOfSpeech,
        phonetic: res.phonetic || prev.phonetic,
        emoji: res.emoji || prev.emoji,
        mnemonic: res.mnemonic || prev.mnemonic,
        article: res.article || prev.article,
        plural: res.plural || prev.plural,
        verbForms: res.verbForms || prev.verbForms,
        synonyms: res.synonyms || prev.synonyms,
        antonyms: res.antonyms || prev.antonyms,
        example: res.example || prev.example,
        exampleZh: res.exampleZh || prev.exampleZh,
        exampleLevel: res.exampleLevel,
        tagsText: res.tags.length > 0 ? res.tags.join(', ') : prev.tagsText,
      }));
      const sourceLabel =
        res.source === 'gemini-gas'
          ? '已透過 Google Apps Script (Gemini) 安全補齊！'
          : res.source === 'gemini-local'
          ? '已透過本機 .env (Gemini) 依目前等級補齊！'
          : '已透過免費英文字典補齊（建議自行補上繁體中文釋義）';
      setAiNotice(sourceLabel);
    } catch (err) {
      setAiNotice(`❌ ${err instanceof Error ? err.message : '查詢失敗'}`);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.word.trim() || !form.meaning.trim()) return;
    const now = Date.now();
    const tags = form.tagsText
      .split(/[,，;；]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const levelKey = form.exampleLevel || getActiveLevelKey(form.lang, settings);

    if (form.id) {
      const existing = words.find((w) => w.id === form.id);
      if (existing) {
        onUpdateWord({
          ...existing,
          lang: form.lang,
          word: form.word.trim(),
          meaning: form.meaning.trim(),
          partOfSpeech: form.partOfSpeech.trim(),
          phonetic: form.phonetic.trim(),
          emoji: form.emoji.trim() || '📘',
          imageUrl: form.imageUrl.trim() || undefined,
          mnemonic: form.mnemonic.trim(),
          article: form.lang === 'de' ? form.article : '',
          plural: form.plural.trim(),
          verbForms: form.verbForms.trim(),
          synonyms: form.synonyms.trim(),
          antonyms: form.antonyms.trim(),
          example: form.example.trim(),
          exampleZh: form.exampleZh.trim(),
          exampleLevel: levelKey,
          exampleByLevel: {
            ...(existing.exampleByLevel || {}),
            ...(form.example.trim()
              ? { [levelKey]: { example: form.example.trim(), exampleZh: form.exampleZh.trim() } }
              : {}),
          },
          tags,
          updatedAt: now,
        });
      }
    } else {
      const newWord: VocabWord = {
        id: `${form.lang}-${form.word.trim().toLowerCase().replace(/[^a-z0-9äöüß]+/gi, '-')}-${now}`,
        lang: form.lang,
        word: form.word.trim(),
        meaning: form.meaning.trim(),
        partOfSpeech: form.partOfSpeech.trim(),
        phonetic: form.phonetic.trim(),
        emoji: form.emoji.trim() || '📘',
        imageUrl: form.imageUrl.trim() || undefined,
        mnemonic: form.mnemonic.trim(),
        article: form.lang === 'de' ? form.article : '',
        plural: form.plural.trim(),
        verbForms: form.verbForms.trim(),
        synonyms: form.synonyms.trim(),
        antonyms: form.antonyms.trim(),
        example: form.example.trim(),
        exampleZh: form.exampleZh.trim(),
        exampleLevel: levelKey,
        exampleByLevel: form.example.trim()
          ? { [levelKey]: { example: form.example.trim(), exampleZh: form.exampleZh.trim() } }
          : undefined,
        tags: tags.length > 0 ? tags : [form.lang === 'de' ? '德文' : '英文'],
        seenCount: 0,
        correctCount: 0,
        wrongCount: 0,
        lastSeenAt: null,
        repetitions: 0,
        intervalDays: 0,
        easeFactor: 2.5,
        nextReviewAt: now,
        createdAt: now,
        updatedAt: now,
      };
      onAddWord(newWord);
    }

    setModalOpen(false);
    setBanner({ type: 'ok', text: form.id ? '單字已更新！' : `已新增單字「${form.word.trim()}」！` });
  };

  const processExcelFile = async (file: File) => {
    try {
      const defaultLevel = getActiveLevelKey(settings.activeLang, settings);
      const parsed = await importExcelFile(file, settings.activeLang, defaultLevel);
      if (parsed.length === 0) {
        setBanner({
          type: 'err',
          text: 'Excel 裡找不到有效單字，請確認有「單字 / word」欄位（可先下載範本）。',
        });
        return;
      }
      const { added, updated } = onBulkImport(parsed);
      setBanner({
        type: 'ok',
        text: `Excel 匯入成功！新增 ${added} 個單字、更新 ${updated} 個重複單字（記得按同步上傳至 Google Sheets）。`,
      });
    } catch (err) {
      setBanner({
        type: 'err',
        text: `匯入失敗：${err instanceof Error ? err.message : '檔案格式無法解析'}`,
      });
    }
  };

  const handleCardRegenExample = async (w: VocabWord) => {
    if (regenWordId) return;
    setRegenWordId(w.id);
    try {
      const res = await aiRegenerateExample(w.word, w.lang, w.meaning, settings);
      onUpdateWordExample(w.id, res.exampleLevel, res.example, res.exampleZh);
      setBanner({ type: 'ok', text: `已為「${w.word}」重新生成 ${res.exampleLevel} 等級例句！` });
    } catch (err) {
      setBanner({ type: 'err', text: err instanceof Error ? err.message : '生成例句失敗' });
    } finally {
      setRegenWordId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">
            單字庫 & Excel 管理
          </h2>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
            電腦端可直接拖拉 Excel 匯入，每個單字皆顯示出現／答對／答錯次數
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="btn-duo-purple px-5 py-3 text-sm">
          <Plus className="w-4 h-4" /> 新增單字 (支援 AI 補齊)
        </button>
      </div>

      {/* Level Quick Switcher */}
      <LevelQuickBar
        lang={settings.activeLang}
        settings={settings}
        onChangeToeic={onChangeToeic}
        onChangeGerman={onChangeGerman}
      />

      {/* Excel Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) processExcelFile(file);
        }}
        className={`rounded-3xl border-2 border-dashed p-4 sm:p-5 transition-all flex flex-col sm:flex-row items-center justify-between gap-4 ${
          isDragging
            ? 'border-owl-500 bg-owl-100/70 dark:bg-owl-950/60 scale-[1.01]'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1E1A2E]'
        }`}
      >
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <div className="font-black text-slate-800 dark:text-white">
              拖拉 Excel (.xlsx / .csv) 到這裡批次匯入
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              自動辨識中英文欄位、德文 der/die/das、標籤與累計對錯統計
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processExcelFile(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-duo-green px-3.5 py-2.5 text-xs"
          >
            <Upload className="w-4 h-4" /> 匯入 Excel
          </button>
          <button
            type="button"
            onClick={() => exportWordsToExcel(words)}
            className="btn-duo-ghost px-3.5 py-2.5 text-xs"
          >
            <Download className="w-4 h-4" /> 匯出全部 ({words.length})
          </button>
          <button
            type="button"
            onClick={downloadExcelTemplate}
            className="btn-duo-ghost px-3.5 py-2.5 text-xs"
          >
            下載範本
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`p-3.5 rounded-2xl border-2 text-sm font-extrabold flex items-center justify-between gap-2 ${
            banner.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-duo-green text-emerald-700 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/60 border-duo-red text-rose-700 dark:text-rose-200'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜尋單字、中文釋義、標籤..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E1A2E] text-sm font-bold focus:outline-none focus:border-owl-500"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setLangFilter((f) => (f === 'active' ? 'all' : 'active'))}
            className="btn-duo-ghost px-3.5 py-2 text-xs shrink-0"
          >
            {langFilter === 'active'
              ? settings.activeLang === 'en'
                ? '目前：只看英文'
                : '目前：只看德文'
              : '目前：英德全部'}
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="px-3 py-2 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E1A2E] text-xs font-extrabold focus:outline-none focus:border-owl-500"
          >
            <option value="newest">排序：最新新增</option>
            <option value="mostWrong">排序：答錯最多</option>
            <option value="mostSeen">排序：出現最多</option>
            <option value="unseen">排序：尚未背過</option>
            <option value="alpha">排序：A → Z</option>
          </select>
        </div>
      </div>

      {/* Word Cards List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {filteredWords.map((w) => {
          const ex = getDisplayExample(w, settings);
          return (
            <div key={w.id} className="card-duo p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-owl-50 dark:bg-owl-950/60 flex items-center justify-center text-2xl shrink-0">
                      {w.emoji || '📘'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-black px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                          {w.lang === 'de' ? '🇩🇪' : '🇺🇸'}
                        </span>
                        <ArticleBadge article={w.article} size="sm" />
                        <span className="text-lg font-black text-slate-900 dark:text-white truncate">
                          {w.word}
                        </span>
                        {w.partOfSpeech && (
                          <span className="text-xs font-bold text-slate-400">{w.partOfSpeech}</span>
                        )}
                      </div>
                      <div className="text-sm font-extrabold text-owl-700 dark:text-owl-300">
                        {w.meaning}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        speakText(
                          formatWordForSpeech(w.word, w.lang, w.article),
                          w.lang,
                          settings.speechRate
                        )
                      }
                      title="發音"
                      className="p-2 rounded-xl hover:bg-owl-50 dark:hover:bg-owl-950 text-owl-600 dark:text-owl-300"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(w)}
                      title="編輯"
                      className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`確定刪除「${w.word}」嗎？`)) onDeleteWord(w.id);
                      }}
                      title="刪除"
                      className="p-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Grammar & Synonyms / Antonyms */}
                {(w.plural || w.verbForms || w.synonyms || w.antonyms) && (
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
                    {w.plural && (
                      <span className="px-2 py-0.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
                        複數：{w.plural}
                      </span>
                    )}
                    {w.verbForms && (
                      <span className="px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                        變化：{w.verbForms}
                      </span>
                    )}
                    {w.synonyms && (
                      <button
                        type="button"
                        onClick={() => speakText(w.synonyms, w.lang, settings.speechRate)}
                        title="點擊聽同義詞發音"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:brightness-95 transition"
                      >
                        <Volume2 className="w-3 h-3 shrink-0" />
                        同義：{w.synonyms}
                      </button>
                    )}
                    {w.antonyms && (
                      <button
                        type="button"
                        onClick={() => speakText(w.antonyms, w.lang, settings.speechRate)}
                        title="點擊聽反義詞發音"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:brightness-95 transition"
                      >
                        <Volume2 className="w-3 h-3 shrink-0" />
                        反義：{w.antonyms}
                      </button>
                    )}
                  </div>
                )}

                {ex.example && (
                  <div className="mt-2.5 p-2.5 rounded-2xl bg-slate-50 dark:bg-[#262138] text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-owl-600 dark:text-owl-300">{ex.levelLabel}</span>
                        <button
                          type="button"
                          onClick={() => speakText(ex.example, w.lang, settings.speechRate)}
                          className="inline-flex items-center gap-1 text-[11px] font-extrabold text-owl-600 dark:text-owl-300 hover:underline"
                        >
                          <Volume2 className="w-3 h-3" /> 聽例句
                        </button>
                      </div>
                      {!ex.isMatched && (
                        <button
                          type="button"
                          disabled={regenWordId === w.id}
                          onClick={() => handleCardRegenExample(w)}
                          className="inline-flex items-center gap-1 text-[11px] font-black text-owl-600 dark:text-owl-300 hover:underline"
                        >
                          {regenWordId === w.id ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Sparkles className="w-3 h-3" />
                          )}
                          切換至目前等級
                        </button>
                      )}
                    </div>
                    <div className="font-bold text-slate-700 dark:text-slate-200">{ex.example}</div>
                    {ex.exampleZh && <div className="text-slate-500 dark:text-slate-400">{ex.exampleZh}</div>}
                  </div>
                )}
              </div>

              {/* Footer: Per-word stats + Tags */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <WordStatsPills word={w} compact />
                <div className="flex flex-wrap gap-1">
                  {w.tags.map((t) => (
                    <span
                      key={t}
                      className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-owl-50 dark:bg-owl-950/50 text-owl-600 dark:text-owl-300"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredWords.length === 0 && (
        <div className="card-duo p-10 text-center text-slate-400 font-extrabold">
          找不到符合條件的單字，點擊右上角「新增單字」或拖拉 Excel 匯入吧！
        </div>
      )}

      {/* ==================== ADD / EDIT WORD MODAL ==================== */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white dark:bg-[#1E1A2E] w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl border-2 border-owl-200 dark:border-owl-900 max-h-[92dvh] overflow-y-auto p-5 sm:p-6 animate-pop">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {form.id ? '編輯單字卡片' : '新增圖文單字卡片'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-3.5">
              {/* Language Switch + Word + AI Auto-Fill */}
              <div className="flex gap-2">
                {(['en', 'de'] as const).map((lc) => (
                  <button
                    key={lc}
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        lang: lc,
                        exampleLevel: getActiveLevelKey(lc, settings),
                      }))
                    }
                    className={`flex-1 py-2 rounded-xl font-black text-sm border-2 transition ${
                      form.lang === lc
                        ? 'bg-owl-600 text-white border-owl-700'
                        : 'bg-slate-50 dark:bg-[#14111E] border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    {lc === 'en' ? '🇺🇸 英文 (TOEIC)' : '🇩🇪 德文 (CEFR)'}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={form.word}
                  onChange={(e) => setForm((f) => ({ ...f, word: e.target.value }))}
                  placeholder={form.lang === 'de' ? '輸入德文單字 (如 Bahnhof)' : '輸入英文單字 (如 itinerary)'}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] font-bold text-sm focus:outline-none focus:border-owl-500"
                />
                <button
                  type="button"
                  disabled={!form.word.trim()}
                  onClick={() =>
                    speakText(
                      formatWordForSpeech(form.word, form.lang, form.article),
                      form.lang,
                      settings.speechRate
                    )
                  }
                  title="聽單字發音"
                  className="btn-duo-ghost px-3 py-2.5 text-xs shrink-0 text-owl-600 dark:text-owl-300 disabled:opacity-40"
                >
                  <Volume2 className="w-4 h-4" />
                  <span className="hidden sm:inline">發音</span>
                </button>
                <button
                  type="button"
                  disabled={!form.word.trim() || aiLoading}
                  onClick={handleAiFill}
                  className="btn-duo-purple px-3.5 py-2.5 text-xs shrink-0 disabled:opacity-40"
                >
                  {aiLoading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  {aiLoading ? 'AI 補齊中...' : 'AI 一鍵補齊'}
                </button>
              </div>

              {aiNotice && (
                <div className="text-xs font-extrabold px-3 py-2 rounded-xl bg-owl-50 dark:bg-owl-950/60 text-owl-700 dark:text-owl-300">
                  {aiNotice}
                </div>
              )}

              {/* German Article selector */}
              {form.lang === 'de' && (
                <div>
                  <label className="block text-xs font-extrabold text-slate-500 mb-1">
                    德文定冠詞（名詞專用）
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['', 'der', 'die', 'das'] as const).map((art) => (
                      <button
                        key={art || 'none'}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, article: art }))}
                        className={`py-2 rounded-xl font-black text-xs border-2 ${
                          form.article === art
                            ? art === 'der'
                              ? 'bg-sky-500 text-white border-sky-600'
                              : art === 'die'
                              ? 'bg-rose-500 text-white border-rose-600'
                              : art === 'das'
                              ? 'bg-emerald-500 text-white border-emerald-600'
                              : 'bg-slate-700 text-white border-slate-800'
                            : 'bg-slate-50 dark:bg-[#14111E] border-slate-200 dark:border-slate-700 text-slate-500'
                        }`}
                      >
                        {art || '無冠詞'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-4 gap-2">
                <div className="col-span-3">
                  <label className="block text-xs font-extrabold text-slate-500 mb-1">繁體中文釋義 *</label>
                  <input
                    type="text"
                    required
                    value={form.meaning}
                    onChange={(e) => setForm((f) => ({ ...f, meaning: e.target.value }))}
                    placeholder="例如：行程表；旅遊路線"
                    className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-500 mb-1">圖示</label>
                  <input
                    type="text"
                    value={form.emoji}
                    onChange={(e) => setForm((f) => ({ ...f, emoji: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] text-center text-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-extrabold text-slate-500 mb-1">詞性</label>
                  <input
                    type="text"
                    value={form.partOfSpeech}
                    onChange={(e) => setForm((f) => ({ ...f, partOfSpeech: e.target.value }))}
                    placeholder="n. / v. / adj."
                    className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-500 mb-1">音標</label>
                  <input
                    type="text"
                    value={form.phonetic}
                    onChange={(e) => setForm((f) => ({ ...f, phonetic: e.target.value }))}
                    placeholder="/.../"
                    className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] font-bold text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-extrabold text-slate-500 mb-1">複數形 (選填)</label>
                  <input
                    type="text"
                    value={form.plural}
                    onChange={(e) => setForm((f) => ({ ...f, plural: e.target.value }))}
                    placeholder="例如：die Bahnhöfe"
                    className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-500 mb-1">動詞三態/變化 (選填)</label>
                  <input
                    type="text"
                    value={form.verbForms}
                    onChange={(e) => setForm((f) => ({ ...f, verbForms: e.target.value }))}
                    placeholder="例如：fährt · fuhr · ist gefahren"
                    className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] font-bold text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      同義詞 (選填)
                    </label>
                    {form.synonyms.trim() && (
                      <button
                        type="button"
                        onClick={() => speakText(form.synonyms, form.lang, settings.speechRate)}
                        className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400 hover:underline"
                      >
                        <Volume2 className="w-3 h-3" /> 聽發音
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={form.synonyms}
                    onChange={(e) => setForm((f) => ({ ...f, synonyms: e.target.value }))}
                    placeholder={form.lang === 'de' ? '例如：jedes Mal, stets' : '例如：anytime, every time'}
                    className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] font-bold text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-extrabold text-rose-500 dark:text-rose-400">
                      反義詞 (選填)
                    </label>
                    {form.antonyms.trim() && (
                      <button
                        type="button"
                        onClick={() => speakText(form.antonyms, form.lang, settings.speechRate)}
                        className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-rose-500 dark:text-rose-400 hover:underline"
                      >
                        <Volume2 className="w-3 h-3" /> 聽發音
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={form.antonyms}
                    onChange={(e) => setForm((f) => ({ ...f, antonyms: e.target.value }))}
                    placeholder={form.lang === 'de' ? '例如：niemals, selten' : '例如：never, rarely'}
                    className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] font-bold text-sm focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-500 mb-1">紫梟記憶口訣 (圖文聯想)</label>
                <input
                  type="text"
                  value={form.mnemonic}
                  onChange={(e) => setForm((f) => ({ ...f, mnemonic: e.target.value }))}
                  placeholder="一句話幫助快速記住這個字..."
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] font-bold text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-extrabold text-slate-500">
                    例句（目前等級：{form.exampleLevel}）
                  </label>
                  {form.example.trim() && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => speakText(form.example, form.lang, settings.speechRate)}
                        className="inline-flex items-center gap-1 text-xs font-extrabold text-owl-600 dark:text-owl-300 hover:underline"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> 聽例句
                      </button>
                      <button
                        type="button"
                        onClick={() => speakText(form.example, form.lang, 0.7)}
                        className="text-xs font-extrabold text-slate-400 hover:text-owl-600"
                      >
                        🐢 慢速
                      </button>
                    </div>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={form.example}
                  onChange={(e) => setForm((f) => ({ ...f, example: e.target.value }))}
                  placeholder="輸入或由 AI 依 TOEIC / CEFR 等級自動生成例句..."
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] font-bold text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-500 mb-1">例句中文翻譯</label>
                <input
                  type="text"
                  value={form.exampleZh}
                  onChange={(e) => setForm((f) => ({ ...f, exampleZh: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] font-bold text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-extrabold text-slate-500 mb-1">標籤 (逗號分隔)</label>
                  <input
                    type="text"
                    value={form.tagsText}
                    onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))}
                    placeholder="TOEIC高頻, 商務"
                    className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-500 mb-1">自訂圖片網址 (選填)</label>
                  <input
                    type="url"
                    value={form.imageUrl}
                    onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] font-bold text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-duo-ghost px-5 py-3 text-sm"
                >
                  取消
                </button>
                <button type="submit" className="btn-duo-green flex-1 py-3 text-sm">
                  儲存單字卡片
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
