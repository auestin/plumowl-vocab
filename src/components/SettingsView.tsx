import React, { useState } from 'react';
import {
  Cloud,
  Download,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Upload,
  Volume2,
} from 'lucide-react';
import type { AppSettings, GermanLevel, StudyProfile, ToeicLevel, VocabWord } from '../types';
import { LevelQuickBar } from './LevelQuickBar';

interface SettingsViewProps {
  settings: AppSettings;
  words: VocabWord[];
  profile: StudyProfile;
  syncing: boolean;
  syncMessage: string;
  hasLocalGemini: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSyncNow: () => void;
  onRestoreBackup: (words: VocabWord[], profile?: StudyProfile) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  words,
  profile,
  syncing,
  syncMessage,
  hasLocalGemini,
  onUpdateSettings,
  onSyncNow,
  onRestoreBackup,
}) => {
  const [backupMsg, setBackupMsg] = useState('');

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      words,
      profile,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plumowl-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.words)) {
        setBackupMsg('❌ 備份檔格式錯誤');
        return;
      }
      onRestoreBackup(parsed.words, parsed.profile);
      setBackupMsg(`✅ 已還原 ${parsed.words.length} 個單字與學習紀錄！`);
    } catch {
      setBackupMsg('❌ 無法讀取 JSON 檔案');
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white">設定與雲端同步</h2>
        <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
          調整 TOEIC / 德文例句難度、語音速度、深色模式與 Google Sheets 雙向同步
        </p>
      </div>

      {/* TOEIC + German Levels */}
      <div className="card-duo p-5 space-y-4">
        <div className="font-black text-slate-800 dark:text-white">
          例句難度等級設定（隨時可調深淺）
        </div>
        <LevelQuickBar
          lang="en"
          settings={settings}
          onChangeToeic={(lv: ToeicLevel) => onUpdateSettings({ toeicLevel: lv })}
          onChangeGerman={(lv: GermanLevel) => onUpdateSettings({ germanLevel: lv })}
        />
        <LevelQuickBar
          lang="de"
          settings={settings}
          onChangeToeic={(lv: ToeicLevel) => onUpdateSettings({ toeicLevel: lv })}
          onChangeGerman={(lv: GermanLevel) => onUpdateSettings({ germanLevel: lv })}
        />
      </div>

      {/* Direct Private On-Device Gemini API Key (Fastest way on iPhone!) */}
      <div className="card-duo p-5 space-y-3 border-owl-300 dark:border-owl-800">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="font-black text-owl-700 dark:text-owl-300">
              🔑 手機專屬 Gemini API Key（3 秒啟用 AI 一鍵補齊）
            </div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">
              GitHub Pages 為了安全不會內含您的 <code>.env</code> 金鑰。把您的 <code>GOOGLE_API_KEY</code> 貼在這裡，只會存在這支 iPhone 本機，完全不會外洩，馬上就能用中文 AI 一鍵補齊與 TOEIC 例句改寫！
            </p>
          </div>
          {settings.localGeminiKey.trim() && (
            <span className="shrink-0 text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
              ✅ 已啟用
            </span>
          )}
        </div>
        <input
          type="password"
          value={settings.localGeminiKey}
          onChange={(e) => onUpdateSettings({ localGeminiKey: e.target.value })}
          placeholder="貼上您的 AIzaSy... Gemini API Key（僅存本機）"
          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] text-sm font-bold focus:outline-none focus:border-owl-500"
        />
      </div>

      {/* Google Apps Script Cloud Sync + Secure Gemini Proxy */}
      <div className="card-duo p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 font-black text-slate-800 dark:text-white">
              <Cloud className="w-5 h-5 text-owl-600" /> Google Apps Script 雲端同步 & AI 安全代理
            </div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">
              電腦與 iPhone 17 Pro Max 透過您的 Google Sheets 自動同步，同時將 GOOGLE_API_KEY 安全藏在 GAS 後端（不暴露於 GitHub Pages）。
            </p>
          </div>
          {hasLocalGemini && (
            <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" /> 本機 .env 已連線
            </span>
          )}
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-extrabold text-slate-500 mb-1">
              Google Apps Script Web App 網址
            </label>
            <input
              type="url"
              value={settings.gasUrl}
              onChange={(e) => onUpdateSettings({ gasUrl: e.target.value })}
              placeholder="https://script.google.com/macros/s/....../exec"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] text-sm font-bold focus:outline-none focus:border-owl-500"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-500 mb-1">
              個人同步通關密碼（PIN，與 GAS 裡設定的相同）
            </label>
            <input
              type="password"
              value={settings.syncPin}
              onChange={(e) => onUpdateSettings({ syncPin: e.target.value })}
              placeholder="例如：2026owl"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#14111E] text-sm font-bold focus:outline-none focus:border-owl-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={syncing || !settings.gasUrl.trim()}
              onClick={onSyncNow}
              className="btn-duo-purple px-5 py-3 text-sm disabled:opacity-40"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? '正在與 Google Sheets 雙向同步...' : '立即雙向同步'}
            </button>
            {settings.gasUrl.trim() && (
              <button
                type="button"
                onClick={() => {
                  const base = `${window.location.origin}${window.location.pathname}`;
                  const url = `${base}?gas=${encodeURIComponent(settings.gasUrl.trim())}&pin=${encodeURIComponent(settings.syncPin.trim())}`;
                  navigator.clipboard?.writeText(url);
                  window.alert('已複製「一鍵設定同步連結」！傳到 iPhone 用 Safari 點開就會自動套用並同步。');
                }}
                className="btn-duo-ghost px-3.5 py-2.5 text-xs"
              >
                📲 複製手機一鍵設定連結
              </button>
            )}
            {settings.gasUrl.trim() && (
              <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                ⚡ 背景自動同步已啟用
              </span>
            )}
            {settings.lastSyncedAt && (
              <span className="text-xs font-bold text-slate-400">
                上次同步：{new Date(settings.lastSyncedAt).toLocaleString('zh-TW')}
              </span>
            )}
          </div>

          {syncMessage && (
            <div className="text-xs font-extrabold px-3.5 py-2.5 rounded-xl bg-owl-50 dark:bg-owl-950/60 text-owl-700 dark:text-owl-200">
              {syncMessage}
            </div>
          )}
        </div>

        <details className="rounded-2xl bg-slate-50 dark:bg-[#262138] p-3.5 text-xs font-bold text-slate-600 dark:text-slate-300 space-y-1.5">
          <summary className="cursor-pointer font-black text-owl-700 dark:text-owl-300">
            📘 3 分鐘設定教學：連結 Google Sheets + 保護您的 GOOGLE_API_KEY
          </summary>
          <ol className="list-decimal list-inside space-y-1 pt-2 leading-relaxed">
            <li>開啟 Google Drive，建立一個空白的 Google Sheets（例如命名「紫梟單字庫」）。</li>
            <li>點擊上方選單「擴充功能」→「Apps Script」，將專案中的 <code>gas/Code.gs</code> 完整貼上並儲存。</li>
            <li>點擊左側齒輪「專案設定」→「指令碼屬性」，新增兩筆屬性：<code>GOOGLE_API_KEY</code>（貼上您的金鑰）與 <code>SYNC_PIN</code>（自訂密碼）。</li>
            <li>點擊右上角「部署」→「新增部署作業」→ 類型選「網頁應用程式」→ 誰可以存取選「所有人」→ 複製產生的 <code>/exec</code> 網址貼回上方即可！</li>
          </ol>
        </details>
      </div>

      {/* Study & Display Preferences */}
      <div className="card-duo p-5 space-y-4">
        <div className="font-black text-slate-800 dark:text-white">個人化操作與語音設定</div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-extrabold text-slate-500 mb-1">
              每日新單字上限：{settings.dailyNewGoal} 字
            </label>
            <input
              type="range"
              min={5}
              max={50}
              step={5}
              value={settings.dailyNewGoal}
              onChange={(e) => onUpdateSettings({ dailyNewGoal: Number(e.target.value) })}
              className="w-full accent-owl-600"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 text-xs font-extrabold text-slate-500 mb-1">
              <Volume2 className="w-3.5 h-3.5" /> 語音朗讀速度：{settings.speechRate.toFixed(2)}x
            </label>
            <input
              type="range"
              min={0.7}
              max={1.25}
              step={0.05}
              value={settings.speechRate}
              onChange={(e) => onUpdateSettings({ speechRate: Number(e.target.value) })}
              className="w-full accent-owl-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onUpdateSettings({ autoSpeak: !settings.autoSpeak })}
            className={`py-3 px-3 rounded-2xl border-2 text-xs font-black transition ${
              settings.autoSpeak
                ? 'bg-owl-50 dark:bg-owl-950/60 border-owl-500 text-owl-700 dark:text-owl-200'
                : 'border-slate-200 dark:border-slate-700 text-slate-500'
            }`}
          >
            換卡自動發音：{settings.autoSpeak ? '開啟' : '關閉'}
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            className={`py-3 px-3 rounded-2xl border-2 text-xs font-black transition ${
              settings.soundEnabled
                ? 'bg-owl-50 dark:bg-owl-950/60 border-owl-500 text-owl-700 dark:text-owl-200'
                : 'border-slate-200 dark:border-slate-700 text-slate-500'
            }`}
          >
            闖關答題音效：{settings.soundEnabled ? '開啟' : '靜音'}
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
            className={`py-3 px-3 rounded-2xl border-2 text-xs font-black inline-flex items-center justify-center gap-1.5 transition ${
              settings.darkMode
                ? 'bg-owl-900 border-owl-500 text-white'
                : 'border-slate-200 dark:border-slate-700 text-slate-600'
            }`}
          >
            {settings.darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            {settings.darkMode ? 'OLED 深色模式' : '清新淺色模式'}
          </button>
        </div>
      </div>

      {/* iPhone PWA Install Guide */}
      <div className="card-duo p-5 space-y-2.5 bg-gradient-to-br from-owl-50/80 to-white dark:from-owl-950/40 dark:to-[#1E1A2E]">
        <div className="font-black text-owl-800 dark:text-owl-200">
          📱 在 iPhone 17 Pro Max 安裝成獨立 App（免 App Store）
        </div>
        <ol className="list-decimal list-inside text-xs font-bold text-slate-600 dark:text-slate-300 space-y-1 leading-relaxed">
          <li>請務必使用 iPhone 內建的 <strong>Safari</strong> 瀏覽器開啟網址（Chrome 不支援加入主畫面）。</li>
          <li>點擊底部工具列中間的「<strong>分享（方框＋向上箭頭）</strong>」按鈕。</li>
          <li>往下滑選擇「<strong>加入主畫面</strong>」→ 點右上角「<strong>新增</strong>」，紫梟圖示就會出現在桌面並支援全螢幕與離線背誦！</li>
        </ol>
      </div>

      {/* Local JSON Backup */}
      <div className="card-duo p-5 space-y-3">
        <div className="font-black text-slate-800 dark:text-white">本機完整備份 / 還原 (JSON)</div>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={handleExportJson} className="btn-duo-ghost px-4 py-2.5 text-xs">
            <Download className="w-4 h-4" /> 下載完整備份檔
          </button>
          <label className="btn-duo-ghost px-4 py-2.5 text-xs cursor-pointer">
            <Upload className="w-4 h-4" /> 還原 JSON 備份
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportJson(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>
        {backupMsg && <p className="text-xs font-extrabold text-owl-600 dark:text-owl-300">{backupMsg}</p>}
      </div>
    </div>
  );
};
