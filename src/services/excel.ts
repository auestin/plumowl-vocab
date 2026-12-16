import * as XLSX from 'xlsx';
import type { GermanArticle, LangCode, VocabWord } from '../types';
import { getAccuracy } from '../utils/srs';

const HEADER_ALIASES: Record<string, string[]> = {
  lang: ['lang', 'language', '語言', '語系'],
  word: ['word', '單字', '詞彙', 'vocabulary', 'term'],
  meaning: ['meaning', 'chinese', 'zh', '中文', '意思', '解釋', '釋義'],
  partOfSpeech: ['partofspeech', 'pos', '詞性'],
  phonetic: ['phonetic', 'ipa', '音標', '發音'],
  emoji: ['emoji', 'icon', '圖示', '表情'],
  imageUrl: ['imageurl', 'image', '圖片', '圖片網址'],
  mnemonic: ['mnemonic', 'note', '記憶口訣', '口訣', '筆記'],
  article: ['article', 'gender', '冠詞', '定冠詞', '陰陽中性'],
  plural: ['plural', '複數', '複數形'],
  verbForms: ['verbforms', 'verb', '動詞變化', '動詞三態'],
  synonyms: ['synonyms', 'synonym', '同義詞', '同義字', '近義詞'],
  antonyms: ['antonyms', 'antonym', '反義詞', '反義字', '相反詞'],
  example: ['example', 'sentence', '例句'],
  exampleZh: ['examplezh', 'example_zh', 'translation', '例句翻譯', '例句中文'],
  exampleLevel: ['examplelevel', 'level', '難度', '例句等級'],
  tags: ['tags', 'tag', '標籤', '分類'],
  seenCount: ['seencount', 'seen', '出現次數', '複習次數'],
  correctCount: ['correctcount', 'correct', '答對次數'],
  wrongCount: ['wrongcount', 'wrong', '答錯次數'],
};

function findFieldValue(row: Record<string, unknown>, field: keyof typeof HEADER_ALIASES): string {
  const aliases = HEADER_ALIASES[field];
  for (const key of Object.keys(row)) {
    const normalized = key.trim().toLowerCase().replace(/\s+/g, '');
    if (aliases.includes(normalized)) {
      const val = row[key];
      return val === undefined || val === null ? '' : String(val).trim();
    }
  }
  return '';
}

function normalizeArticle(val: string): GermanArticle {
  const lower = val.trim().toLowerCase();
  if (lower === 'der' || lower === 'die' || lower === 'das') return lower;
  return '';
}

function detectLang(rawLang: string, article: string, defaultLang: LangCode): LangCode {
  const l = rawLang.trim().toLowerCase();
  if (l === 'de' || l === 'german' || l.includes('德')) return 'de';
  if (l === 'en' || l === 'english' || l.includes('英')) return 'en';
  if (article) return 'de';
  return defaultLang;
}

export async function importExcelFile(
  file: File,
  defaultLang: LangCode,
  defaultLevelLabel: string
): Promise<VocabWord[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const now = Date.now();
  const imported: VocabWord[] = [];

  rows.forEach((row, idx) => {
    let rawWord = findFieldValue(row, 'word');
    if (!rawWord) return;

    let article = normalizeArticle(findFieldValue(row, 'article'));
    // Support German words pasted as "der Tisch" directly in the word column
    const articleMatch = rawWord.match(/^(der|die|das)\s+(.+)$/i);
    if (articleMatch && !article) {
      article = normalizeArticle(articleMatch[1]);
      rawWord = articleMatch[2].trim();
    }

    const lang = detectLang(findFieldValue(row, 'lang'), article, defaultLang);
    const meaning = findFieldValue(row, 'meaning') || '（待補充中文釋義）';
    const rawTags = findFieldValue(row, 'tags');
    const tags = rawTags
      ? rawTags
          .split(/[,，;；/]+/)
          .map((t) => t.trim())
          .filter(Boolean)
      : [lang === 'de' ? '德文匯入' : '英文匯入'];

    const seenCount = Math.max(0, Number(findFieldValue(row, 'seenCount')) || 0);
    const correctCount = Math.max(0, Number(findFieldValue(row, 'correctCount')) || 0);
    const wrongCount = Math.max(0, Number(findFieldValue(row, 'wrongCount')) || 0);

    imported.push({
      id: `${lang}-${rawWord.toLowerCase().replace(/[^a-z0-9äöüß]+/gi, '-')}-${now}-${idx}`,
      lang,
      word: rawWord,
      meaning,
      partOfSpeech: findFieldValue(row, 'partOfSpeech') || (article ? 'n.' : ''),
      phonetic: findFieldValue(row, 'phonetic'),
      emoji: findFieldValue(row, 'emoji') || (lang === 'de' ? '🇩🇪' : '📘'),
      imageUrl: findFieldValue(row, 'imageUrl') || undefined,
      mnemonic: findFieldValue(row, 'mnemonic'),
      article: lang === 'de' ? article : '',
      plural: findFieldValue(row, 'plural'),
      verbForms: findFieldValue(row, 'verbForms'),
      synonyms: findFieldValue(row, 'synonyms'),
      antonyms: findFieldValue(row, 'antonyms'),
      example: findFieldValue(row, 'example'),
      exampleZh: findFieldValue(row, 'exampleZh'),
      exampleLevel: findFieldValue(row, 'exampleLevel') || defaultLevelLabel,
      tags,
      seenCount,
      correctCount,
      wrongCount,
      lastSeenAt: seenCount > 0 ? now : null,
      repetitions: correctCount > 0 ? Math.min(3, correctCount) : 0,
      intervalDays: correctCount > 0 ? 1 : 0,
      easeFactor: 2.5,
      nextReviewAt: now,
      createdAt: now,
      updatedAt: now,
    });
  });

  return imported;
}

