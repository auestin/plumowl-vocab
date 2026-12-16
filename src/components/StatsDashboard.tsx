import React, { useMemo, useState } from 'react';
import { AlertTriangle, Award, BarChart3, CheckCircle2, Flame, Zap } from 'lucide-react';
import type { LangCode, StudyProfile, VocabWord } from '../types';
import { getAccuracy, getTodayKey, isWordMastered } from '../utils/srs';
import { ArticleBadge } from './ArticleBadge';
import { PurpleOwl } from './PurpleOwl';

interface StatsDashboardProps {
  words: VocabWord[];
  profile: StudyProfile;
  activeLang: LangCode;
  onStartWeakPractice: () => void;
}

export const StatsDashboard: React.FC<StatsDashboardProps> = ({
  words,
  profile,
  activeLang,
  onStartWeakPractice,
}) => {
  const [scope, setScope] = useState<'active' | 'all'>('active');

  const scopedWords = useMemo(
    () => (scope === 'all' ? words : words.filter((w) => w.lang === activeLang)),
    [words, scope, activeLang]
  );

  const summary = useMemo(() => {
    const totalSeen = scopedWords.reduce((sum, w) => sum + (w.seenCount || 0), 0);
    const totalCorrect = scopedWords.reduce((sum, w) => sum + (w.correctCount || 0), 0);
    const totalWrong = scopedWords.reduce((sum, w) => sum + (w.wrongCount || 0), 0);
    const mastered = scopedWords.filter((w) => isWordMastered(w)).length;
    const accuracy = totalSeen > 0 ? Math.round((totalCorrect / totalSeen) * 100) : 0;
    return { totalSeen, totalCorrect, totalWrong, mastered, accuracy };
  }, [scopedWords]);

  const last7Days = useMemo(() => {
    const days: { key: string; label: string; reviewed: number; xp: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = getTodayKey(d);
      const log = profile.history[key];
      days.push({
        key,
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        reviewed: log?.reviewed || 0,
        xp: log?.xp || 0,
      });
    }
    return days;
  }, [profile.history]);

  const maxDayRev = Math.max(10, ...last7Days.map((d) => d.reviewed));

  const topWrongWords = useMemo(
    () =>
      scopedWords
        .filter((w) => w.wrongCount > 0)
        .sort((a, b) => b.wrongCount - a.wrongCount || getAccuracy(a) - getAccuracy(b))
        .slice(0, 8),
    [scopedWords]
  );

  const rankedBySeen = useMemo(
    () =>
      [...scopedWords].sort(
        (a, b) => b.seenCount - a.seenCount || b.wrongCount - a.wrongCount
      ),
    [scopedWords]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <PurpleOwl mood={summary.accuracy >= 80 ? 'celebrate' : 'happy'} size={64} />
          <div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">單字學習統計報表</h2>
            <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
              追蹤每個單字的出現次數、答對次數、答錯次數與正確率
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setScope((s) => (s === 'active' ? 'all' : 'active'))}
          className="btn-duo-ghost px-4 py-2 text-xs"
        >
          {scope === 'active'
            ? activeLang === 'en'
              ? '範圍：🇺🇸 英文單字'
              : '範圍：🇩🇪 德文單字'
            : '範圍：英德全部'}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card-duo p-4">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-400">
            <Flame className="w-4 h-4 text-orange-500" /> 連續天數
          </div>
          <div className="text-3xl font-black text-orange-500 mt-1">{profile.streak} 天</div>
        </div>

        <div className="card-duo p-4">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-400">
            <Zap className="w-4 h-4 text-amber-500" /> 累計經驗
          </div>
          <div className="text-3xl font-black text-amber-500 mt-1">{profile.totalXp} XP</div>
        </div>

        <div className="card-duo p-4">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-duo-green" /> 累計對 / 錯
          </div>
          <div className="text-2xl font-black mt-1">
            <span className="text-duo-green">{summary.totalCorrect}</span>
            <span className="text-slate-300 mx-1">/</span>
            <span className="text-duo-red">{summary.totalWrong}</span>
          </div>
          <div className="text-[11px] font-bold text-slate-400">
            總出現 {summary.totalSeen} 次 · 正確率 {summary.accuracy}%
          </div>
        </div>

        <div className="card-duo p-4">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-400">
            <Award className="w-4 h-4 text-owl-600" /> 已熟記單字
          </div>
          <div className="text-3xl font-black text-owl-600 dark:text-owl-300 mt-1">
            {summary.mastered}
            <span className="text-sm text-slate-400 font-bold"> / {scopedWords.length}</span>
          </div>
        </div>
      </div>

      {/* 7-Day Activity Chart */}
      <div className="card-duo p-5">
        <div className="flex items-center gap-2 font-black text-slate-800 dark:text-white mb-4">
          <BarChart3 className="w-5 h-5 text-owl-600" /> 最近 7 天複習量
        </div>
        <div className="grid grid-cols-7 gap-2 items-end h-36">
          {last7Days.map((d) => {
            const pct = Math.max(8, Math.round((d.reviewed / maxDayRev) * 100));
            return (
              <div key={d.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-[11px] font-black text-owl-600 dark:text-owl-300">
                  {d.reviewed > 0 ? d.reviewed : ''}
                </span>
                <div className="w-full max-w-[36px] bg-slate-100 dark:bg-slate-800 rounded-xl h-24 flex items-end overflow-hidden p-0.5">
                  <div
                    className={`w-full rounded-lg transition-all ${
                      d.reviewed > 0
                        ? 'bg-gradient-to-t from-owl-600 to-fuchsia-400'
                        : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="text-[11px] font-bold text-slate-400">{d.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Wrong Words */}
      {topWrongWords.length > 0 && (
        <div className="card-duo p-5 border-rose-200 dark:border-rose-900/70">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 font-black text-rose-600 dark:text-rose-300">
              <AlertTriangle className="w-5 h-5" /> 頑固錯題榜（最常答錯）
            </div>
            <button
              type="button"
              onClick={onStartWeakPractice}
              className="btn-duo-red px-3.5 py-2 text-xs"
            >
              立即針對錯題特訓
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {topWrongWords.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xl">{w.emoji}</span>
                  <ArticleBadge article={w.article} size="sm" />
                  <div className="truncate">
                    <div className="font-black text-sm text-slate-900 dark:text-white truncate">
                      {w.word}
                    </div>
                    <div className="text-xs font-bold text-slate-500 truncate">{w.meaning}</div>
                  </div>
                </div>
                <div className="text-right shrink-0 text-xs font-black">
                  <div className="text-rose-600 dark:text-rose-300">錯 {w.wrongCount} 次</div>
                  <div className="text-slate-400">
                    出現 {w.seenCount} · 對 {w.correctCount}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full Per-Word Statistics Table */}
      <div className="card-duo p-5">
        <div className="font-black text-slate-800 dark:text-white mb-3">
          全部單字明細統計（出現 / 答對 / 答錯 / 正確率）
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b-2 border-slate-100 dark:border-slate-800 text-xs font-black text-slate-400">
                <th className="py-2 pr-3">單字</th>
                <th className="py-2 px-2">釋義</th>
                <th className="py-2 px-2 text-center">出現</th>
                <th className="py-2 px-2 text-center text-emerald-600">答對</th>
                <th className="py-2 px-2 text-center text-rose-500">答錯</th>
                <th className="py-2 pl-2 text-right">正確率</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-bold">
              {rankedBySeen.map((w) => {
                const acc = getAccuracy(w);
                return (
                  <tr key={w.id} className="hover:bg-owl-50/40 dark:hover:bg-owl-950/20">
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span>{w.emoji}</span>
                        <ArticleBadge article={w.article} size="sm" />
                        <span className="font-black text-slate-900 dark:text-white">{w.word}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-slate-500 dark:text-slate-400 max-w-[180px] truncate">
                      {w.meaning}
                    </td>
                    <td className="py-2.5 px-2 text-center">{w.seenCount}</td>
                    <td className="py-2.5 px-2 text-center text-emerald-600 dark:text-emerald-400">
                      {w.correctCount}
                    </td>
                    <td className="py-2.5 px-2 text-center text-rose-500 dark:text-rose-400">
                      {w.wrongCount}
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      {w.seenCount > 0 ? (
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-black ${
                            acc >= 80
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                              : acc >= 50
                              ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                              : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {acc}%
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">未背</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
