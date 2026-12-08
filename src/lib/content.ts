import { useSyncExternalStore } from 'react';
import { GAMES, SKILLS, WORLDS, type AgeGroup, type WorldId } from '../data/curriculum';
import type { Level } from './learning';
import { uid } from './rng';

/**
 * Content service (admin CMS). Holds editorial overrides for worlds, games and skills, the
 * question bank, uploaded assets and problem reports. Overrides are applied on top of the
 * built-in curriculum so a bad edit can always be reverted to the shipped default.
 */

export const QTYPES = ['choice', 'fill', 'count', 'order', 'compare', 'match', 'numberline'] as const;
export type QType = (typeof QTYPES)[number];

export const QTYPE_LABEL: Record<QType, string> = {
  choice: 'Multiple choice',
  fill: 'Fill in the blank',
  count: 'Object counting',
  order: 'Number arrangement',
  compare: 'Visual comparison',
  match: 'Matching pairs',
  numberline: 'Number line',
};

export interface QConfig {
  options?: string[];
  answer?: number;
  sprite?: string;
  count?: number;
  numbers?: number[];
  descending?: boolean;
  left?: number;
  right?: number;
  ask?: 'more' | 'fewer';
  pairs?: number[];
  min?: number;
  max?: number;
  template?: string;
}

export interface Question {
  id: string;
  worldId: WorldId;
  skillId: string;
  ageGroups: AgeGroup[];
  difficulty: Level;
  objective: string;
  instructions: string;
  type: QType;
  config: QConfig;
  hint: string;
  feedback: string;
  imageAsset?: string;
  audioAsset?: string;
  published: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Report {
  id: string;
  gameId: string;
  level: number;
  reason: 'too-hard' | 'broken' | 'confusing' | 'other';
  ageGroup: AgeGroup;
  createdAt: number;
  status: 'open' | 'resolved' | 'dismissed';
  note: string;
}

export interface WorldEdit { title?: string; tagline?: string; objectives?: string[]; published?: boolean }
export interface GameEdit { title?: string; blurb?: string; howTo?: string; published?: boolean }
export interface SkillEdit { title?: string; objective?: string; prerequisites?: string[]; ages?: AgeGroup[] }

export interface Content {
  version: 1;
  worlds: Record<string, WorldEdit>;
  games: Record<string, GameEdit>;
  skills: Record<string, SkillEdit>;
  questions: Question[];
  reports: Report[];
  admin: { salt: string; hash: string } | null;
  publishedAt: number | null;
}

const KEY = 'mathverse:content:v1';
const empty = (): Content => ({ version: 1, worlds: {}, games: {}, skills: {}, questions: [], reports: [], admin: null, publishedAt: null });

/* ─── Built-in defaults, captured before any override is applied ─── */
const BASE = {
  worlds: Object.fromEntries(WORLDS.map((w) => [w.id, { title: w.title, tagline: w.tagline, objectives: [...w.objectives], open: w.open }])),
  games: Object.fromEntries(GAMES.map((g) => [g.id, { title: g.title, blurb: g.blurb, howTo: g.howTo }])),
  skills: Object.fromEntries(SKILLS.map((s) => [s.id, { title: s.title, objective: s.objective, prerequisites: [...s.prerequisites], ages: [...s.ages] }])),
};
export const baseOf = BASE;

function load(): Content {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...empty(), ...JSON.parse(raw) };
  } catch {
    /* unavailable: run with defaults */
  }
  return empty();
}

let content: Content = load();
const listeners = new Set<() => void>();

/** Writes overrides into the live curriculum objects, then notifies screens. */
export function applyContent(c: Content = content) {
  for (const w of WORLDS) {
    const b = BASE.worlds[w.id];
    const e = c.worlds[w.id] ?? {};
    w.title = e.title || b.title;
    w.tagline = e.tagline || b.tagline;
    w.objectives = e.objectives?.length ? e.objectives : b.objectives;
    w.open = b.open && e.published !== false;
  }
  for (const g of GAMES) {
    if (g.bonus) {
      const qs = publishedFor(g.worldId, c);
      g.hidden = qs.length === 0;
      g.skills = qs.length ? [...new Set(qs.map((q) => q.skillId))] : g.skills;
      continue;
    }
    const b = BASE.games[g.id];
    const e = c.games[g.id] ?? {};
    g.title = e.title || b.title;
    g.blurb = e.blurb || b.blurb;
    g.howTo = e.howTo || b.howTo;
    g.hidden = e.published === false;
  }
  for (const s of SKILLS) {
    const b = BASE.skills[s.id];
    const e = c.skills[s.id] ?? {};
    s.title = e.title || b.title;
    s.objective = e.objective || b.objective;
    s.prerequisites = e.prerequisites ?? b.prerequisites;
    s.ages = e.ages?.length ? e.ages : b.ages;
  }
}

