import { LANGS } from './i18n';
import type { Lang } from './store';

/**
 * Audio service: narration (Web Speech), synthesised sound effects and gentle world music,
 * each with its own volume. All sound is generated on the device — nothing is downloaded.
 */
let prefs = { music: 0.35, sfx: 0.8, voice: 1, lang: 'en' as Lang, muted: false };
let ctx: AudioContext | null = null;
let musicTimer: number | null = null;
let musicNotes: number[] = [];

export function setAudioPrefs(p: Partial<typeof prefs>) {
  const wasMusic = prefs.music > 0 && !prefs.muted;
  prefs = { ...prefs, ...p };
  const isMusic = prefs.music > 0 && !prefs.muted;
  if (wasMusic && !isMusic) pauseMusicLoop();
  if (!wasMusic && isMusic && musicNotes.length) startMusicLoop();
}
export const getMuted = () => prefs.muted;

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Browsers only allow audio after a gesture: unlock on the first tap anywhere. */
export function installAudioUnlock() {
  const unlock = () => {
    ac();
    window.removeEventListener('pointerdown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
}

function tone(freq: number, dur: number, opts: { type?: OscillatorType; delay?: number; gain?: number; slide?: number } = {}) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + (opts.delay ?? 0);
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = opts.type ?? 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, t0 + dur);
  const peak = (opts.gain ?? 0.2) * prefs.sfx;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export type Sfx = 'tap' | 'correct' | 'gentle' | 'pop' | 'star' | 'whoosh' | 'unlock' | 'snap' | 'coin';

export function sfx(kind: Sfx) {
  if (prefs.muted || prefs.sfx <= 0) return;
  switch (kind) {
    case 'tap': tone(660, 0.08, { type: 'triangle', gain: 0.12 }); break;
    case 'snap': tone(520, 0.06, { type: 'square', gain: 0.06 }); tone(780, 0.08, { type: 'triangle', delay: 0.04, gain: 0.1 }); break;
    case 'pop': tone(900, 0.12, { type: 'sine', gain: 0.22, slide: 240 }); break;
    case 'correct': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', delay: i * 0.08, gain: 0.16 })); break;
    case 'gentle': tone(392, 0.18, { type: 'sine', gain: 0.12 }); tone(330, 0.24, { type: 'sine', delay: 0.14, gain: 0.1 }); break;
    case 'star': [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, { type: 'sine', delay: i * 0.1, gain: 0.14 })); break;
    case 'whoosh': tone(200, 0.35, { type: 'sawtooth', gain: 0.04, slide: 900 }); break;
    case 'unlock': [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, { type: 'triangle', delay: i * 0.09, gain: 0.14 })); break;
    case 'coin': tone(988, 0.08, { type: 'square', gain: 0.06 }); tone(1319, 0.2, { type: 'square', delay: 0.07, gain: 0.06 }); break;
  }
}

const voiceFor = (lang: Lang) => {
  if (typeof speechSynthesis === 'undefined') return undefined;
  const code = LANGS.find((l) => l.id === lang)!.speech;
  const voices = speechSynthesis.getVoices();
  return voices.find((v) => v.lang === code) ?? voices.find((v) => v.lang.startsWith(lang));
};

export function say(text: string) {
  if (prefs.muted || prefs.voice <= 0 || typeof speechSynthesis === 'undefined' || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LANGS.find((l) => l.id === prefs.lang)!.speech;
  const v = voiceFor(prefs.lang);
  if (v) u.voice = v;
  u.rate = 0.9;
  u.pitch = 1.15;
  u.volume = prefs.voice;
  speechSynthesis.speak(u);
}

export const stopSpeech = () => {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
};

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

function startMusicLoop() {
  if (musicTimer !== null || !musicNotes.length) return;
  let step = 0;
  const beat = () => {
    const c = ac();
    if (!c || prefs.muted || prefs.music <= 0) return;
    const n = musicNotes[step % musicNotes.length];
    const g = 0.05 * prefs.music;
    const play = (f: number, dur: number, gain: number, type: OscillatorType) => {
      const o = c.createOscillator();
      const gg = c.createGain();
      o.type = type;
      o.frequency.value = f;
      gg.gain.setValueAtTime(0.0001, c.currentTime);
      gg.gain.exponentialRampToValueAtTime(gain, c.currentTime + 0.04);
      gg.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(gg).connect(c.destination);
      o.start();
      o.stop(c.currentTime + dur + 0.05);
    };
    play(midi(n), 0.5, g, 'sine');
    if (step % 4 === 0) play(midi(musicNotes[0] - 12), 1.4, g * 0.9, 'triangle');
    step++;
  };
  musicTimer = window.setInterval(beat, 420);
}

function pauseMusicLoop() {
  if (musicTimer !== null) window.clearInterval(musicTimer);
  musicTimer = null;
}

export function playMusic(notes: number[]) {
  if (notes.join() === musicNotes.join() && musicTimer !== null) return;
  pauseMusicLoop();
  musicNotes = notes;
  if (notes.length && prefs.music > 0 && !prefs.muted) startMusicLoop();
}

export const stopMusic = () => playMusic([]);

/** Plays an uploaded narration clip from the asset store. Resolves false if it can't play. */
export async function playAsset(id: string, volume: number): Promise<boolean> {
  if (prefs.muted) return true;
  const { assetUrl } = await import('./content');
  const url = await assetUrl(id);
  if (!url) return false;
  stopSpeech();
  const a = new Audio(url);
  a.volume = Math.max(0, Math.min(1, volume));
  return a.play().then(() => true, () => false);
}
