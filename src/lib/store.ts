import { useSyncExternalStore } from 'react';
import { TRACKS, type AgeGroup } from '../data/curriculum';
import { newProgress, recordResult, type LevelChange, type QuestionResult, type SkillProgress } from './learning';
import { uid } from './rng';

export type CompanionId = 'rabbit' | 'cat' | 'dino' | 'fox' | 'panda' | 'robot';
export type Lang = 'en' | 'ta' | 'hi';

export interface Child {
  id: string;
  nickname: string;
  ageGroup: AgeGroup;
  companion: CompanionId;
  color: string;
  createdAt: number;
  coins: number;
  coinsEarned: number;
  xp: number;
  stickers: string[];
  costumes: string[];
  wearing: string | null;
  badges: string[];
  missionClaimed: string | null;
}

export interface Session {
  id: string;
  childId: string;
  gameId: string;
  start: number;
  end: number;
  questions: number;
  firstTry: number;
  attempts: number;
  hints: number;
  stars: number;
  level: number;
  completed: boolean;
}

export interface Settings {
  lang: Lang;
  music: number;
  sfx: number;
  voice: number;
  reducedMotion: boolean;
  highContrast: boolean;
  dailyLimitMin: number;
  quiet: { on: boolean; start: string; end: string };
  unlockAll: boolean;
}

export interface DB {
  version: 1;
  children: Child[];
  activeChildId: string | null;
  progress: Record<string, Record<string, SkillProgress>>;
  sessions: Session[];
  settings: Record<string, Settings>;
  gameStars: Record<string, Record<string, number>>;
  /** Optional parent PIN (salted SHA-256). Replaces the maths question at the parental gate. */
  parentPin: { salt: string; hash: string } | null;
  /** 0 keeps history until deleted; otherwise sessions older than this many days are removed. */
  privacy: { retentionDays: number };
  /** Ids of deleted children, so a deletion on one device also removes them everywhere after sync. */
  deletedChildren: string[];
}

const KEY = 'mathverse:v1';
const MAX_SESSIONS = 1000;

const prefersReducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const defaultSettings = (): Settings => ({
  lang: 'en',
  music: 0.35,
  sfx: 0.8,
  voice: 1,
  reducedMotion: prefersReducedMotion(),
  highContrast: false,
  dailyLimitMin: 0,
  quiet: { on: false, start: '20:00', end: '07:00' },
  unlockAll: false,
});

const empty = (): DB => ({ version: 1, children: [], activeChildId: null, progress: {}, sessions: [], settings: {}, gameStars: {}, parentPin: null, privacy: { retentionDays: 0 }, deletedChildren: [] });

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...empty(), ...JSON.parse(raw) } as DB;
  } catch {
    /* storage unavailable or corrupt: start fresh in memory */
  }
  return empty();
}

/** Drops sessions older than the retention window. Skill levels and rewards are kept. */
export function purgeOld(d: DB, now = Date.now()): DB {
  const days = d.privacy?.retentionDays ?? 0;
  if (!days) return d;
  const cutoff = now - days * 86_400_000;
  return { ...d, sessions: d.sessions.filter((x) => x.start >= cutoff) };
}

let db: DB = purgeOld(load());
const listeners = new Set<() => void>();

function commit(next: DB) {
  db = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* quota or private mode: keep playing in memory */
  }
  listeners.forEach((l) => l());
}

const update = (fn: (d: DB) => void) => {
  const next = structuredClone(db);
  fn(next);
  commit(next);
};

export const getDB = () => db;
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useDB = () => useSyncExternalStore(subscribe, getDB);
export const subscribeDB = subscribe;
/** Replaces the whole database (used by sync after a merge). */
export const replaceDB = (next: DB) => commit(next);

export const activeChild = (d: DB = db) => d.children.find((c) => c.id === d.activeChildId) ?? null;
export const settingsFor = (id: string | null, d: DB = db): Settings => (id && d.settings[id]) || defaultSettings();
export const sessionsFor = (id: string, d: DB = db) => d.sessions.filter((s) => s.childId === id);