function commit(next: Content) {
  content = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(content));
  } catch {
    /* quota: keep in memory */
  }
  applyContent(content);
  version++;
  listeners.forEach((l) => l());
}
let version = 0;
const update = (fn: (c: Content) => void) => {
  const next = structuredClone(content);
  fn(next);
  commit(next);
};

applyContent(content);

export const getContent = () => content;
export const useContent = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => content,
  );
export const contentVersion = () => version;
export const subscribeContent = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function publishedFor(worldId: string, c: Content = content): Question[] {
  return c.questions.filter((q) => q.published && q.worldId === worldId && validateQuestion(q).length === 0);
}

/* ─── Question engine: validation ─── */
export function validateQuestion(q: Question): string[] {
  const e: string[] = [];
  const c = q.config;
  const int = (v: unknown) => typeof v === 'number' && Number.isInteger(v);
  if (!q.instructions.trim()) e.push('Instructions are required.');
  if (!q.objective.trim()) e.push('Learning objective is required.');
  if (!SKILLS.some((s) => s.id === q.skillId)) e.push('Choose a skill.');
  if (!q.ageGroups.length) e.push('Choose at least one age group.');
  switch (q.type) {
    case 'choice':
      if (!c.options || c.options.filter((o) => o.trim()).length < 2) e.push('Add at least two options.');
      else if (!int(c.answer) || c.answer! < 0 || c.answer! >= c.options.length) e.push('Mark the correct option.');
      if (c.options && new Set(c.options.map((o) => o.trim())).size !== c.options.length) e.push('Options must be different.');
      break;
    case 'fill':
      if (!c.template || (c.template.match(/_/g) ?? []).length !== 1) e.push('Template needs exactly one _ for the blank, e.g. 3 + _ = 7.');
      if (!int(c.answer)) e.push('Enter the whole-number answer.');
      break;
    case 'count':
      if (!int(c.count) || c.count! < 1 || c.count! > 20) e.push('Count must be 1 to 20.');
      if (!c.options || c.options.length < 2) e.push('Add at least two answer choices.');
      else if (!c.options.map(Number).includes(c.count!)) e.push('Choices must include the correct count.');
      break;
    case 'order':
      if (!c.numbers || c.numbers.length < 3 || c.numbers.length > 6) e.push('Use 3 to 6 numbers.');
      else if (new Set(c.numbers).size !== c.numbers.length) e.push('Numbers must be different.');
      break;
    case 'compare':
      if (!int(c.left) || !int(c.right) || c.left! < 0 || c.right! < 0 || c.left! > 20 || c.right! > 20) e.push('Both amounts must be 0 to 20.');
      else if (c.left === c.right) e.push('The two amounts must differ.');
      break;
    case 'match':
      if (!c.pairs || c.pairs.length < 2 || c.pairs.length > 5) e.push('Use 2 to 5 numbers to match.');
      else if (new Set(c.pairs).size !== c.pairs.length || c.pairs.some((v) => !int(v) || v < 1 || v > 10)) e.push('Numbers must be different, 1 to 10.');
      break;
    case 'numberline':
      if (!int(c.min) || !int(c.max) || c.max! - c.min! < 4 || c.max! - c.min! > 10) e.push('Line must span 4 to 10 steps.');
      else if (!int(c.answer) || c.answer! < c.min! || c.answer! > c.max!) e.push('Answer must be on the line.');
      break;
  }
  if (q.imageAsset && !q.imageAsset.startsWith('asset_')) e.push('Image reference is invalid.');
  if (q.audioAsset && !q.audioAsset.startsWith('asset_')) e.push('Audio reference is invalid.');
  return e;
}

export const answerText = (q: Question): string => {
  const c = q.config;
  switch (q.type) {
    case 'choice': return c.options?.[c.answer ?? 0] ?? '';
    case 'fill': case 'numberline': return String(c.answer);
    case 'count': return String(c.count);
    case 'order': return [...(c.numbers ?? [])].sort((a, b) => (c.descending ? b - a : a - b)).join(', ');
    case 'compare': return String((c.ask === 'fewer') === ((c.left ?? 0) < (c.right ?? 0)) ? c.left : c.right);
    case 'match': return 'each number with its dots';
  }
};

export function blankQuestion(worldId: WorldId = 'forest'): Question {
  const now = Date.now();
  return {
    id: 'q_' + uid(), worldId, skillId: 'count-10', ageGroups: ['little', 'curious'], difficulty: 1,
    objective: '', instructions: '', type: 'choice', config: { options: ['', ''], answer: 0 }, hint: '', feedback: '',
    published: false, createdAt: now, updatedAt: now,
  };
}

