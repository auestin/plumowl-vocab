/**
 * 紫梟單字 PlumOwl — Google Apps Script 後端程式
 * 功能：
 *  1. 使用 Google Sheets 作為免費雲端單字資料庫（電腦＆iPhone 17 Pro Max 雙向同步）
 *  2. 安全代理呼叫 Gemini API（將 GOOGLE_API_KEY 藏在指令碼屬性，不暴露於 GitHub Pages）
 *
 * 【部署步驟】
 * 1. 新建一個 Google Sheets → 點擊「擴充功能」→「Apps Script」
 * 2. 將本檔案全部貼上並儲存
 * 3. 點擊左側齒輪「專案設定」→「指令碼屬性」新增：
 *      - GOOGLE_API_KEY : 您的 Gemini API Key
 *      - SYNC_PIN       : 自訂同步密碼（例如 2026owl，選填但強烈建議設定）
 * 4. 右上角「部署」→「新增部署作業」→ 類型選「網頁應用程式」
 *      - 執行身分：我
 *      - 誰可以存取：所有人
 * 5. 複製 /exec 網址貼回紫梟單字的「設定同步」頁面即可！
 */

const VOCAB_SHEET = 'Vocab';
const PROFILE_SHEET = 'Profile';

const VOCAB_HEADERS = [
  'id',
  'lang',
  'article',
  'word',
  'meaning',
  'partOfSpeech',
  'phonetic',
  'emoji',
  'imageUrl',
  'plural',
  'verbForms',
  'synonyms',
  'antonyms',
  'mnemonic',
  'example',
  'exampleZh',
  'exampleLevel',
  'exampleByLevelJson',
  'tags',
  'seenCount',
  'correctCount',
  'wrongCount',
  'lastSeenAt',
  'repetitions',
  'intervalDays',
  'easeFactor',
  'nextReviewAt',
  'createdAt',
  'updatedAt',
];

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length > 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

function verifyPin(inputPin) {
  const savedPin = (PropertiesService.getScriptProperties().getProperty('SYNC_PIN') || '').trim();
  if (!savedPin) return true;
  return String(inputPin || '').trim() === savedPin;
}

