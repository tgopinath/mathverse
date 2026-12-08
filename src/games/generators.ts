import type { Level } from '../lib/learning';
import { choicesAround, pick, randInt, shuffle, type Rng } from '../lib/rng';

/** Question engine: one pure generator per game. Each level widens the range and removes support. */

export const FRUITS = ['apple', 'orange', 'strawberry', 'pear'] as const;
export const ANIMALS = ['bunny', 'chick', 'hedgehog', 'ladybug'] as const;
export type Fruit = (typeof FRUITS)[number];
export type Animal = (typeof ANIMALS)[number];

export interface Spot { x: number; y: number }

/** Spreads n items over a jittered grid (percent coordinates) so none overlap. */
export function scatter(rng: Rng, n: number, aspect = 1.6): Spot[] {
  const cols = Math.max(1, Math.ceil(Math.sqrt(n * aspect)));
  const rows = Math.max(1, Math.ceil(n / cols));
  const cells = shuffle(rng, Array.from({ length: cols * rows }, (_, i) => i)).slice(0, n);
  return cells.map((c) => {
    const cx = c % cols;
    const cy = Math.floor(c / cols);
    return {
      x: ((cx + 0.5 + (rng() - 0.5) * 0.35) / cols) * 100,
      y: ((cy + 0.5 + (rng() - 0.5) * 0.3) / rows) * 100,
    };
  });
}

// 1 · Animal Counter
export interface CountQ { count: number; animal: Animal; options: number[]; spots: Spot[] }
export function genCount(level: Level, rng: Rng): CountQ {
  const [min, max, n] = level === 1 ? [1, 5, 3] : level === 2 ? [3, 10, 4] : [8, 20, 4];
  const count = randInt(rng, min, max);
  return { count, animal: pick(rng, ANIMALS), options: choicesAround(rng, count, n, 1, max + 2), spots: scatter(rng, count) };
}

// 2 · Fruit Basket
export interface BasketQ { target: number; fruit: Fruit; tree: number; dots: boolean }
export function genBasket(level: Level, rng: Rng): BasketQ {
  const [min, max, extra] = level === 1 ? [1, 5, 3] : level === 2 ? [3, 10, 3] : [8, 15, 3];
  const target = randInt(rng, min, max);
  return { target, fruit: pick(rng, FRUITS), tree: target + extra, dots: level === 1 };
}

// 3 · Number Train
export interface TrainQ { order: number[]; shuffled: number[]; step: number }
export function genTrain(level: Level, rng: Rng): TrainQ {
  let order: number[];
  let step = 1;
  if (level === 1) {
    const s = randInt(rng, 1, 7);
    order = [s, s + 1, s + 2];
  } else if (level === 2) {
    const s = randInt(rng, 1, 15);
    order = [0, 1, 2, 3].map((i) => s + i);
  } else {
    step = pick(rng, [1, 2, 5, 10]);
    const s = step === 1 ? randInt(rng, 10, 40) : step * randInt(rng, 1, 5);
    order = [0, 1, 2, 3, 4].map((i) => s + i * step);
  }
  let shuffled = shuffle(rng, order);
  for (let g = 0; shuffled.join() === order.join() && g < 10; g++) shuffled = shuffle(rng, order);
  if (shuffled.join() === order.join()) shuffled = [...order].reverse();
  return { order, shuffled, step };
}