/* ─── Admin access ─── */
export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export const newSalt = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const hashSecret = async (secret: string, salt: string) => sha256(`${salt}:${secret}`);

const ADMIN_SESSION = 'mathverse:admin-until';
export const adminOk = () => {
  try {
    return Number(sessionStorage.getItem(ADMIN_SESSION) ?? 0) > Date.now();
  } catch {
    return false;
  }
};
export const startAdminSession = () => {
  try {
    sessionStorage.setItem(ADMIN_SESSION, String(Date.now() + 30 * 60_000));
  } catch {
    /* ignore */
  }
};
export const endAdminSession = () => {
  try {
    sessionStorage.removeItem(ADMIN_SESSION);
  } catch {
    /* ignore */
  }
};

/* ─── Mutations ─── */
export const cms = {
  async setAdminPasscode(pass: string) {
    const salt = newSalt();
    const hash = await hashSecret(pass, salt);
    update((c) => void (c.admin = { salt, hash }));
  },
  async checkAdmin(pass: string) {
    if (!content.admin) return false;
    return (await hashSecret(pass, content.admin.salt)) === content.admin.hash;
  },
  editWorld: (id: string, e: WorldEdit) => update((c) => void (c.worlds[id] = { ...c.worlds[id], ...e })),
  editGame: (id: string, e: GameEdit) => update((c) => void (c.games[id] = { ...c.games[id], ...e })),
  editSkill: (id: string, e: SkillEdit) => update((c) => void (c.skills[id] = { ...c.skills[id], ...e })),
  resetWorld: (id: string) => update((c) => void delete c.worlds[id]),
  resetGame: (id: string) => update((c) => void delete c.games[id]),
  resetSkill: (id: string) => update((c) => void delete c.skills[id]),
  saveQuestion(q: Question) {
    update((c) => {
      const i = c.questions.findIndex((x) => x.id === q.id);
      const next = { ...q, updatedAt: Date.now(), published: q.published && validateQuestion(q).length === 0 };
      if (i >= 0) c.questions[i] = next;
      else c.questions.push(next);
    });
  },
  deleteQuestion: (id: string) => update((c) => void (c.questions = c.questions.filter((q) => q.id !== id))),
  setPublished: (id: string, on: boolean) =>
    update((c) => {
      const q = c.questions.find((x) => x.id === id);
      if (q) q.published = on && validateQuestion(q).length === 0;
    }),
  report(r: Omit<Report, 'id' | 'createdAt' | 'status' | 'note'>) {
    update((c) => {
      c.reports.push({ ...r, id: 'r_' + uid(), createdAt: Date.now(), status: 'open', note: '' });
      if (c.reports.length > 500) c.reports = c.reports.slice(-500);
    });
  },
  reviewReport: (id: string, status: Report['status'], note: string) =>
    update((c) => {
      const r = c.reports.find((x) => x.id === id);
      if (r) Object.assign(r, { status, note });
    }),
  markPublished: () => update((c) => void (c.publishedAt = Date.now())),
  replaceEditorial(pack: Pick<Content, 'worlds' | 'games' | 'skills' | 'questions'>) {
    update((c) => {
      c.worlds = pack.worlds;
      c.games = pack.games;
      c.skills = pack.skills;
      c.questions = pack.questions;
    });
  },
};

/* ─── Assets (IndexedDB) with safe upload checks ─── */
export const ASSET_RULES = {
  image: { types: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'], max: 1_000_000 },
  audio: { types: ['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/aac'], max: 2_000_000 },
};
export interface AssetMeta { id: string; name: string; kind: 'image' | 'audio'; type: string; size: number; createdAt: number }

/** Checks the real file signature, not just the name or claimed type. SVG and HTML are refused. */
export function sniff(bytes: Uint8Array): string | null {
  const s = (o: number, str: string) => [...str].every((ch, i) => bytes[o + i] === ch.charCodeAt(0));
  if (bytes[0] === 0x89 && s(1, 'PNG')) return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (s(0, 'GIF8')) return 'image/gif';
  if (s(0, 'RIFF') && s(8, 'WEBP')) return 'image/webp';
  if (s(0, 'RIFF') && s(8, 'WAVE')) return 'audio/wav';
  if (s(0, 'OggS')) return 'audio/ogg';
  if (s(0, 'ID3') || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)) return 'audio/mpeg';
  if (s(4, 'ftyp')) return 'audio/mp4';
  return null;
}

