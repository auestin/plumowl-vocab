import type { AppSettings, GermanArticle, LangCode } from '../types';
import { getActiveLevelKey, getActiveLevelOption } from './storage';

export interface EnrichedWordPayload {
  word: string;
  meaning: string;
  partOfSpeech: string;
  phonetic: string;
  emoji: string;
  mnemonic: string;
  article: GermanArticle;
  plural: string;
  verbForms: string;
  synonyms: string;
  antonyms: string;
  example: string;
  exampleZh: string;
  exampleLevel: string;
  tags: string[];
  source: 'gemini-gas' | 'gemini-local' | 'gemini-device' | 'free-dict';
}

export interface RegeneratedExamplePayload {
  example: string;
  exampleZh: string;
  exampleLevel: string;
  source: 'gemini-gas' | 'gemini-local' | 'gemini-device';
}

let cachedLocalStatus: boolean | null = null;

export async function checkLocalGeminiAvailable(): Promise<boolean> {
  if (cachedLocalStatus !== null) return cachedLocalStatus;
  if (!import.meta.env.DEV) {
    cachedLocalStatus = false;
    return false;
  }
  try {
    const res = await fetch('/api/local-status');
    if (!res.ok) {
      cachedLocalStatus = false;
      return false;
    }
    const data = await res.json();
    cachedLocalStatus = Boolean(data.hasLocalGeminiKey);
    return cachedLocalStatus;
  } catch {
    cachedLocalStatus = false;
    return false;
  }
}

async function callGeminiPrompt(
  prompt: string,
  settings: AppSettings
): Promise<{ text: string; source: 'gemini-gas' | 'gemini-local' | 'gemini-device' }> {
  // 1. Prefer Google Apps Script secure backend if configured
  if (settings.gasUrl.trim()) {
    const res = await fetch(settings.gasUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'gemini',
        pin: settings.syncPin.trim(),
        prompt,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'Google Apps Script Gemini 呼叫失敗');
    }
    return { text: data.text, source: 'gemini-gas' };
  }

  // 2. Local Vite dev server proxy reading .env on localhost (never bundled to GitHub Pages)
  const hasLocal = await checkLocalGeminiAvailable();
  if (hasLocal) {
    const res = await fetch('/api/local-gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || '本機 Gemini API 呼叫失敗');
    }
    return { text: data.text, source: 'gemini-local' };
  }

  // 3. Direct call using the user's private on-device Gemini API key (stored ONLY in localStorage)
  const deviceKey = (settings.localGeminiKey || '')
    .trim()
    .replace(/^GOOGLE_API_KEY\s*=\s*/i, '')
    .replace(/^["']|["']$/g, '')
    .trim();
  if (deviceKey) {
    const models = [
      'gemini-2.5-flash-lite',
      'gemini-3.5-flash-lite',
      'gemini-2.5-flash',
      'gemini-3.8-flash',
      'gemini-flash-lite-latest',
      'gemini-flash-latest',
    ];
    let lastErr = '';
    for (const model of models) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(deviceKey)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.4,
          },
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        return { text, source: 'gemini-device' };
      }
      lastErr = data?.error?.message || `HTTP ${res.status}`;
    }
    throw new Error(`Gemini API 呼叫失敗：${lastErr}`);
  }

  throw new Error('NO_GEMINI_BACKEND');
}

