import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Cloud,
  Flame,
  Home,
  Keyboard,
  Layers,
  RefreshCw,
  Settings,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import type {
  AppSettings,
  GermanLevel,
  LangCode,
  NavTab,
  SrsRating,
  StudyMode,
  StudyProfile,
  ToeicLevel,
  VocabWord,
} from './types';
import { checkLocalGeminiAvailable } from './services/aiDictionary';
import { syncWithGoogleAppsScript } from './services/gasSync';
import {
  loadProfile,
  loadSettings,
  loadWords,
  recordStudyOutcome,
  saveProfile,
  saveSettings,
  saveWords,
} from './services/storage';
import { applySrsReview, buildStudyQueue, getTodayKey, isWordDue, isWordNew } from './utils/srs';
import { LevelQuickBar } from './components/LevelQuickBar';
import { PurpleOwl } from './components/PurpleOwl';
import { SettingsView } from './components/SettingsView';
import { StatsDashboard } from './components/StatsDashboard';
import { StudyArena } from './components/StudyArena';
import { WordManager } from './components/WordManager';

export function App() {
  const [words, setWords] = useState<VocabWord[]>(() => loadWords());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [profile, setProfile] = useState<StudyProfile>(() => loadProfile());
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [selectedTag, setSelectedTag] = useState<string>('ALL');

  const [activeSession, setActiveSession] = useState<{
    mode: StudyMode;
    queue: VocabWord[];
  } | null>(null);

  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [hasLocalGemini, setHasLocalGemini] = useState(false);
  const [showIosInstallHint, setShowIosInstallHint] = useState(false);

  const dirtyRef = useRef(false);
  const initialSyncDoneRef = useRef('');
  const syncingRef = useRef(false);
  const latestWordsRef = useRef(words);
  const latestProfileRef = useRef(profile);
  const latestSettingsRef = useRef(settings);

  useEffect(() => {
    latestWordsRef.current = words;
  }, [words]);
  useEffect(() => {
    latestProfileRef.current = profile;
  }, [profile]);
  useEffect(() => {
    latestSettingsRef.current = settings;
  }, [settings]);

  // Support one-tap setup URL (?gas=...&pin=...) and strip params immediately
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const gas = params.get('gas')?.trim();
    const pin = params.get('pin')?.trim();
    if (gas) {
      setSettings((prev) => ({
        ...prev,
        gasUrl: gas,
        syncPin: pin !== null && pin !== undefined ? pin : prev.syncPin,
      }));
      window.history.replaceState({}, '', window.location.pathname);
      setSyncMessage('✅ 已自動套用雲端同步設定，正在同步 Google Sheets...');
    }
  }, []);

  // Detect iPhone Safari (not yet added to Home Screen)
  useEffect(() => {
    const ua = navigator.userAgent || '';
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((navigator as unknown as { standalone?: boolean }).standalone);
    const dismissed = localStorage.getItem('plumowl_ios_hint_dismissed') === '1';
    if (isIos && !isStandalone && !dismissed) {
      setShowIosInstallHint(true);
    }
  }, []);

  // Persist to localStorage
  useEffect(() => saveWords(words), [words]);
  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => saveProfile(profile), [profile]);

  // Apply Dark Mode class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
  }, [settings.darkMode]);

  // Detect local .env Gemini middleware (only on localhost dev)
  useEffect(() => {
    checkLocalGeminiAvailable().then(setHasLocalGemini);
  }, []);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const langWords = useMemo(
    () => words.filter((w) => w.lang === settings.activeLang),
    [words, settings.activeLang]
  );

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    langWords.forEach((w) => w.tags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [langWords]);

  useEffect(() => {
    setSelectedTag('ALL');
  }, [settings.activeLang]);

  const dueCount = useMemo(() => langWords.filter((w) => isWordDue(w)).length, [langWords]);
  const newCount = useMemo(() => langWords.filter((w) => isWordNew(w)).length, [langWords]);
  const weakCount = useMemo(() => langWords.filter((w) => w.wrongCount > 0).length, [langWords]);
  const germanNounCount = useMemo(
    () => langWords.filter((w) => w.lang === 'de' && Boolean(w.article)).length,
    [langWords]
  );

  const todayLog = profile.history[getTodayKey()] || { reviewed: 0, correct: 0, wrong: 0, xp: 0 };

  const startStudy = (mode: StudyMode, onlyWeak = false) => {
    const queue = buildStudyQueue(langWords, {
      dailyNewGoal: settings.dailyNewGoal,
      maxSessionSize: 12,
      tagFilter: selectedTag,
      onlyWeak,
      onlyGermanNouns: mode === 'article',
    });

    if (queue.length === 0) {
      window.alert(
        mode === 'article'
          ? '目前沒有帶定冠詞 (der/die/das) 的德文名詞可以練習，先新增幾個德文名詞吧！'
          : '目前篩選條件下沒有可練習的單字，請切換標籤或新增單字。'
      );
      return;
    }

    setActiveSession({ mode, queue });
  };

  const runSync = async (overrideSettings?: AppSettings, silent = false) => {
    const targetSettings = overrideSettings || latestSettingsRef.current;
    if (!targetSettings.gasUrl.trim() || syncingRef.current) return;
    syncingRef.current = true;
    setSyncing(true);
    if (!silent) setSyncMessage('');
    try {
      const result = await syncWithGoogleAppsScript(
        targetSettings,
        latestWordsRef.current,
        latestProfileRef.current
      );
      dirtyRef.current = false;
      setWords(result.words);
      setProfile(result.profile);
      setSettings((prev) => ({ ...prev, lastSyncedAt: result.syncedAt }));
      setSyncMessage(`✅ ${result.summary}`);
    } catch (err) {
      setSyncMessage(`❌ ${err instanceof Error ? err.message : '同步失敗'}`);
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  };

  // Auto-sync once when app launches (or right after a valid GAS /exec URL + PIN is ready)
  useEffect(() => {
    const url = settings.gasUrl.trim();
    const isValidGas = url.startsWith('https://script.google.com/') && url.endsWith('/exec');
    if (!isValidGas) return;
    const syncKey = `${url}::${settings.syncPin.trim()}`;
    if (initialSyncDoneRef.current !== syncKey) {
      initialSyncDoneRef.current = syncKey;
      runSync(settings, true);
    }
  }, [settings.gasUrl, settings.syncPin]);

  // Auto-sync 2.5s after any word or study progress change
  useEffect(() => {
    if (!dirtyRef.current || !settings.gasUrl.trim()) return;
    const timer = window.setTimeout(() => {
      runSync(undefined, true);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [words, profile, settings.gasUrl, settings.syncPin]);

  const handleRateWord = (wordId: string, rating: SrsRating, xpGain: number) => {
    dirtyRef.current = true;
    setWords((prev) => prev.map((w) => (w.id === wordId ? applySrsReview(w, rating) : w)));
    setProfile((prev) => recordStudyOutcome(prev, rating !== 'again', xpGain));
  };

  const handleUpdateWordExample = (
    wordId: string,
    levelKey: string,
    example: string,
    exampleZh: string
  ) => {
    dirtyRef.current = true;
    const now = Date.now();
    setWords((prev) =>
      prev.map((w) =>
        w.id === wordId
          ? {
              ...w,
              example,
              exampleZh,
              exampleLevel: levelKey,
              exampleByLevel: {
                ...(w.exampleByLevel || {}),
                [levelKey]: { example, exampleZh },
              },
              updatedAt: now,
            }
          : w
      )
    );
  };

  const handleBulkImport = (imported: VocabWord[]) => {
    dirtyRef.current = true;
    let added = 0;
    let updated = 0;
    setWords((prev) => {
      const map = new Map<string, VocabWord>();
      const keyOf = (w: VocabWord) => `${w.lang}::${w.word.trim().toLowerCase()}`;
      prev.forEach((w) => map.set(keyOf(w), w));

      imported.forEach((item) => {
        const k = keyOf(item);
        const exist = map.get(k);
        if (exist) {
          updated += 1;
          map.set(k, {
            ...exist,
            meaning: item.meaning || exist.meaning,
            article: item.article || exist.article,
            plural: item.plural || exist.plural,
            verbForms: item.verbForms || exist.verbForms,
            synonyms: item.synonyms || exist.synonyms,
            antonyms: item.antonyms || exist.antonyms,
            phonetic: item.phonetic || exist.phonetic,
            emoji: item.emoji || exist.emoji,
            mnemonic: item.mnemonic || exist.mnemonic,
            example: item.example || exist.example,
            exampleZh: item.exampleZh || exist.exampleZh,
            tags: Array.from(new Set([...exist.tags, ...item.tags])),
            seenCount: Math.max(exist.seenCount, item.seenCount),
            correctCount: Math.max(exist.correctCount, item.correctCount),
            wrongCount: Math.max(exist.wrongCount, item.wrongCount),
            updatedAt: Date.now(),
          });
        } else {
          added += 1;
          map.set(k, item);
        }
      });

      return Array.from(map.values());
    });
    return { added, updated };
  };

  const handleSyncNow = async () => {
    await runSync(undefined, false);
  };

  // ==================== ACTIVE STUDY SESSION ====================
  if (activeSession) {
    return (
      <div className="min-h-dvh bg-[#F7F4FC] dark:bg-[#13111C] safe-top">
        <StudyArena
          mode={activeSession.mode}
          queue={activeSession.queue}
          allLangWords={langWords}
          settings={settings}
          onRateWord={handleRateWord}
          onUpdateWordExample={handleUpdateWordExample}
          onChangeToeic={(lv: ToeicLevel) => updateSettings({ toeicLevel: lv })}
          onChangeGerman={(lv: GermanLevel) => updateSettings({ germanLevel: lv })}
          onExit={() => setActiveSession(null)}
        />
      </div>
    );
  }

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: '首頁闖關', icon: <Home className="w-5 h-5" /> },
    { id: 'words', label: '單字庫', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'stats', label: '學習統計', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'settings', label: '設定同步', icon: <Settings className="w-5 h-5" /> },
  ];

  const greetingText =
    dueCount > 0
      ? `嗨！今天有 ${dueCount} 個到期複習單字等著你，紫梟陪你刷起來！`
      : newCount > 0
      ? `複習清零啦！還有 ${newCount} 個新單字可以開箱挑戰！`
      : `太神了！全部單字都複習過了，來一局隨機加練拿 XP 吧！`;

  return (
    <div className="min-h-dvh flex flex-col md:flex-row bg-[#F7F4FC] dark:bg-[#13111C]">
      {/* ==================== DESKTOP SIDEBAR ==================== */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white dark:bg-[#1A1628] border-r-2 border-slate-200/80 dark:border-slate-800 p-4 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <PurpleOwl mood="happy" size={50} />
            <div>
              <div className="text-xl font-black text-owl-700 dark:text-owl-300 leading-none">
                紫梟單字
              </div>
              <div className="text-[11px] font-extrabold text-slate-400 mt-1">
                PlumOwl · 英德雙語
              </div>
            </div>
          </div>

          {/* Language Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-slate-100 dark:bg-[#120F1D]">
            {(['en', 'de'] as LangCode[]).map((lc) => (
              <button
                key={lc}
                type="button"
                onClick={() => updateSettings({ activeLang: lc })}
                className={`py-2 rounded-xl font-black text-xs transition-all ${
                  settings.activeLang === lc
                    ? 'bg-owl-600 text-white shadow-[0_3px_0_0_#581C87]'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {lc === 'en' ? '🇺🇸 英文' : '🇩🇪 德文'}
              </button>
            ))}
          </div>

          {/* Nav Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-black text-sm transition-all ${
                    active
                      ? 'bg-owl-100 dark:bg-owl-950/70 text-owl-700 dark:text-owl-200 border-2 border-owl-300 dark:border-owl-800'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 border-2 border-transparent'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Streak + Sync */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-3 py-2.5 rounded-2xl bg-owl-50 dark:bg-owl-950/40 text-xs font-black">
            <span className="flex items-center gap-1 text-orange-500">
              <Flame className="w-4 h-4 fill-orange-500" /> {profile.streak} 天
            </span>
            <span className="flex items-center gap-1 text-amber-500">
              <Zap className="w-4 h-4 fill-amber-500" /> {profile.totalXp} XP
            </span>
          </div>

          {settings.gasUrl ? (
            <button
              type="button"
              onClick={handleSyncNow}
              disabled={syncing}
              className="btn-duo-ghost w-full py-2.5 text-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? '同步中...' : '同步 Google Sheets'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="btn-duo-ghost w-full py-2.5 text-xs text-owl-600"
            >
              <Cloud className="w-3.5 h-3.5" /> 設定雲端同步
            </button>
          )}
        </div>
      </aside>

      {/* ==================== MOBILE TOP BAR (iPhone 17 Pro Max Dynamic Island Safe) ==================== */}
      <header className="md:hidden sticky top-0 z-30 bg-white/90 dark:bg-[#1A1628]/90 backdrop-blur-md border-b-2 border-slate-200/80 dark:border-slate-800 safe-top px-4 pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(['en', 'de'] as LangCode[]).map((lc) => (
              <button
                key={lc}
                type="button"
                onClick={() => updateSettings({ activeLang: lc })}
                className={`px-3 py-1.5 rounded-xl font-black text-xs transition ${
                  settings.activeLang === lc
                    ? 'bg-owl-600 text-white shadow-[0_2px_0_0_#581C87]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {lc === 'en' ? '🇺🇸 英文' : '🇩🇪 德文'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 text-xs font-black">
            <span className="flex items-center gap-1 text-orange-500">
              <Flame className="w-4 h-4 fill-orange-500" /> {profile.streak}
            </span>
            <span className="flex items-center gap-1 text-amber-500">
              <Zap className="w-4 h-4 fill-amber-500" /> {todayLog.xp}
            </span>
            {settings.gasUrl && (
              <button
                type="button"
                onClick={handleSyncNow}
                disabled={syncing}
                aria-label="同步"
                className="p-1.5 rounded-xl bg-owl-100 dark:bg-owl-950 text-owl-600 dark:text-owl-300"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ==================== MAIN CONTENT AREA ==================== */}
      <main className="flex-1 md:pl-64 pb-24 md:pb-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
          {activeTab === 'home' && (
            <div className="space-y-5">
              {/* iPhone Safari Install Hint Banner */}
              {showIosInstallHint && (
                <div className="p-3.5 rounded-2xl bg-owl-100 dark:bg-owl-950/80 border-2 border-owl-300 dark:border-owl-800 flex items-center justify-between gap-3 animate-pop">
                  <div className="text-xs font-extrabold text-owl-900 dark:text-owl-100 leading-relaxed">
                    📱 <strong>加入 iPhone 主畫面變成專屬 App：</strong>點擊 Safari 下方「分享 ↑」→ 選擇「加入主畫面」，即可全螢幕＋離線使用！
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.setItem('plumowl_ios_hint_dismissed', '1');
                      setShowIosInstallHint(false);
                    }}
                    className="shrink-0 text-xs font-black px-2.5 py-1 rounded-xl bg-owl-600 text-white"
                  >
                    知道了
                  </button>
                </div>
              )}

              {/* Hero Banner with Purple Owl */}
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-owl-700 via-owl-600 to-fuchsia-600 text-white p-5 sm:p-6 shadow-[0_6px_0_0_#4C1D95]">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <PurpleOwl mood={dueCount === 0 ? 'celebrate' : 'happy'} size={108} />
                  <div className="text-center sm:text-left flex-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-black bg-white/20 backdrop-blur px-3 py-1 rounded-full mb-2">
                      <Sparkles className="w-3.5 h-3.5" />
                      {settings.activeLang === 'en'
                        ? `英文模式 · TOEIC ${settings.toeicLevel}`
                        : `德文模式 · CEFR ${settings.germanLevel}`}
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black leading-tight">
                      {greetingText}
                    </h1>
                    <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-2 text-xs font-extrabold">
                      <span className="px-3 py-1 rounded-xl bg-black/20">
                        今日已完成 {todayLog.reviewed} / {settings.dailyReviewGoal} 題
                      </span>
                      <span className="px-3 py-1 rounded-xl bg-black/20">
                        本語系共 {langWords.length} 字
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Instant TOEIC / German Level Adjuster */}
              <LevelQuickBar
                lang={settings.activeLang}
                settings={settings}
                onChangeToeic={(lv) => updateSettings({ toeicLevel: lv })}
                onChangeGerman={(lv) => updateSettings({ germanLevel: lv })}
              />

              {/* Tag Filter Pills */}
              {availableTags.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setSelectedTag('ALL')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-black shrink-0 transition ${
                      selectedTag === 'ALL'
                        ? 'bg-owl-600 text-white shadow-[0_2px_0_0_#581C87]'
                        : 'bg-white dark:bg-[#1E1A2E] text-slate-500 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    全部主題 ({langWords.length})
                  </button>
                  {availableTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(tag)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-black shrink-0 transition ${
                        selectedTag === tag
                          ? 'bg-owl-600 text-white shadow-[0_2px_0_0_#581C87]'
                          : 'bg-white dark:bg-[#1E1A2E] text-slate-500 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}

              {/* 4 Duolingo Study Mode Mission Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <MissionCard
                  icon={<Layers className="w-6 h-6" />}
                  badge={`待複習 ${dueCount} · 新字 ${newCount}`}
                  title="🃏 圖文翻卡 SRS"
                  description="看視覺圖示＋發音主動回憶，單手四段評分推進遺忘曲線，並可即時切換例句難度。"
                  buttonLabel="開始翻卡記憶"
                  buttonCls="btn-duo-purple"
                  accentCls="from-owl-100 to-fuchsia-100 dark:from-owl-950/70 dark:to-purple-950/50 text-owl-700 dark:text-owl-300"
                  onClick={() => startStudy('flashcard')}
                />

                <MissionCard
                  icon={<Target className="w-6 h-6" />}
                  badge="Duolingo 連擊加倍 XP"
                  title="🎯 圖文四選一闖關"
                  description="聽發音看單字，從四張圖文卡片中快速選出正確中文，連對越高經驗值越多！"
                  buttonLabel="開始四選一"
                  buttonCls="btn-duo-green"
                  accentCls="from-emerald-100 to-lime-100 dark:from-emerald-950/70 dark:to-green-950/50 text-emerald-700 dark:text-emerald-300"
                  onClick={() => startStudy('quiz')}
                />

                {settings.activeLang === 'de' && (
                  <MissionCard
                    icon={<Sparkles className="w-6 h-6" />}
                    badge={`共 ${germanNounCount} 個德文名詞`}
                    title="🇩🇪 德文冠詞快閃"
                    description="藍 der / 紅 die / 綠 das 三色大按鈕極速特訓，徹底征服德文陰陽中性！"
                    buttonLabel="挑戰 der / die / das"
                    buttonCls="btn-duo-blue"
                    accentCls="from-sky-100 to-cyan-100 dark:from-sky-950/70 dark:to-cyan-950/50 text-sky-700 dark:text-sky-300"
                    onClick={() => startStudy('article')}
                  />
                )}

                <MissionCard
                  icon={<Keyboard className="w-6 h-6" />}
                  badge={settings.activeLang === 'de' ? '內建 ä ö ü ß 鍵盤' : '聽音拼寫強化'}
                  title="⌨️ 拼字＆聽寫挑戰"
                  description="看中文與發音拼出正確單字，徹底杜絕「只會認不會寫」的盲點！"
                  buttonLabel="開始拼字特訓"
                  buttonCls="btn-duo-orange"
                  accentCls="from-amber-100 to-orange-100 dark:from-amber-950/70 dark:to-orange-950/50 text-amber-700 dark:text-amber-300"
                  onClick={() => startStudy('spelling')}
                />

                {weakCount > 0 && (
                  <MissionCard
                    icon={<Flame className="w-6 h-6" />}
                    badge={`${weakCount} 個曾答錯單字`}
                    title="🔥 頑固錯題消滅戰"
                    description="系統自動挑出答錯次數最高的單字集中火力攻克，快速拉高正確率！"
                    buttonLabel="開刷錯題"
                    buttonCls="btn-duo-red"
                    accentCls="from-rose-100 to-pink-100 dark:from-rose-950/70 dark:to-pink-950/50 text-rose-700 dark:text-rose-300"
                    onClick={() => startStudy('quiz', true)}
                  />
                )}
              </div>
            </div>
          )}

          {activeTab === 'words' && (
            <WordManager
              words={words}
              settings={settings}
              onAddWord={(w) => {
                dirtyRef.current = true;
                setWords((prev) => [w, ...prev]);
              }}
              onUpdateWord={(updated) => {
                dirtyRef.current = true;
                setWords((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
              }}
              onDeleteWord={(id) => {
                dirtyRef.current = true;
                setWords((prev) => prev.filter((w) => w.id !== id));
              }}
              onBulkImport={handleBulkImport}
              onUpdateWordExample={handleUpdateWordExample}
              onChangeToeic={(lv) => updateSettings({ toeicLevel: lv })}
              onChangeGerman={(lv) => updateSettings({ germanLevel: lv })}
            />
          )}

          {activeTab === 'stats' && (
            <StatsDashboard
              words={words}
              profile={profile}
              activeLang={settings.activeLang}
              onStartWeakPractice={() => startStudy('quiz', true)}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              words={words}
              profile={profile}
              syncing={syncing}
              syncMessage={syncMessage}
              hasLocalGemini={hasLocalGemini}
              onUpdateSettings={updateSettings}
              onSyncNow={handleSyncNow}
              onRestoreBackup={(restoredWords, restoredProfile) => {
                setWords(restoredWords);
                if (restoredProfile) setProfile(restoredProfile);
              }}
            />
          )}
        </div>
      </main>

      {/* ==================== MOBILE BOTTOM NAV (Thumb-Zone for iPhone 17 Pro Max) ==================== */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#1A1628]/95 backdrop-blur-md border-t-2 border-slate-200 dark:border-slate-800 safe-bottom px-2 pt-1.5">
        <div className="grid grid-cols-4 gap-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl transition ${
                  active
                    ? 'text-owl-600 dark:text-owl-300 bg-owl-50 dark:bg-owl-950/60'
                    : 'text-slate-400'
                }`}
              >
                {item.icon}
                <span className="text-[11px] font-black">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

const MissionCard: React.FC<{
  icon: React.ReactNode;
  badge: string;
  title: string;
  description: string;
  buttonLabel: string;
  buttonCls: string;
  accentCls: string;
  onClick: () => void;
}> = ({ icon, badge, title, description, buttonLabel, buttonCls, accentCls, onClick }) => (
  <div className="card-duo p-5 flex flex-col justify-between gap-4">
    <div>
      <div className="flex items-center justify-between gap-2 mb-3">
        <div
          className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${accentCls} flex items-center justify-center`}
        >
          {icon}
        </div>
        <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          {badge}
        </span>
      </div>
      <h3 className="text-lg font-black text-slate-900 dark:text-white">{title}</h3>
      <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
        {description}
      </p>
    </div>

    <button type="button" onClick={onClick} className={`${buttonCls} w-full py-3 text-sm`}>
      {buttonLabel}
    </button>
  </div>
);

export default App;
