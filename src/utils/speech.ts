import type { LangCode } from '../types';

let cachedVoices: SpeechSynthesisVoice[] = [];

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const list = window.speechSynthesis.getVoices();
  if (list && list.length > 0) {
    cachedVoices = list;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
}

function pickBestVoice(lang: LangCode): SpeechSynthesisVoice | undefined {
  const voices = refreshVoices();
  if (voices.length === 0) return undefined;

  const isDe = lang === 'de';
  const langVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(isDe ? 'de' : 'en')
  );
  if (langVoices.length === 0) return undefined;

  const preferredPatterns = isDe
    ? ['Anna', 'Katja', 'Amala', 'Google Deutsch', 'Natural', 'Enhanced', 'Premium', 'de-DE']
    : ['Samantha', 'Aria', 'Jenny', 'Google US English', 'Natural', 'Enhanced', 'Premium', 'en-US'];

  for (const pat of preferredPatterns) {
    const match = langVoices.find(
      (v) => v.name.includes(pat) || v.lang.toLowerCase() === pat.toLowerCase()
    );
    if (match) return match;
  }
  return langVoices[0];
}

export function speakText(text: string, lang: LangCode, rate = 0.95): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
    return false;
  }
  try {
    const synth = window.speechSynthesis;
    const wasActive = synth.speaking || synth.pending;
    if (wasActive) {
      synth.cancel();
    }
    if (synth.paused) {
      synth.resume();
    }

    const utter = new SpeechSynthesisUtterance(text.trim());
    utter.lang = lang === 'de' ? 'de-DE' : 'en-US';
    utter.rate = Math.max(0.55, Math.min(1.4, rate));
    utter.volume = 1;

    const voice = pickBestVoice(lang);
    if (voice) {
      utter.voice = voice;
    }

    // Keep synchronous speak() when idle so iOS Safari always allows audio inside click gestures
    if (wasActive) {
      window.setTimeout(() => {
        try {
          synth.speak(utter);
        } catch {
          // ignore
        }
      }, 40);
    } else {
      synth.speak(utter);
    }
    return true;
  } catch {
    return false;
  }
}

export function formatWordForSpeech(word: string, lang: LangCode, article?: string): string {
  if (lang === 'de' && article) {
    return `${article} ${word}`;
  }
  return word;
}
