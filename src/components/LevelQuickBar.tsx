import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import {
  GERMAN_LEVELS,
  TOEIC_LEVELS,
  type AppSettings,
  type GermanLevel,
  type LangCode,
  type ToeicLevel,
} from '../types';

interface LevelQuickBarProps {
  lang: LangCode;
  settings: AppSettings;
  onChangeToeic: (level: ToeicLevel) => void;
  onChangeGerman: (level: GermanLevel) => void;
  compact?: boolean;
}

export const LevelQuickBar: React.FC<LevelQuickBarProps> = ({
  lang,
  settings,
  onChangeToeic,
  onChangeGerman,
  compact = false,
}) => {
  const isEn = lang === 'en';
  const levels = isEn ? TOEIC_LEVELS : GERMAN_LEVELS;
  const activeValue = isEn ? settings.toeicLevel : settings.germanLevel;
  const currentMeta = levels.find((l) => l.value === activeValue) || levels[2];

  return (
    <div
      className={`rounded-2xl border-2 border-owl-200/80 dark:border-owl-900 bg-owl-50/70 dark:bg-owl-950/30 ${
        compact ? 'p-2.5' : 'p-3.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-owl-700 dark:text-owl-300">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{isEn ? 'TOEIC 例句難度等級' : '德文 CEFR 例句難度等級'}</span>
        </div>
        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
          {currentMeta.description}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {levels.map((lv) => {
          const active = lv.value === activeValue;
          return (
            <button
              key={lv.value}
              type="button"
              onClick={() =>
                isEn
                  ? onChangeToeic(lv.value as ToeicLevel)
                  : onChangeGerman(lv.value as GermanLevel)
              }
              className={`py-1.5 px-1 rounded-xl text-center font-extrabold text-xs transition-all ${
                active
                  ? 'bg-owl-600 text-white shadow-[0_3px_0_0_#581C87] -translate-y-[1px]'
                  : 'bg-white dark:bg-[#1E1A2E] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-owl-400'
              }`}
            >
              <div>{isEn ? lv.value : lv.value}</div>
              {!compact && (
                <div
                  className={`text-[10px] font-bold ${
                    active ? 'text-owl-100' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {lv.badge}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
