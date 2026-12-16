import type { AppSettings, StudyProfile, VocabWord } from '../types';

export interface SyncResult {
  words: VocabWord[];
  profile: StudyProfile;
  syncedAt: number;
  summary: string;
}

function mergeWords(local: VocabWord[], remote: VocabWord[]): VocabWord[] {
  const map = new Map<string, VocabWord>();

  const keyOf = (w: VocabWord) => `${w.lang}::${w.word.trim().toLowerCase()}`;

  for (const w of remote) {
    map.set(keyOf(w), w);
  }

  for (const lw of local) {
    const k = keyOf(lw);
    const rw = map.get(k);
    if (!rw) {
      map.set(k, lw);
    } else {
      // Keep newer content, while preserving the highest cumulative study stats
      const newer = (lw.updatedAt || 0) >= (rw.updatedAt || 0) ? lw : rw;
      const older = newer === lw ? rw : lw;
      map.set(k, {
        ...older,
        ...newer,
        seenCount: Math.max(lw.seenCount || 0, rw.seenCount || 0),
        correctCount: Math.max(lw.correctCount || 0, rw.correctCount || 0),
        wrongCount: Math.max(lw.wrongCount || 0, rw.wrongCount || 0),
        exampleByLevel: {
          ...(older.exampleByLevel || {}),
          ...(newer.exampleByLevel || {}),
        },
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

function mergeProfiles(local: StudyProfile, remote?: Partial<StudyProfile>): StudyProfile {
  if (!remote) return local;
  const history = { ...(remote.history || {}), ...(local.history || {}) };
  for (const day of Object.keys(remote.history || {})) {
    const r = remote.history?.[day];
    const l = local.history?.[day];
    if (r && l) {
      history[day] = {
        reviewed: Math.max(r.reviewed, l.reviewed),
        correct: Math.max(r.correct, l.correct),
        wrong: Math.max(r.wrong, l.wrong),
        xp: Math.max(r.xp, l.xp),
      };
    }
  }
  return {
    streak: Math.max(local.streak || 0, remote.streak || 0),
    lastStudyDate:
      (local.lastStudyDate || '') >= (remote.lastStudyDate || '')
        ? local.lastStudyDate
        : remote.lastStudyDate || '',
    totalXp: Math.max(local.totalXp || 0, remote.totalXp || 0),
    history,
  };
}

export async function syncWithGoogleAppsScript(
  settings: AppSettings,
  localWords: VocabWord[],
  localProfile: StudyProfile
): Promise<SyncResult> {
  const url = settings.gasUrl.trim();
  if (!url) {
    throw new Error('請先在設定頁填入 Google Apps Script Web App 網址');
  }

  // Step 1: Pull remote state
  const pullRes = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'pull',
      pin: settings.syncPin.trim(),
    }),
  });

  const pullData = await pullRes.json();
  if (!pullRes.ok || !pullData.ok) {
    throw new Error(pullData.error || '無法從 Google Sheets 讀取資料，請檢查網址或 PIN 碼');
  }

  const remoteWords: VocabWord[] = Array.isArray(pullData.words) ? pullData.words : [];
  const mergedWords = mergeWords(localWords, remoteWords);
  const mergedProfile = mergeProfiles(localProfile, pullData.profile);

  // Step 2: Push merged state back so Google Sheets stays 100% up-to-date
  const pushRes = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'push',
      pin: settings.syncPin.trim(),
      words: mergedWords,
      profile: mergedProfile,
    }),
  });

  const pushData = await pushRes.json();
  if (!pushRes.ok || !pushData.ok) {
    throw new Error(pushData.error || '寫回 Google Sheets 失敗');
  }

  const syncedAt = Date.now();
  return {
    words: mergedWords,
    profile: mergedProfile,
    syncedAt,
    summary: `同步完成！共整合 ${mergedWords.length} 個單字（雲端原有 ${remoteWords.length} 字）`,
  };
}