// 4 · Bubble Numbers
export type BubbleMode = 'find' | 'after' | 'before' | 'between';
export interface BubbleQ { mode: BubbleMode; n: number; a: number; b: number; answer: number; bubbles: { id: number; value: number }[]; correctCount: number }
export function genBubble(level: Level, rng: Rng): BubbleQ {
  let mode: BubbleMode = 'find';
  let n = 0, a = 0, b = 0, answer: number;
  let distractors: number;
  let correctCount: number;
  let lo: number, hi: number;
  if (level === 1) {
    answer = n = randInt(rng, 1, 5); lo = 1; hi = 5; correctCount = 2; distractors = 5;
  } else if (level === 2) {
    answer = n = randInt(rng, 1, 20); lo = 1; hi = 20; correctCount = 3; distractors = 6;
  } else {
    mode = pick(rng, ['after', 'before', 'between'] as const);
    n = randInt(rng, 2, 19);
    answer = mode === 'after' ? n + 1 : n - 1;
    if (mode === 'between') { a = n - 1; b = n + 1; answer = n; }
    lo = Math.max(0, answer - 5); hi = answer + 5; correctCount = 2; distractors = 6;
  }
  const values: number[] = Array(correctCount).fill(answer);
  let guard = 0;
  while (values.length < correctCount + distractors && guard++ < 200) {
    const v = randInt(rng, lo, hi);
    if (v !== answer) values.push(v);
  }
  return { mode, n, a, b, answer, correctCount, bubbles: shuffle(rng, values).map((value, id) => ({ id, value })) };
}

// 5 · Fruit Addition
export interface AddQ { a: number; b: number; fruit: Fruit; options: number[] }
export function genAdd(level: Level, rng: Rng): AddQ {
  let a: number, b: number, n: number, max: number;
  if (level === 1) { a = randInt(rng, 1, 3); b = randInt(rng, 1, 5 - a); n = 3; max = 5; }
  else if (level === 2) { a = randInt(rng, 1, 6); b = randInt(rng, 1, 10 - a); n = 4; max = 10; }
  else { a = randInt(rng, 5, 12); b = randInt(rng, Math.max(3, 10 - a), Math.min(9, 20 - a)); n = 4; max = 20; }
  return { a, b, fruit: pick(rng, FRUITS), options: choicesAround(rng, a + b, n, 1, max + 2) };
}

// 6 · Number Bridge (a window of 9 stones)
export const STONES = 9;
export interface HopQ { mode: 'hop' | 'land'; start: number; add: number; min: number }
export function genHop(level: Level, rng: Rng): HopQ {
  if (level === 1) {
    const add = randInt(rng, 1, 3);
    return { mode: 'hop', start: randInt(rng, 0, 7 - add), add, min: 0 };
  }
  const add = level === 2 ? randInt(rng, 2, 6) : randInt(rng, 3, 8);
  const start = level === 2 ? randInt(rng, 0, 14) : randInt(rng, 15, 85);
  const r = randInt(rng, 0, STONES - 1 - add);
  return { mode: 'land', start, add, min: Math.max(0, start - r) };
}

// 7 · Balloon Pop
export interface PopQ { mode: 'pop' | 'until'; start: number; pop: number; remain: number; options: number[] }
export function genPop(level: Level, rng: Rng): PopQ {
  if (level === 3) {
    const start = randInt(rng, 8, 15);
    const remain = randInt(rng, 2, start - 3);
    const pop = start - remain;
    return { mode: 'until', start, pop, remain, options: choicesAround(rng, pop, 4, 1, start) };
  }
  const start = level === 1 ? randInt(rng, 2, 5) : randInt(rng, 5, 10);
  const pop = level === 1 ? randInt(rng, 1, start - 1) : randInt(rng, 2, start - 1);
  const remain = start - pop;
  return { mode: 'pop', start, pop, remain, options: choicesAround(rng, remain, level === 1 ? 3 : 4, 0, start) };
}

// 8 · Candy Takeaway
export interface CandyQ { a: number; b: number }
export function genCandy(level: Level, rng: Rng): CandyQ {
  if (level === 1) { const a = randInt(rng, 3, 5); return { a, b: randInt(rng, 1, 2) }; }
  if (level === 2) { const a = randInt(rng, 6, 10); return { a, b: randInt(rng, 2, 5) }; }
  const a = randInt(rng, 11, 20);
  return { a, b: randInt(rng, 3, 9) };
}