const DBN = 'mathverse-assets';
function idb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DBN, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('blobs');
      r.result.createObjectStore('meta', { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const tx = async <T,>(stores: string[], mode: IDBTransactionMode, fn: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> => {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction(stores, mode);
    const req = fn(t);
    t.oncomplete = () => res(req ? (req as IDBRequest<T>).result : undefined);
    t.onerror = () => rej(t.error);
  });
};

export async function addAsset(file: File): Promise<AssetMeta> {
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const real = sniff(bytes);
  if (!real) throw new Error('This file type is not allowed. Use PNG, JPEG, WebP or GIF images, or MP3, OGG, WAV or M4A audio.');
  const kind = real.startsWith('image/') ? 'image' : 'audio';
  const rule = ASSET_RULES[kind];
  if (file.size > rule.max) throw new Error(`${kind === 'image' ? 'Images' : 'Audio files'} must be under ${rule.max / 1_000_000} MB.`);
  const meta: AssetMeta = { id: 'asset_' + uid(), name: file.name.replace(/[^\w.\- ]/g, '').slice(0, 60) || kind, kind, type: real, size: file.size, createdAt: Date.now() };
  const blob = new Blob([await file.arrayBuffer()], { type: real });
  await tx(['blobs', 'meta'], 'readwrite', (t) => {
    t.objectStore('blobs').put(blob, meta.id);
    t.objectStore('meta').put(meta);
  });
  return meta;
}
export const listAssets = async () => ((await tx<AssetMeta[]>(['meta'], 'readonly', (t) => t.objectStore('meta').getAll())) ?? []).sort((a, b) => b.createdAt - a.createdAt);
export const getAssetBlob = (id: string) => tx<Blob>(['blobs'], 'readonly', (t) => t.objectStore('blobs').get(id));
export const deleteAsset = (id: string) => tx(['blobs', 'meta'], 'readwrite', (t) => {
  t.objectStore('blobs').delete(id);
  t.objectStore('meta').delete(id);
});

const urls = new Map<string, string>();
export async function assetUrl(id: string): Promise<string | null> {
  if (urls.has(id)) return urls.get(id)!;
  const b = await getAssetBlob(id).catch(() => undefined);
  if (!b) return null;
  const u = URL.createObjectURL(b);
  urls.set(id, u);
  return u;
}

/* ─── Content packs (publishing between devices / to the backend later) ─── */
export interface ContentPack {
  format: 'mathverse-content';
  version: 1;
  exportedAt: number;
  worlds: Content['worlds'];
  games: Content['games'];
  skills: Content['skills'];
  questions: Question[];
}
export const exportPack = (): ContentPack => ({ format: 'mathverse-content', version: 1, exportedAt: Date.now(), worlds: content.worlds, games: content.games, skills: content.skills, questions: content.questions });

/** Validates an uploaded pack. Unknown ids are dropped; invalid questions are kept as drafts. */
export function parsePack(text: string): { pack: ContentPack; notes: string[] } {
  const data = JSON.parse(text);
  if (data?.format !== 'mathverse-content' || data.version !== 1) throw new Error('This is not a MathVerse content pack.');
  const notes: string[] = [];
  const keep = <T,>(obj: Record<string, T> | undefined, ids: Set<string>, label: string) => {
    const out: Record<string, T> = {};
    for (const [k, v] of Object.entries(obj ?? {})) {
      if (ids.has(k)) out[k] = v;
      else notes.push(`Skipped unknown ${label} "${k}".`);
    }
    return out;
  };
  const str = (v: unknown, max = 400) => (typeof v === 'string' ? v.slice(0, max) : '');
  const questions: Question[] = (Array.isArray(data.questions) ? data.questions : []).slice(0, 2000).map((q: Question) => {
    const clean: Question = {
      ...blankQuestion(),
      ...q,
      id: /^q_[\w]+$/.test(q.id) ? q.id : 'q_' + uid(),
      instructions: str(q.instructions), objective: str(q.objective), hint: str(q.hint), feedback: str(q.feedback),
      imageAsset: undefined, audioAsset: undefined,
    };
    if (q.imageAsset || q.audioAsset) notes.push(`Question "${clean.instructions.slice(0, 30)}": re-attach its image or audio on this device.`);
    if (clean.published && validateQuestion(clean).length) {
      clean.published = false;
      notes.push(`Question "${clean.instructions.slice(0, 30)}" had problems and was unpublished.`);
    }
    return clean;
  });
  return {
    pack: {
      format: 'mathverse-content', version: 1, exportedAt: Number(data.exportedAt) || Date.now(),
      worlds: keep(data.worlds, new Set(WORLDS.map((w) => w.id)), 'world'),
      games: keep(data.games, new Set(GAMES.map((g) => g.id)), 'game'),
      skills: keep(data.skills, new Set(SKILLS.map((s) => s.id)), 'skill'),
      questions,
    },
    notes,
  };
}
