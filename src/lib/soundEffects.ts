export interface PracticeUiSettings {
  playbackSpeed: 0.8 | 1 | 1.2;
  autoSpeak: boolean;
  keySound: boolean;
  effectSound: boolean;
  showPhoneticPos: boolean;
  fontScale: number; // 80..150 (%)
}

export const DEFAULT_PRACTICE_UI_SETTINGS: PracticeUiSettings = {
  playbackSpeed: 1,
  autoSpeak: true,
  keySound: true,
  effectSound: true,
  showPhoneticPos: true,
  fontScale: 100,
};

const PRACTICE_SETTINGS_KEY = 'fluentforge_practice_ui_settings_v1';

export function loadPracticeUiSettings(): PracticeUiSettings {
  try {
    const raw = localStorage.getItem(PRACTICE_SETTINGS_KEY);
    if (!raw) return DEFAULT_PRACTICE_UI_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PracticeUiSettings>;
    return {
      playbackSpeed:
        parsed.playbackSpeed === 0.8 || parsed.playbackSpeed === 1 || parsed.playbackSpeed === 1.2
          ? parsed.playbackSpeed
          : 1,
      autoSpeak: typeof parsed.autoSpeak === 'boolean' ? parsed.autoSpeak : true,
      keySound: typeof parsed.keySound === 'boolean' ? parsed.keySound : true,
      effectSound: typeof parsed.effectSound === 'boolean' ? parsed.effectSound : true,
      showPhoneticPos: typeof parsed.showPhoneticPos === 'boolean' ? parsed.showPhoneticPos : true,
      fontScale:
        typeof parsed.fontScale === 'number' && parsed.fontScale >= 80 && parsed.fontScale <= 150
          ? parsed.fontScale
          : 100,
    };
  } catch {
    return DEFAULT_PRACTICE_UI_SETTINGS;
  }
}

export function savePracticeUiSettings(settings: PracticeUiSettings): void {
  try {
    localStorage.setItem(PRACTICE_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) {
      audioCtx = new Ctor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playKeystrokeSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.03);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  } catch {
    // ignore audio errors
  }
}

export function playResultEffectSound(isCorrect: boolean): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    if (isCorrect) {
      // Pleasant ascending chime
      const notes = [523.25, 659.25];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const start = now + i * 0.075;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.09, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.17);
      });
    } else {
      // Gentle low buzz
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.linearRampToValueAtTime(150, now + 0.16);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    }
  } catch {
    // ignore audio errors
  }
}
