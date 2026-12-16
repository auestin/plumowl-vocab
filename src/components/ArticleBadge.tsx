import React from 'react';
import type { GermanArticle, VocabWord } from '../types';
import { getAccuracy } from '../utils/srs';

export const ArticleBadge: React.FC<{ article: GermanArticle; size?: 'sm' | 'md' | 'lg' }> = ({
  article,
  size = 'md',
}) => {
  if (!article) return null;

  const colorMap: Record<Exclude<GermanArticle, ''>, string> = {
    der: 'bg-sky-500 text-white shadow-[0_2px_0_0_#0369A1]',
    die: 'bg-rose-500 text-white shadow-[0_2px_0_0_#BE123C]',
    das: 'bg-emerald-500 text-white shadow-[0_2px_0_0_#047857]',
  };

  const sizeMap = {
    sm: 'text-xs px-2 py-0.5 rounded-lg',
    md: 'text-sm px-2.5 py-0.5 rounded-xl',
    lg: 'text-lg px-3.5 py-1 rounded-xl',
  };

  return (
    <span className={`inline-block font-black tracking-wide ${colorMap[article]} ${sizeMap[size]}`}>
      {article}
    </span>
  );
};

export const WordStatsPills: React.FC<{
  word: Pick<VocabWord, 'seenCount' | 'correctCount' | 'wrongCount'>;
  compact?: boolean;
}> = ({ word, compact = false }) => {
  const acc = getAccuracy(word);
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1.5 ${
        compact ? 'text-[11px]' : 'text-xs'
      } font-extrabold`}
    >
      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
        出現 {word.seenCount || 0}
      </span>
      <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
        對 {word.correctCount || 0}
      </span>
      <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
        錯 {word.wrongCount || 0}
      </span>
      {word.seenCount > 0 && (
        <span
          className={`px-2 py-0.5 rounded-full ${
            acc >= 80
              ? 'bg-owl-100 dark:bg-owl-950/70 text-owl-700 dark:text-owl-300'
              : acc >= 50
              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
              : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
          }`}
        >
          {acc}%
        </span>
      )}
    </div>
  );
};
