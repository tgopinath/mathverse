import { GAMES, SKILLS, skillById, type AgeGroup, type GameMeta } from '../data/curriculum';
import type { SkillProgress, Status } from './learning';

export interface SessionLite {
  gameId: string;
  start: number;
}

export interface Recommendation {
  game: GameMeta;
  reason: 'support' | 'practice' | 'new' | 'review';
}

const prereqsMet = (skillId: string, progress: Record<string, SkillProgress>) =>
  skillById(skillId).prerequisites.every((p) => {
    const s = progress[p]?.status;
    return s === 'confident' || s === 'mastered' || (progress[p]?.attempts ?? 0) >= 8;
  });

const WEIGHT: Record<Status, number> = { support: 5, practicing: 4, new: 3, confident: 1.5, mastered: 0.6 };

/**
 * Chooses the next game. Skills needing support and in progress come first, then new skills
 * whose prerequisites are met, with a light review of confident skills. Never repeats the last game
 * when another is available.
 */
export function recommendNext(
  age: AgeGroup,
  progress: Record<string, SkillProgress>,
  sessions: SessionLite[],
  unlockedWorlds: Set<string>,
): Recommendation | null {
  const last = sessions.length ? sessions[sessions.length - 1].gameId : null;
  const playCount = (id: string) => sessions.filter((s) => s.gameId === id).length;
  let best: { g: GameMeta; score: number; reason: Recommendation['reason'] } | null = null;
  for (const g of GAMES) {
    if (!unlockedWorlds.has(g.worldId) || g.hidden) continue;
    const skill = g.skills[0];
    if (!skillById(skill).ages.includes(age) && !g.levelSkills) continue;
    const p = progress[skill];
    const status: Status = p?.status ?? 'new';
    if (status === 'new' && !prereqsMet(skill, progress)) continue;
    let score = WEIGHT[status];
    if (g.id === last) score -= 4;
    score -= Math.min(playCount(g.id), 6) * 0.15;
    const reason: Recommendation['reason'] =
      status === 'support' ? 'support' : status === 'new' ? 'new' : status === 'practicing' ? 'practice' : 'review';
    if (!best || score > best.score) best = { g, score, reason };
  }
  return best ? { game: best.g, reason: best.reason } : null;
}

export interface Insight {
  tone: 'celebrate' | 'practice' | 'support';
  text: string;
}

/** Plain-language parent insights. Never labels a child as failing or compares to others. */
export function parentInsights(
  name: string,
  progress: Record<string, SkillProgress>,
  rec: Recommendation | null,
): Insight[] {
  const out: Insight[] = [];
  const by = (st: Status[]) => SKILLS.filter((s) => progress[s.id] && st.includes(progress[s.id].status));
  const strong = by(['confident', 'mastered']);
  const help = by(['support']);
  const practising = by(['practicing']);
  if (strong.length) {
    out.push({ tone: 'celebrate', text: `${name} is becoming confident with ${strong.map((s) => s.title.toLowerCase()).join(', ')}.` });
  }
  for (const s of help.slice(0, 2)) {
    const g = GAMES.find((x) => x.skills.includes(s.id));
    out.push({ tone: 'support', text: `${s.title} needs a little more support. Playing ${g?.title ?? 'it'} together, and counting out loud with real objects, will help.` });
  }
  if (practising.length && !help.length) {
    out.push({ tone: 'practice', text: `${name} is practising ${practising.map((s) => s.title.toLowerCase()).slice(0, 3).join(', ')}. Short, regular sessions work best.` });
  }
  if (rec) {
    out.push({ tone: 'practice', text: `Try ${rec.game.title} next: ${rec.game.blurb.toLowerCase()}` });
  }
  if (!out.length) out.push({ tone: 'practice', text: `${name} hasn't played yet. Number Forest is a great place to start.` });
  return out;
}