export const actions = {
  addChild(input: Pick<Child, 'nickname' | 'ageGroup' | 'companion' | 'color'>): Child {
    const child: Child = {
      ...input,
      id: uid(),
      createdAt: Date.now(),
      coins: 0,
      coinsEarned: 0,
      xp: 0,
      stickers: [],
      costumes: [],
      wearing: null,
      badges: [],
      missionClaimed: null,
    };
    const prev = db.activeChildId ? db.settings[db.activeChildId] : undefined;
    update((d) => {
      d.children.push(child);
      d.activeChildId = child.id;
      // A sibling on the same device inherits audio and language, but gets fresh limits.
      d.settings[child.id] = prev
        ? { ...defaultSettings(), lang: prev.lang, music: prev.music, sfx: prev.sfx, voice: prev.voice, reducedMotion: prev.reducedMotion, highContrast: prev.highContrast }
        : defaultSettings();
      d.progress[child.id] = {};
      d.gameStars[child.id] = {};
    });
    return child;
  },
  setActive(id: string | null) {
    update((d) => void (d.activeChildId = id));
  },
  updateChild(id: string, patch: Partial<Child>) {
    update((d) => {
      const c = d.children.find((x) => x.id === id);
      if (c) Object.assign(c, patch);
    });
  },
  deleteChild(id: string) {
    update((d) => {
      d.deletedChildren = [...new Set([...(d.deletedChildren ?? []), id])];
      d.children = d.children.filter((c) => c.id !== id);
      d.sessions = d.sessions.filter((s) => s.childId !== id);
      delete d.progress[id];
      delete d.settings[id];
      delete d.gameStars[id];
      if (d.activeChildId === id) d.activeChildId = d.children[0]?.id ?? null;
    });
  },
  updateSettings(id: string, patch: Partial<Settings>) {
    update((d) => {
      d.settings[id] = { ...settingsFor(id, d), ...patch };
    });
  },
  /** Records one question for each skill; returns the level change of the first (primary) skill. */
  recordQuestion(childId: string, ageGroup: AgeGroup, skills: string[], r: QuestionResult): LevelChange {
    let change: LevelChange = null;
    update((d) => {
      const prog = (d.progress[childId] ??= {});
      skills.forEach((s, i) => {
        const cur = prog[s] ?? newProgress(s, TRACKS[ageGroup].startLevel);
        const res = recordResult(cur, r);
        prog[s] = res.progress;
        if (i === 0) change = res.change;
      });
    });
    return change;
  },
  saveSession(s: Omit<Session, 'id'>, reward: { coins: number; xp: number; stickers: string[] }) {
    update((d) => {
      d.sessions.push({ ...s, id: uid() });
      if (d.sessions.length > MAX_SESSIONS) d.sessions = d.sessions.slice(-MAX_SESSIONS);
      const stars = (d.gameStars[s.childId] ??= {});
      stars[s.gameId] = Math.max(stars[s.gameId] ?? 0, s.stars);
      const c = d.children.find((x) => x.id === s.childId);
      if (c) {
        c.coins += reward.coins;
        c.coinsEarned += reward.coins;
        c.xp += reward.xp;
        c.stickers.push(...reward.stickers.filter((x) => !c.stickers.includes(x)));
      }
    });
  },
  claimMission(childId: string, day: string, coins: number, sticker: string | null) {
    update((d) => {
      const c = d.children.find((x) => x.id === childId);
      if (!c || c.missionClaimed === day) return;
      c.missionClaimed = day;
      c.coins += coins;
      c.coinsEarned += coins;
      if (sticker && !c.stickers.includes(sticker)) c.stickers.push(sticker);
    });
  },
  buyCostume(childId: string, costume: string, price: number): boolean {
    const c = db.children.find((x) => x.id === childId);
    if (!c || c.costumes.includes(costume) || c.coins < price) return false;
    update((d) => {
      const cc = d.children.find((x) => x.id === childId)!;
      cc.coins -= price;
      cc.costumes.push(costume);
      cc.wearing = costume;
    });
    return true;
  },
  addBadges(childId: string, badges: string[]) {
    if (!badges.length) return;
    update((d) => {
      const c = d.children.find((x) => x.id === childId);
      if (c) c.badges.push(...badges.filter((b) => !c.badges.includes(b)));
    });
  },
  wipe() {
    commit(empty());
  },
  setPin(pin: { salt: string; hash: string } | null) {
    update((d) => void (d.parentPin = pin));
  },
  setRetention(days: number) {
    update((d) => {
      d.privacy = { retentionDays: days };
      Object.assign(d, purgeOld(d));
    });
  },
  exportJSON: () => JSON.stringify(db, null, 2),
};

/** Minutes played today (from saved sessions). */
export function minutesToday(childId: string, now = Date.now()): number {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const ms = sessionsFor(childId)
    .filter((s) => s.start >= start.getTime())
    .reduce((t, s) => t + (s.end - s.start), 0);
  return ms / 60000;
}

export function inQuietHours(s: Settings, now = new Date()): boolean {
  if (!s.quiet.on) return false;
  const m = now.getHours() * 60 + now.getMinutes();
  const toMin = (t: string) => {
    const [h, mm] = t.split(':').map(Number);
    return h * 60 + mm;
  };
  const a = toMin(s.quiet.start);
  const b = toMin(s.quiet.end);
  return a <= b ? m >= a && m < b : m >= a || m < b;
}