function parseJsonResponse<T>(rawText: string): T {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

export async function aiEnrichWord(
  rawWord: string,
  lang: LangCode,
  settings: AppSettings
): Promise<EnrichedWordPayload> {
  const cleanWord = rawWord.trim();
  const levelOpt = getActiveLevelOption(lang, settings);
  const levelKey = getActiveLevelKey(lang, settings);

  const prompt =
    lang === 'de'
      ? `You are a friendly German-Traditional Chinese vocabulary coach (Duolingo style).
Analyze the German word: "${cleanWord}".
Target example difficulty: ${levelOpt.promptGuide}

Return ONLY valid JSON with these exact keys:
{
  "word": "normalized German word without der/die/das (capitalize nouns properly)",
  "meaning": "concise Traditional Chinese meaning (繁體中文，1-3 meanings separated by ；)",
  "partOfSpeech": "n. / v. / adj. / adv. / phr.",
  "phonetic": "IPA pronunciation like /.../",
  "emoji": "single best visual emoji representing this word",
  "mnemonic": "1 fun short Traditional Chinese memory tip/mnemonic (記憶口訣，若有陰陽中性記憶法也寫進去)",
  "article": "der or die or das if noun, otherwise empty string",
  "plural": "German plural form with die (e.g. die Tische) if noun, otherwise empty string",
  "verbForms": "if verb: 3rd person present · Präteritum · Perfekt with hat/ist (e.g. fährt · fuhr · ist gefahren), otherwise empty string",
  "synonyms": "1-3 common German synonyms separated by ', ' (empty string if none naturally exist)",
  "antonyms": "1-3 common German antonyms separated by ', ' (empty string if none naturally exist)",
  "example": "1 natural German sentence using this word strictly matching ${levelOpt.shortLabel}",
  "exampleZh": "natural Traditional Chinese translation of the example sentence",
  "tags": ["1-2 short Traditional Chinese topic tags e.g. 生活, 旅遊, 商務, ${settings.germanLevel}"]
}`
      : `You are a friendly English-Traditional Chinese vocabulary coach (Duolingo style).
Analyze the English word: "${cleanWord}".
Target example difficulty: ${levelOpt.promptGuide}

Return ONLY valid JSON with these exact keys:
{
  "word": "normalized English word or phrase",
  "meaning": "concise Traditional Chinese meaning (繁體中文，1-3 meanings separated by ；)",
  "partOfSpeech": "n. / v. / adj. / adv. / phr.",
  "phonetic": "IPA pronunciation like /.../",
  "emoji": "single best visual emoji representing this word",
  "mnemonic": "1 fun short Traditional Chinese memory tip/word-root or phonetic hook (記憶口訣)",
  "article": "",
  "plural": "irregular plural if notable, otherwise empty string",
  "verbForms": "if verb: past · past participle, otherwise empty string",
  "synonyms": "1-3 common English synonyms separated by ', ' (empty string if none naturally exist)",
  "antonyms": "1-3 common English antonyms separated by ', ' (empty string if none naturally exist)",
  "example": "1 natural English sentence using this word strictly matching ${levelOpt.shortLabel}",
  "exampleZh": "natural Traditional Chinese translation of the example sentence",
  "tags": ["1-2 short Traditional Chinese topic tags e.g. 商務, 旅遊, TOEIC${settings.toeicLevel}"]
}`;

  try {
    const { text, source } = await callGeminiPrompt(prompt, settings);
    const parsed = parseJsonResponse<Partial<EnrichedWordPayload>>(text);
    const validArticle: GermanArticle =
      parsed.article === 'der' || parsed.article === 'die' || parsed.article === 'das'
        ? parsed.article
        : '';

    return {
      word: parsed.word || cleanWord,
      meaning: parsed.meaning || '',
      partOfSpeech: parsed.partOfSpeech || (lang === 'de' && validArticle ? 'n.' : ''),
      phonetic: parsed.phonetic || '',
      emoji: parsed.emoji || '✨',
      mnemonic: parsed.mnemonic || '',
      article: lang === 'de' ? validArticle : '',
      plural: parsed.plural || '',
      verbForms: parsed.verbForms || '',
      synonyms: Array.isArray(parsed.synonyms)
        ? parsed.synonyms.join(', ')
        : parsed.synonyms || '',
      antonyms: Array.isArray(parsed.antonyms)
        ? parsed.antonyms.join(', ')
        : parsed.antonyms || '',
      example: parsed.example || '',
      exampleZh: parsed.exampleZh || '',
      exampleLevel: levelKey,
      tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 3) : [],
      source,
    };
  } catch (err) {
    // Free public fallback for English when no GAS / local .env is configured
    if (err instanceof Error && err.message === 'NO_GEMINI_BACKEND' && lang === 'en') {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanWord)}`
      );
      if (res.ok) {
        const json = await res.json();
        const entry = json?.[0];
        const firstMeaning = entry?.meanings?.[0];
        const firstDef = firstMeaning?.definitions?.[0];
        return {
          word: entry?.word || cleanWord,
          meaning: firstDef?.definition || '(請填入繁體中文釋義)',
          partOfSpeech: firstMeaning?.partOfSpeech || '',
          phonetic: entry?.phonetic || entry?.phonetics?.find((p: { text?: string }) => p.text)?.text || '',
          emoji: '📖',
          mnemonic: '',
          article: '',
          plural: '',
          verbForms: '',
          synonyms: Array.isArray(firstMeaning?.synonyms)
            ? firstMeaning.synonyms.slice(0, 3).join(', ')
            : '',
          antonyms: Array.isArray(firstMeaning?.antonyms)
            ? firstMeaning.antonyms.slice(0, 3).join(', ')
            : '',
          example: firstDef?.example || '',
          exampleZh: '',
          exampleLevel: levelKey,
          tags: ['英文'],
          source: 'free-dict',
        };
      }
      throw new Error('尚未連結 Google Apps Script（線上版）或本機 .env，無法自動生成中文卡片。請先在「設定」頁貼上 GAS 網址，或於電腦端本機啟動。');
    }
    throw err;
  }
}

export async function aiRegenerateExample(
  word: string,
  lang: LangCode,
  meaning: string,
  settings: AppSettings
): Promise<RegeneratedExamplePayload> {
  const levelOpt = getActiveLevelOption(lang, settings);
  const levelKey = getActiveLevelKey(lang, settings);

  const prompt = `Create ONE brand-new natural ${lang === 'de' ? 'German' : 'English'} example sentence for the word "${word}" (meaning in Traditional Chinese: "${meaning}").
Strictly calibrate sentence length, vocabulary, and grammar complexity to: ${levelOpt.promptGuide}

Return ONLY valid JSON:
{
  "example": "the new ${lang === 'de' ? 'German' : 'English'} sentence",
  "exampleZh": "natural Traditional Chinese translation (繁體中文)"
}`;

  const { text, source } = await callGeminiPrompt(prompt, settings);
  const parsed = parseJsonResponse<{ example?: string; exampleZh?: string }>(text);
  if (!parsed.example) {
    throw new Error('AI 未回傳例句，請再試一次');
  }
  return {
    example: parsed.example,
    exampleZh: parsed.exampleZh || '',
    exampleLevel: levelKey,
    source,
  };
}
