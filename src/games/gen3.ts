import type { Level } from '../lib/learning';
import { choicesAround, pick, randInt, shuffle, type Rng } from '../lib/rng';

/** Question engine, Phase 4: Fraction Wall and Story Time. All pure and seedable. */

/* ─────────── Fraction Wall ─────────── */
export type FracQ =
  /** Two unit fractions: which piece is bigger? `answer` is the index of the bigger one. */
  | { mode: 'bigger'; dens: [number, number]; answer: 0 | 1 }
  /** k/n = ?/(n×m). */
  | { mode: 'equal'; k: number; n: number; m: number; options: number[] }
  /** k tenths as a decimal. */
  | { mode: 'decimal'; k: number; options: string[] };

export function genFrac(level: Level, rng: Rng): FracQ {
  if (level === 1) {
    const [a, b] = shuffle(rng, [2, 3, 4, 5, 6, 8]).slice(0, 2);
    return { mode: 'bigger', dens: [a, b], answer: a < b ? 0 : 1 };
  }
  if (level === 2) {
    const n = pick(rng, [2, 3, 4, 5]);
    const k = randInt(rng, 1, n - 1);
    const m = n === 5 ? 2 : pick(rng, [2, 3]);
    const top = n * m;
    return { mode: 'equal', k, n, m, options: choicesAround(rng, k * m, 4, 1, top - 1) };
  }
  const k = randInt(rng, 1, 9);
  const wrong = [`0.0${k}`, `${k}.0`, `0.${10 - k}`].filter((s) => s !== `0.${k}`);
  return { mode: 'decimal', k, options: shuffle(rng, [`0.${k}`, ...new Set(wrong)]) };
}

export const fracAnswer = (q: FracQ): string =>
  q.mode === 'bigger' ? `1/${q.dens[q.answer]}` : q.mode === 'equal' ? String(q.k * q.m) : `0.${q.k}`;

/* ─────────── Story Time ─────────── */
export type StoryKind = 'join' | 'leave' | 'groups' | 'share';
export interface StoryQ {
  kind: StoryKind;
  /** Key of the story template (strings `st_<id>_1`, `st_<id>_2`, `st_<id>_q`). */
  id: string;
  who: string;
  item: string;
  a: number;
  b: number;
  answer: number;
  options: number[];
}

/** Each template: the sprite it shows and the maths it tells. Names are Tamil first names. */
export const STORIES: { id: string; kind: StoryKind; item: string }[] = [
  { id: 'paati', kind: 'join', item: 'orange' },
  { id: 'kolam', kind: 'join', item: 'star' },
  { id: 'chicks', kind: 'join', item: 'chick' },
  { id: 'balloons', kind: 'leave', item: 'balloon' },
  { id: 'cupcakes', kind: 'leave', item: 'cupcake' },
  { id: 'bunnies', kind: 'leave', item: 'bunny' },
  { id: 'laddoo', kind: 'groups', item: 'candy' },
  { id: 'garden', kind: 'groups', item: 'apple' },
  { id: 'cookies', kind: 'share', item: 'cookie' },
  { id: 'strawberries', kind: 'share', item: 'strawberry' },
];
export const STORY_NAMES = ['Meena', 'Arun', 'Kavin', 'Priya', 'Nila', 'Surya'];

export function genStory(level: Level, rng: Rng): StoryQ {
  const kinds: StoryKind[] = level === 1 ? ['join', 'leave'] : level === 2 ? ['join', 'leave', 'groups'] : ['groups', 'share'];
  const kind = pick(rng, kinds);
  const s = pick(rng, STORIES.filter((x) => x.kind === kind));
  const who = pick(rng, STORY_NAMES);
  const max = level === 1 ? 10 : 20;
  let a: number;
  let b: number;
  let answer: number;
  if (kind === 'join') {
    answer = randInt(rng, 3, max);
    a = randInt(rng, 1, answer - 1);
    b = answer - a;
  } else if (kind === 'leave') {
    a = randInt(rng, 3, max);
    b = randInt(rng, 1, a - 1);
    answer = a - b;
  } else if (kind === 'groups') {
    a = level === 2 ? pick(rng, [2, 5, 10]) : randInt(rng, 2, 5); // groups
    b = level === 2 ? randInt(rng, 1, 2) : randInt(rng, 2, 5); // in each
    answer = a * b;
  } else {
    b = randInt(rng, 2, 4); // children
    answer = randInt(rng, 2, 5); // each
    a = answer * b;
  }
  return { kind, id: s.id, who, item: s.item, a, b, answer, options: choicesAround(rng, answer, 4, 0, Math.max(answer + 5, 12)) };
}
