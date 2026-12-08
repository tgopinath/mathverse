/**
 * Learning engine. Pure functions only — no storage, no timing.
 * Adaptation is driven by demonstrated understanding over several questions, never by speed.
 */
export type Level = 1 | 2 | 3;
export type Status = 'new' | 'practicing' | 'confident' | 'mastered' | 'support';

export interface Outcome {
  /** 1 = first try, no hint · 0.4 = solved after retry or with a hint · 0 = answer revealed */
  score: number;
  level: Level;
  at: number;
}

export interface SkillProgress {
  skillId: string;
  level: Level;
  attempts: number;
  firstTry: number;
  hints: number;
  recent: Outcome[];
  mastery: number;
  status: Status;
  lastPracticedAt: number;
}

export interface QuestionResult {
  solved: boolean;
  firstTry: boolean;
  hinted: boolean;
}

/** Mastery ceiling reachable at each level. */
export const CAP: Record<Level, number> = { 1: 45, 2: 75, 3: 100 };
const RECENT = 10;
const UP_WINDOW = 5;
const UP_NEEDED = 4;
const DOWN_WINDOW = 3;

export function newProgress(skillId: string, level: Level = 1): SkillProgress {
  return {
    skillId,
    level,
    attempts: 0,
    firstTry: 0,
    hints: 0,
    recent: [],
    mastery: level > 1 ? CAP[(level - 1) as Level] : 0,
    status: 'new',
    lastPracticedAt: 0,
  };
}

export function scoreOf(r: QuestionResult): number {
  if (!r.solved) return 0;
  return r.firstTry && !r.hinted ? 1 : 0.4;
}

export function masteryOf(level: Level, recent: Outcome[]): number {
  const atLevel = recent.filter((o) => o.level === level).slice(-8);
  const base = level > 1 ? CAP[(level - 1) as Level] : 0;
  if (!atLevel.length) return base;
  const acc = atLevel.reduce((s, o) => s + o.score, 0) / atLevel.length;
  return Math.round(base + (CAP[level] - base) * acc);
}

export function statusOf(p: Pick<SkillProgress, 'level' | 'mastery' | 'attempts' | 'recent'>): Status {
  if (p.attempts === 0) return 'new';
  if (p.level === 3 && p.mastery >= 85) return 'mastered';
  if (p.mastery >= 55) return 'confident';
  const last5 = p.recent.slice(-5);
  if (p.attempts >= 5 && last5.reduce((s, o) => s + o.score, 0) / last5.length < 0.4) return 'support';
  return 'practicing';
}

export type LevelChange = 'up' | 'down' | null;

export function recordResult(
  p: SkillProgress,
  r: QuestionResult,
  now: number = Date.now(),
): { progress: SkillProgress; change: LevelChange } {
  const outcome: Outcome = { score: scoreOf(r), level: p.level, at: now };
  const recent = [...p.recent, outcome].slice(-RECENT);
  const atLevel = recent.filter((o) => o.level === p.level);
  let level = p.level;
  let change: LevelChange = null;

  const upWin = atLevel.slice(-UP_WINDOW);
  const downWin = atLevel.slice(-DOWN_WINDOW);
  if (level < 3 && upWin.length === UP_WINDOW && upWin.filter((o) => o.score === 1).length >= UP_NEEDED) {
    level = (level + 1) as Level;
    change = 'up';
  } else if (level > 1 && downWin.length === DOWN_WINDOW && downWin.every((o) => o.score < 1)) {
    level = (level - 1) as Level;
    change = 'down';
  }

  const attempts = p.attempts + 1;
  const mastery = masteryOf(level, recent);
  const next: SkillProgress = {
    ...p,
    level,
    attempts,
    firstTry: p.firstTry + (r.solved && r.firstTry && !r.hinted ? 1 : 0),
    hints: p.hints + (r.hinted ? 1 : 0),
    recent,
    mastery,
    lastPracticedAt: now,
    status: 'practicing',
  };
  next.status = statusOf(next);
  return { progress: next, change };
}

/** Accuracy (0–1) of first-try solves across everything recorded. */
export const accuracyOf = (p: SkillProgress) => (p.attempts ? p.firstTry / p.attempts : 0);
