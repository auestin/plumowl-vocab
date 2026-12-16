// Lightweight Web Audio API synthesizer for Duolingo-like crisp feedback sounds (zero external audio files needed)

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, startTime: number, type: OscillatorType = 'sine', volume = 0.14) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(volume, startTime);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration);
}

export function playSound(kind: 'correct' | 'wrong' | 'flip' | 'complete', enabled: boolean) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (kind === 'correct') {
    playTone(587.33, 0.12, now, 'triangle', 0.16); // D5
    playTone(880.0, 0.22, now + 0.09, 'triangle', 0.16); // A5
  } else if (kind === 'wrong') {
    playTone(260, 0.16, now, 'sawtooth', 0.09);
    playTone(195, 0.24, now + 0.12, 'sawtooth', 0.09);
  } else if (kind === 'flip') {
    playTone(460, 0.07, now, 'sine', 0.08);
  } else if (kind === 'complete') {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => playTone(n, 0.18, now + i * 0.09, 'triangle', 0.15));
  }
}