export function exportWordsToExcel(words: VocabWord[], filename = 'plumowl-vocab-export.xlsx'): void {
  const rows = words.map((w) => ({
    語言: w.lang === 'de' ? 'de' : 'en',
    冠詞: w.article || '',
    單字: w.word,
    中文: w.meaning,
    詞性: w.partOfSpeech || '',
    音標: w.phonetic || '',
    圖示: w.emoji || '',
    複數形: w.plural || '',
    動詞變化: w.verbForms || '',
    同義詞: w.synonyms || '',
    反義詞: w.antonyms || '',
    記憶口訣: w.mnemonic || '',
    例句: w.example || '',
    例句翻譯: w.exampleZh || '',
    例句等級: w.exampleLevel || '',
    標籤: (w.tags || []).join(', '),
    出現次數: w.seenCount || 0,
    答對次數: w.correctCount || 0,
    答錯次數: w.wrongCount || 0,
    正確率: w.seenCount ? `${getAccuracy(w)}%` : '0%',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 6 },
    { wch: 6 },
    { wch: 18 },
    { wch: 22 },
    { wch: 8 },
    { wch: 18 },
    { wch: 6 },
    { wch: 16 },
    { wch: 24 },
    { wch: 30 },
    { wch: 44 },
    { wch: 36 },
    { wch: 12 },
    { wch: 18 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Vocab');
  XLSX.writeFile(workbook, filename);
}

export function downloadExcelTemplate(): void {
  const sampleRows = [
    {
      語言: 'en',
      冠詞: '',
      單字: 'negotiate',
      中文: '談判；協商',
      詞性: 'v.',
      音標: '/nəˈɡoʊ.ʃi.eɪt/',
      圖示: '🤝',
      複數形: '',
      動詞變化: 'negotiated · negotiated',
      同義詞: 'bargain, discuss, mediate',
      反義詞: 'refuse, dictate',
      記憶口訣: 'neg (不) + oti (悠閒) → 忙著談判協商不能悠閒！',
      例句: 'We plan to negotiate a better shipping rate with our supplier.',
      例句翻譯: '我們計畫與供應商協商更優惠的運費。',
      例句等級: 'TOEIC 700',
      標籤: 'TOEIC高頻, 商務',
    },
    {
      語言: 'de',
      冠詞: 'die',
      單字: 'Entscheidung',
      中文: '決定；決策',
      詞性: 'n.',
      音標: '/ɛntˈʃaɪ̯dʊŋ/',
      圖示: '🧭',
      複數形: 'die Entscheidungen',
      動詞變化: '',
      同義詞: 'Beschluss, Wahl',
      反義詞: 'Unentschlossenheit',
      記憶口訣: '-ung 結尾 100% 是陰性 die！來自 entscheiden（決定）。',
      例句: 'Das war eine sehr wichtige Entscheidung für meine Zukunft.',
      例句翻譯: '那對我的未來是一個非常重要的決定。',
      例句等級: '德文 B1',
      標籤: 'B1, 生活',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Template');
  XLSX.writeFile(workbook, '紫梟單字-Excel匯入範本.xlsx');
}
