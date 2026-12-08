import { useSyncExternalStore } from 'react';
import type { SkillProgress } from './learning';
import type { Child, DB, Session } from './store';

/* ═════════ Merge rules (pure, tested) ═════════
 * - Completed learning sessions are never lost: sessions are a union by id.
 * - A child deleted on any device stays deleted everywhere (tombstones).
 * - Skill progress keeps the record backed by more evidence (more attempts).
 * - Stars keep the best result; stickers, costumes and badges are a union.
 * - Device settings, the active child and the PIN stay as they are on this device.
 */
const MAX_SESSIONS = 1000;

function mergeChild(a: Child, b: Child): Child {
  const base = a.xp >= b.xp ? a : b;
  const u = (x: string[], y: string[]) => [...new Set([...x, ...y])];
  return {
    ...base,
    stickers: u(a.stickers, b.stickers),
    costumes: u(a.costumes, b.costumes),
    badges: u(a.badges, b.badges),
    coinsEarned: Math.max(a.coinsEarned, b.coinsEarned),
    missionClaimed: [a.missionClaimed, b.missionClaimed].filter(Boolean).sort().pop() ?? null,
  };
}

const betterProgress = (a: SkillProgress, b: SkillProgress) =>
  a.attempts !== b.attempts ? (a.attempts > b.attempts ? a : b) : a.lastPracticedAt >= b.lastPracticedAt ? a : b;

export function mergeDB(local: DB, remote: DB): DB {
  const gone = new Set([...(local.deletedChildren ?? []), ...(remote.deletedChildren ?? [])]);
  const kids = new Map<string, Child>();
  for (const c of [...remote.children, ...local.children]) {
    if (gone.has(c.id)) continue;
    const prev = kids.get(c.id);
    kids.set(c.id, prev ? mergeChild(c, prev) : c);
  }
  const order = [...local.children.map((c) => c.id), ...remote.children.map((c) => c.id)];
  const children = [...new Set(order)].filter((id) => kids.has(id)).map((id) => kids.get(id)!);

  const sess = new Map<string, Session>();
  for (const s of [...remote.sessions, ...local.sessions]) if (!gone.has(s.childId)) sess.set(s.id, s);
  const sessions = [...sess.values()].sort((x, y) => x.start - y.start || x.id.localeCompare(y.id)).slice(-MAX_SESSIONS);

  const progress: DB['progress'] = {};
  const gameStars: DB['gameStars'] = {};
  const settings: DB['settings'] = {};
  for (const c of children) {
    const pa = local.progress[c.id] ?? {}, pb = remote.progress[c.id] ?? {};
    progress[c.id] = {};
    for (const k of new Set([...Object.keys(pa), ...Object.keys(pb)])) progress[c.id][k] = pa[k] && pb[k] ? betterProgress(pa[k], pb[k]) : pa[k] ?? pb[k];
    const sa = local.gameStars[c.id] ?? {}, sb = remote.gameStars[c.id] ?? {};
    gameStars[c.id] = {};
    for (const k of new Set([...Object.keys(sa), ...Object.keys(sb)])) gameStars[c.id][k] = Math.max(sa[k] ?? 0, sb[k] ?? 0);
    if (local.settings[c.id] ?? remote.settings[c.id]) settings[c.id] = local.settings[c.id] ?? remote.settings[c.id];
  }

  return {
    version: 1,
    children,
    activeChildId: children.some((c) => c.id === local.activeChildId) ? local.activeChildId : children[0]?.id ?? null,
    progress,
    sessions,
    settings,
    gameStars,
    parentPin: local.parentPin ?? remote.parentPin ?? null,
    privacy: local.privacy ?? remote.privacy ?? { retentionDays: 0 },
    deletedChildren: [...gone],
  };
}

/** What is stored in the cloud: everything except the device-only PIN. */
export const toCloud = (d: DB): DB => ({ ...d, parentPin: null });

/* ═════════ Sync engine ═════════ */
export interface SyncUser { uid: string; email: string | null; admin: boolean }
export interface SyncBackend {
  onAuth(cb: (u: SyncUser | null) => void): void;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  pull(): Promise<DB | null>;
  push(db: DB): Promise<void>;
  deleteCloud(): Promise<void>;
  pullContent(): Promise<string | null>;
  pushContent(packJson: string): Promise<void>;
}

export interface SyncState { configured: boolean; user: SyncUser | null; status: 'off' | 'idle' | 'syncing' | 'error'; lastSync: number | null; error: string | null }
let state: SyncState = { configured: false, user: null, status: 'off', lastSync: null, error: null };
const listeners = new Set<() => void>();
const set = (p: Partial<SyncState>) => {
  state = { ...state, ...p };
  listeners.forEach((l) => l());
};
export const useSync = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);

let backend: SyncBackend | null = null;
let running = false;
let again = false;

export const firebaseConfigured = () => !!(import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID);

export async function syncNow(): Promise<void> {
  if (!backend || !state.user) return;
  if (running) { again = true; return; }
  running = true;
  set({ status: 'syncing', error: null });
  try {
    const store = await import('./store');
    const remote = await backend.pull();
    const local = store.getDB();
    const merged = remote ? mergeDB(local, remote) : local;
    if (JSON.stringify(merged) !== JSON.stringify(local)) store.replaceDB(merged);
    await backend.push(toCloud(merged));
    const pack = await backend.pullContent();
    if (pack) await applyCloudContent(pack);
    set({ status: 'idle', lastSync: Date.now() });
  } catch (e) {
    set({ status: 'error', error: (e as Error).message || 'Sync failed' });
  } finally {
    running = false;
    if (again) { again = false; void syncNow(); }
  }
}

const CONTENT_SEEN = 'mathverse:cloud-content-at';
async function applyCloudContent(json: string) {
  const content = await import('./content');
  const { pack } = content.parsePack(json);
  const seen = Number(localStorage.getItem(CONTENT_SEEN) ?? 0);
  if (pack.exportedAt > seen && !content.adminOk()) {
    content.cms.replaceEditorial(pack);
    localStorage.setItem(CONTENT_SEEN, String(pack.exportedAt));
  }
}

export async function startSync() {
  if (!firebaseConfigured()) return;
  set({ configured: true });
  try {
    const { createFirebaseBackend } = await import('./firebase');
    backend = await createFirebaseBackend();
  } catch (e) {
    set({ status: 'error', error: (e as Error).message });
    return;
  }
  backend.onAuth((user) => {
    set({ user, status: user ? 'idle' : 'off' });
    if (user) void syncNow();
  });
  const store = await import('./store');
  let t: number | undefined;
  store.subscribeDB(() => {
    window.clearTimeout(t);
    t = window.setTimeout(() => void syncNow(), 20_000);
  });
  window.addEventListener('online', () => void syncNow());
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && void syncNow());
}

const need = () => {
  if (!backend) throw new Error('Cloud sync is not set up in this build.');
  return backend;
};
export const account = {
  signIn: (e: string, p: string) => need().signIn(e, p),
  signUp: (e: string, p: string) => need().signUp(e, p),
  signOut: () => need().signOut(),
  async deleteCloud() {
    await need().deleteCloud();
    set({ lastSync: null });
  },
  publishContent: (json: string) => need().pushContent(json),
};