function doGet() {
  return jsonOut({ ok: true, service: 'PlumOwl Vocab GAS Backend', status: 'running' });
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!verifyPin(body.pin)) {
      return jsonOut({ ok: false, error: 'PIN 碼錯誤，請檢查設定頁的個人同步通關密碼' });
    }

    const action = body.action;
    if (action === 'pull') return handlePull();
    if (action === 'push') return handlePush(body.words || [], body.profile || {});
    if (action === 'gemini') return handleGemini(body.prompt || '');

    return jsonOut({ ok: false, error: 'Unsupported action: ' + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function handlePull() {
  const vocabSheet = getOrCreateSheet(VOCAB_SHEET, VOCAB_HEADERS);
  const data = vocabSheet.getDataRange().getValues();
  const words = [];

  if (data.length > 1) {
    const headers = data[0];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const rec = {};
      for (let c = 0; c < headers.length; c++) {
        rec[headers[c]] = row[c];
      }
      if (!rec.word) continue;

      let exampleByLevel = undefined;
      if (rec.exampleByLevelJson) {
        try {
          exampleByLevel = JSON.parse(String(rec.exampleByLevelJson));
        } catch (_) {}
      }

      words.push({
        id: String(rec.id || 'row-' + i),
        lang: rec.lang === 'de' ? 'de' : 'en',
        article: rec.article === 'der' || rec.article === 'die' || rec.article === 'das' ? rec.article : '',
        word: String(rec.word || ''),
        meaning: String(rec.meaning || ''),
        partOfSpeech: String(rec.partOfSpeech || ''),
        phonetic: String(rec.phonetic || ''),
        emoji: String(rec.emoji || '📘'),
        imageUrl: rec.imageUrl ? String(rec.imageUrl) : undefined,
        plural: String(rec.plural || ''),
        verbForms: String(rec.verbForms || ''),
        synonyms: String(rec.synonyms || ''),
        antonyms: String(rec.antonyms || ''),
        mnemonic: String(rec.mnemonic || ''),
        example: String(rec.example || ''),
        exampleZh: String(rec.exampleZh || ''),
        exampleLevel: String(rec.exampleLevel || ''),
        exampleByLevel: exampleByLevel,
        tags: String(rec.tags || '')
          .split(',')
          .map(function (s) {
            return s.trim();
          })
          .filter(Boolean),
        seenCount: Number(rec.seenCount) || 0,
        correctCount: Number(rec.correctCount) || 0,
        wrongCount: Number(rec.wrongCount) || 0,
        lastSeenAt: rec.lastSeenAt ? Number(rec.lastSeenAt) : null,
        repetitions: Number(rec.repetitions) || 0,
        intervalDays: Number(rec.intervalDays) || 0,
        easeFactor: Number(rec.easeFactor) || 2.5,
        nextReviewAt: Number(rec.nextReviewAt) || Date.now(),
        createdAt: Number(rec.createdAt) || Date.now(),
        updatedAt: Number(rec.updatedAt) || Date.now(),
      });
    }
  }

  const profileSheet = getOrCreateSheet(PROFILE_SHEET, ['key', 'json']);
  let profile = { streak: 0, lastStudyDate: '', totalXp: 0, history: {} };
  if (profileSheet.getLastRow() >= 2) {
    const raw = profileSheet.getRange(2, 2).getValue();
    if (raw) {
      try {
        profile = JSON.parse(String(raw));
      } catch (_) {}
    }
  }

  return jsonOut({ ok: true, words: words, profile: profile });
}

function handlePush(words, profile) {
  const vocabSheet = getOrCreateSheet(VOCAB_SHEET, VOCAB_HEADERS);
  vocabSheet.clearContents();

  const rows = [VOCAB_HEADERS];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    rows.push([
      w.id || '',
      w.lang || 'en',
      w.article || '',
      w.word || '',
      w.meaning || '',
      w.partOfSpeech || '',
      w.phonetic || '',
      w.emoji || '',
      w.imageUrl || '',
      w.plural || '',
      w.verbForms || '',
      w.synonyms || '',
      w.antonyms || '',
      w.mnemonic || '',
      w.example || '',
      w.exampleZh || '',
      w.exampleLevel || '',
      w.exampleByLevel ? JSON.stringify(w.exampleByLevel) : '',
      Array.isArray(w.tags) ? w.tags.join(', ') : '',
      Number(w.seenCount) || 0,
      Number(w.correctCount) || 0,
      Number(w.wrongCount) || 0,
      w.lastSeenAt || '',
      Number(w.repetitions) || 0,
      Number(w.intervalDays) || 0,
      Number(w.easeFactor) || 2.5,
      Number(w.nextReviewAt) || Date.now(),
      Number(w.createdAt) || Date.now(),
      Number(w.updatedAt) || Date.now(),
    ]);
  }

  vocabSheet.getRange(1, 1, rows.length, VOCAB_HEADERS.length).setValues(rows);
  vocabSheet.setFrozenRows(1);

  const profileSheet = getOrCreateSheet(PROFILE_SHEET, ['key', 'json']);
  profileSheet.clearContents();
  profileSheet.getRange(1, 1, 2, 2).setValues([
    ['key', 'json'],
    ['profile', JSON.stringify(profile || {})],
  ]);

  return jsonOut({ ok: true, count: words.length });
}

function handleGemini(prompt) {
  if (!prompt) return jsonOut({ ok: false, error: 'Missing prompt' });

  const apiKey = (
    PropertiesService.getScriptProperties().getProperty('GOOGLE_API_KEY') || ''
  ).trim();
  if (!apiKey) {
    return jsonOut({
      ok: false,
      error: 'GAS 指令碼屬性尚未設定 GOOGLE_API_KEY',
    });
  }

  const models = [
    'gemini-2.5-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-3.8-flash',
    'gemini-flash-lite-latest',
    'gemini-flash-latest',
  ];
  let lastError = '';

  for (let i = 0; i < models.length; i++) {
    const url =
      'https://generativelanguage.googleapis.com/v1beta/models/' +
      models[i] +
      ':generateContent?key=' +
      encodeURIComponent(apiKey);

    const res = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      payload: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      }),
    });

    const code = res.getResponseCode();
    const json = JSON.parse(res.getContentText() || '{}');
    if (code >= 200 && code < 300) {
      const text =
        (json.candidates &&
          json.candidates[0] &&
          json.candidates[0].content &&
          json.candidates[0].content.parts &&
          json.candidates[0].content.parts[0] &&
          json.candidates[0].content.parts[0].text) ||
        '';
      return jsonOut({ ok: true, model: models[i], text: text });
    }
    lastError = (json.error && json.error.message) || 'HTTP ' + code;
  }

  return jsonOut({ ok: false, error: lastError || 'Gemini API call failed' });
}
