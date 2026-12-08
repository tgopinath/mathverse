import type { Level } from '../lib/learning';
import { choicesAround, pick, randInt, shuffle, type Rng } from '../lib/rng';
import { STONES } from './generators';

/** Question engine, Phase 3: generators for the remaining 25 games. All pure and seedable. */

const distinctNear = (rng: Rng, must: number[], count: number, lo: number, hi: number, step = 1) => {
  const set = new Set(must);
  let g = 0;
  while (set.size < count && g++ < 400) {
    const base = pick(rng, must);
    const v = base + step * randInt(rng, -3, 3);
    if (v >= lo && v <= hi) set.add(v);
  }
  for (let v = lo; set.size < count && v <= hi; v++) set.add(v);
  return [...set].sort((a, b) => a - b);
};

/* ─────────── Number Forest ─────────── */
export interface MissingQ { seq: number[]; blanks: number[]; options: number[]; step: number }
export function genMissing(level: Level, rng: Rng): MissingQ {
  const step = level === 3 ? pick(rng, [2, 5, 10]) : 1;
  const len = level === 1 ? 5 : 6;
  const start = level === 1 ? randInt(rng, 1, 6) : level === 2 ? randInt(rng, 1, 14) : step * randInt(rng, 1, 4);
  const seq = Array.from({ length: len }, (_, i) => start + i * step);
  const nb = level === 1 ? 1 : 2;
  const blanks = shuffle(rng, Array.from({ length: len - 1 }, (_, i) => i + 1)).slice(0, nb).sort((a, b) => a - b);
  const answers = blanks.map((i) => seq[i]);
  return { seq, blanks, step, options: distinctNear(rng, answers, nb + 3, 0, seq[len - 1] + step * 2, step === 1 ? 1 : step) };
}

export type Rep = 'dots' | 'frame' | 'blocks';
export interface DetectiveQ { target: number; rep: Rep; signs: number[] }
export function genDetective(level: Level, rng: Rng): DetectiveQ {
  if (level === 1) {
    const target = randInt(rng, 1, 5);
    return { target, rep: 'dots', signs: shuffle(rng, distinctNear(rng, [target], 4, 1, 6)) };
  }
  if (level === 2) {
    const target = randInt(rng, 6, 20);
    return { target, rep: 'frame', signs: shuffle(rng, distinctNear(rng, [target], 6, 1, 20)) };
  }
  const tens = randInt(rng, 2, 9);
  const ones = randInt(rng, 1, 9);
  const target = tens * 10 + ones;
  const flip = ones * 10 + tens;
  const must = flip !== target && flip >= 10 ? [target, flip] : [target];
  return { target, rep: 'blocks', signs: shuffle(rng, distinctNear(rng, must, 6, 10, 99, 10).filter((v, i, a) => a.indexOf(v) === i)) };
}

/* ─────────── Addition Village ─────────── */
export interface RocketQ { target: number; cans: number[] }
export function genRocket(level: Level, rng: Rng): RocketQ {
  const target = level === 1 ? randInt(rng, 3, 5) : level === 2 ? randInt(rng, 6, 10) : randInt(rng, 11, 20);
  const a = randInt(rng, 1, target - 1);
  const cans = [a, target - a];
  while (cans.length < 6) cans.push(randInt(rng, 1, Math.max(2, target - 1)));
  return { target, cans: shuffle(rng, cans) };
}

export interface BakeryQ { cup: number; cook: number }
export function genBakery(level: Level, rng: Rng): BakeryQ {
  const [lo, hi] = level === 1 ? [1, 3] : level === 2 ? [2, 5] : [4, 9];
  return { cup: randInt(rng, lo, hi), cook: randInt(rng, lo, hi) };
}

/* ─────────── Subtraction Mountain ─────────── */
export interface BackQ { mode: 'hop' | 'land'; start: number; add: number; min: number; dir: -1 }
export function genBack(level: Level, rng: Rng): BackQ {
  if (level === 1) {
    const add = randInt(rng, 1, 3);
    return { mode: 'hop', start: randInt(rng, add + 1, 8), add, min: 0, dir: -1 };
  }
  const add = level === 2 ? randInt(rng, 2, 6) : randInt(rng, 3, 8);
  const start = level === 2 ? randInt(rng, add + 2, 20) : randInt(rng, 20, 90);
  const r = randInt(rng, 0, STONES - 1 - add);
  return { mode: 'land', start, add, min: Math.max(0, start - add - r), dir: -1 };
}

export type Blank = 'a' | 'b' | 'c';
export interface RescueQ { a: number; b: number; c: number; blank: Blank; options: number[] }
export function genRescue(level: Level, rng: Rng): RescueQ {
  const a = level === 1 ? randInt(rng, 3, 5) : level === 2 ? randInt(rng, 6, 10) : randInt(rng, 11, 20);
  const b = randInt(rng, 1, a - 1);
  const c = a - b;
  const blank: Blank = level === 1 ? 'c' : level === 2 ? pick(rng, ['b', 'c'] as const) : pick(rng, ['a', 'b', 'c'] as const);
  const ans = { a, b, c }[blank];
  return { a, b, c, blank, options: choicesAround(rng, ans, 4, 0, 25) };
}

/* ─────────── Multiplication Galaxy ─────────── */
export interface GroupsQ { groups: number; each: number; askTotal: boolean; options: number[] }
export function genGroups(level: Level, rng: Rng): GroupsQ {
  const groups = level === 1 ? 2 : level === 2 ? randInt(rng, 2, 3) : randInt(rng, 3, 4);
  const each = level === 1 ? randInt(rng, 2, 3) : level === 2 ? randInt(rng, 2, 4) : randInt(rng, 3, 5);
  return { groups, each, askTotal: level > 1, options: choicesAround(rng, groups * each, 4, 2, 30) };
}

export interface AlienQ { aliens: number; each: number; options: number[] }
export function genAlien(level: Level, rng: Rng): AlienQ {
  const aliens = level === 1 ? 2 : level === 2 ? randInt(rng, 2, 4) : randInt(rng, 3, 6);
  const each = level === 1 ? randInt(rng, 1, 3) : level === 2 ? pick(rng, [2, 5, 10]) : pick(rng, [3, 4, 5]);
  const total = aliens * each;
  return { aliens, each, options: distinctNear(rng, [total], 4, 1, 70, each) };
}

export interface TablesQ { step: number; count: number; size: number }
export function genTables(level: Level, rng: Rng): TablesQ {
  const step = level === 1 ? pick(rng, [5, 10]) : level === 2 ? pick(rng, [2, 5]) : pick(rng, [3, 4]);
  const count = step === 10 ? 5 : step === 5 ? 6 : step === 2 ? 8 : 7;
  const size = Math.min(50, Math.ceil((step * count) / 10) * 10);
  return { step, count, size };
}

export interface ArrayQ { mode: 'build' | 'total'; rows: number; cols: number; total: number }
export function genArray(level: Level, rng: Rng): ArrayQ {
  if (level === 3) {
    const total = pick(rng, [6, 8, 10, 12, 15, 16, 18, 20, 24]);
    return { mode: 'total', rows: 0, cols: 0, total };
  }
  const rows = level === 1 ? 2 : randInt(rng, 2, 4);
  const cols = level === 1 ? randInt(rng, 2, 4) : randInt(rng, 2, 5);
  return { mode: 'build', rows, cols, total: rows * cols };
}

/* ─────────── Division Candy Kingdom ─────────── */
export interface ShareQ { friends: number; each: number; extra: number; options: number[] }
export function genShare(level: Level, rng: Rng): ShareQ {
  const friends = level === 1 ? 2 : level === 2 ? randInt(rng, 2, 4) : randInt(rng, 3, 4);
  const each = level === 1 ? randInt(rng, 1, 3) : level === 2 ? randInt(rng, 2, 4) : randInt(rng, 2, 5);
  const extra = level === 3 ? randInt(rng, 1, friends - 1) : 0;
  return { friends, each, extra, options: choicesAround(rng, each, level === 1 ? 3 : 4, 1, 8) };
}

export interface PizzaQ { slices: number; shade: number }
export function genPizza(level: Level, rng: Rng): PizzaQ {
  if (level === 1) {
    const slices = pick(rng, [2, 4]);
    return { slices, shade: slices / 2 };
  }
  if (level === 2) {
    const slices = pick(rng, [4, 8]);
    return { slices, shade: pick(rng, [slices / 4, slices / 2, (3 * slices) / 4]) };
  }
  const slices = pick(rng, [3, 5, 6, 8]);
  return { slices, shade: randInt(rng, 1, slices - 1) };
}

/* ─────────── Shape City ─────────── */
export type ShapeKind = 'circle' | 'square' | 'triangle' | 'rectangle' | 'oval' | 'pentagon' | 'hexagon' | 'star' | 'diamond' | 'semicircle';
export interface Part { kind: ShapeKind; x: number; y: number; w: number; h: number; color: string; rot?: number }
/** Build models in a 200 × 160 box. */
export const MODELS: Record<string, Part[]> = {
  house: [
    { kind: 'square', x: 50, y: 60, w: 100, h: 90, color: '#ffd39a' },
    { kind: 'triangle', x: 40, y: 10, w: 120, h: 55, color: '#ff7a6b' },
    { kind: 'rectangle', x: 88, y: 100, w: 26, h: 50, color: '#9b6b4a' },
  ],
  car: [
    { kind: 'rectangle', x: 20, y: 70, w: 160, h: 45, color: '#5bb8ff' },
    { kind: 'semicircle', x: 55, y: 30, w: 90, h: 45, color: '#9fdcff' },
    { kind: 'circle', x: 38, y: 100, w: 40, h: 40, color: '#3a2f5c' },
    { kind: 'circle', x: 122, y: 100, w: 40, h: 40, color: '#3a2f5c' },
  ],
  rocket: [
    { kind: 'rectangle', x: 75, y: 45, w: 50, h: 85, color: '#e9e4ff' },
    { kind: 'triangle', x: 70, y: 0, w: 60, h: 48, color: '#ff6b8b' },
    { kind: 'circle', x: 86, y: 62, w: 28, h: 28, color: '#5bb8ff' },
    { kind: 'triangle', x: 40, y: 100, w: 36, h: 40, color: '#ffb340' },
    { kind: 'triangle', x: 124, y: 100, w: 36, h: 40, color: '#ffb340' },
  ],
  tree: [
    { kind: 'rectangle', x: 88, y: 100, w: 24, h: 55, color: '#9b6b4a' },
    { kind: 'triangle', x: 45, y: 50, w: 110, h: 60, color: '#4caf50' },
    { kind: 'triangle', x: 55, y: 15, w: 90, h: 50, color: '#5fcf6b' },
    { kind: 'star', x: 86, y: 0, w: 28, h: 28, color: '#ffd23f' },
  ],
  castle: [
    { kind: 'rectangle', x: 40, y: 70, w: 120, h: 85, color: '#cfc7e2' },
    { kind: 'rectangle', x: 20, y: 40, w: 36, h: 115, color: '#b8b2cf' },
    { kind: 'rectangle', x: 144, y: 40, w: 36, h: 115, color: '#b8b2cf' },
    { kind: 'triangle', x: 14, y: 5, w: 48, h: 38, color: '#8b6cf6' },
    { kind: 'triangle', x: 138, y: 5, w: 48, h: 38, color: '#8b6cf6' },
    { kind: 'semicircle', x: 80, y: 105, w: 40, h: 50, color: '#9b6b4a', rot: 0 },
  ],
  fish: [
    { kind: 'oval', x: 30, y: 40, w: 120, h: 80, color: '#ffb340' },
    { kind: 'triangle', x: 140, y: 45, w: 50, h: 70, color: '#ff8a4c', rot: 90 },
    { kind: 'circle', x: 55, y: 62, w: 18, h: 18, color: '#3a2f5c' },
    { kind: 'diamond', x: 80, y: 20, w: 30, h: 30, color: '#ff8a4c' },
  ],
};
const MODEL_BY_LEVEL: Record<Level, string[]> = { 1: ['house'], 2: ['car', 'rocket', 'tree'], 3: ['castle', 'fish', 'rocket'] };
const ALL_SHAPES: ShapeKind[] = ['circle', 'square', 'triangle', 'rectangle', 'oval', 'pentagon', 'hexagon', 'star', 'diamond', 'semicircle'];

export interface BuilderQ { model: string; palette: ShapeKind[] }
export function genBuilder(level: Level, rng: Rng): BuilderQ {
  const model = pick(rng, MODEL_BY_LEVEL[level]);
  const need = [...new Set(MODELS[model].map((p) => p.kind))];
  const extra = shuffle(rng, ALL_SHAPES.filter((s) => !need.includes(s))).slice(0, level === 1 ? 1 : level === 2 ? 2 : 3);
  return { model, palette: shuffle(rng, [...need, ...extra]) };
}

export const OBJECTS: Record<string, string[]> = {
  circle: ['clock', 'coin', 'plate', 'wheel'],
  triangle: ['pizzaslice', 'yield', 'tent'],
  rectangle: ['door', 'book', 'phone'],
  square: ['window', 'tile', 'napkin'],
  cube: ['dice', 'giftbox'],
  sphere: ['ball', 'globe'],
  cylinder: ['can', 'drum'],
  cone: ['icecream', 'partyhat'],
};
export interface SpotShapeQ { shape: string; items: { obj: string; shape: string }[]; correctCount: number }
export function genSpotShape(level: Level, rng: Rng): SpotShapeQ {
  const pool = level === 3 ? ['cube', 'sphere', 'cylinder', 'cone'] : level === 2 ? ['circle', 'triangle', 'rectangle', 'square'] : ['circle', 'triangle', 'square'];
  const shape = pick(rng, pool);
  const correctCount = level === 1 ? 1 : 2;
  const right = shuffle(rng, OBJECTS[shape]).slice(0, correctCount).map((obj) => ({ obj, shape }));
  const others = shuffle(rng, pool.filter((s) => s !== shape).flatMap((s) => OBJECTS[s].map((obj) => ({ obj, shape: s })))).slice(0, level === 1 ? 2 : 4);
  return { shape, correctCount, items: shuffle(rng, [...right, ...others]) };
}

export interface MirrorQ { rows: number; cols: number; left: boolean[] }
/** `left` holds rows × (cols/2) cells, row-major, for the left half. */
export function genMirror(level: Level, rng: Rng): MirrorQ {
  const [rows, cols, fill] = level === 1 ? [3, 4, 2] : level === 2 ? [4, 6, 4] : [5, 8, 7];
  const half = cols / 2;
  const left = Array(rows * half).fill(false);
  shuffle(rng, left.map((_, i) => i)).slice(0, fill).forEach((i) => (left[i] = true));
  return { rows, cols, left };
}

export interface PatternQ { shown: string[]; answer: string[]; palette: string[] }
const TOKENS = ['circle-#ff6b8b', 'square-#5bb8ff', 'triangle-#ffd23f', 'star-#8b6cf6', 'circle-#6fd06b', 'diamond-#ff8a4c'];
export function genPattern(level: Level, rng: Rng): PatternQ {
  const t = shuffle(rng, TOKENS);
  const units = level === 1 ? [[0, 1]] : level === 2 ? [[0, 0, 1], [0, 1, 1]] : [[0, 1, 2], [0, 0, 1, 1], [0, 1, 1, 2]];
  const unit = pick(rng, units);
  const total = level === 1 ? 6 : level === 2 ? 8 : 9;
  const full = Array.from({ length: total }, (_, i) => t[unit[i % unit.length]]);
  const blanks = 2;
  const used = [...new Set(unit)].map((i) => t[i]);
  return { shown: full.slice(0, total - blanks), answer: full.slice(total - blanks), palette: shuffle(rng, [...used, t[3]]).filter((v, i, a) => a.indexOf(v) === i) };
}

/* ─────────── Measurement Island ─────────── */
export type MeasureQ =
  | { mode: 'compare'; ask: 'longer' | 'shorter' | 'taller' | 'heavier' | 'lighter'; sizes: number[]; answer: number }
  | { mode: 'blocks'; length: number }
  | { mode: 'balance'; weight: number };
export function genMeasure(level: Level, rng: Rng): MeasureQ {
  if (level === 1) {
    const ask = pick(rng, ['longer', 'shorter', 'taller', 'heavier', 'lighter'] as const);
    const n = randInt(rng, 2, 3);
    const sizes = shuffle(rng, [2, 4, 6].slice(0, n).map((s) => s + randInt(rng, 0, 1)));
    const want = ask === 'shorter' || ask === 'lighter' ? Math.min(...sizes) : Math.max(...sizes);
    return { mode: 'compare', ask, sizes, answer: sizes.indexOf(want) };
  }
  if (level === 2) return { mode: 'blocks', length: randInt(rng, 3, 9) };
  return { mode: 'balance', weight: randInt(rng, 4, 15) };
}

export type FillQ =
  | { mode: 'which'; ask: 'full' | 'empty' | 'half'; levels: number[] }
  | { mode: 'pour'; cups: number; cap: number }
  | { mode: 'more'; cap: number; has: number; options: number[] };
export function genFill(level: Level, rng: Rng): FillQ {
  if (level === 1) return { mode: 'which', ask: pick(rng, ['full', 'empty', 'half'] as const), levels: shuffle(rng, [0, 0.5, 1]) };
  if (level === 2) return { mode: 'pour', cups: randInt(rng, 2, 8), cap: 10 };
  const cap = randInt(rng, 6, 12);
  const has = randInt(rng, 1, cap - 2);
  return { mode: 'more', cap, has, options: choicesAround(rng, cap - has, 4, 1, 12) };
}

/* ─────────── Time Town ─────────── */
export interface ClockQ { h: number; m: number; snap: number }
export function genClock(level: Level, rng: Rng): ClockQ {
  const h = randInt(rng, 1, 12);
  if (level === 1) return { h, m: 0, snap: 60 };
  if (level === 2) return { h, m: pick(rng, [0, 30]), snap: 30 };
  return { h, m: pick(rng, [0, 15, 30, 45]), snap: 15 };
}

export const ROUTINE = ['wake', 'brush', 'breakfast', 'school', 'play', 'dinner', 'sleep'];
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export type PlannerQ =
  | { mode: 'routine'; order: string[]; shuffled: string[] }
  | { mode: 'days' | 'months'; dir: 'after' | 'before'; ref: string; answer: string; options: string[] };
export function genPlanner(level: Level, rng: Rng): PlannerQ {
  if (level === 1) {
    const s = randInt(rng, 0, ROUTINE.length - 4);
    const order = ROUTINE.slice(s, s + 4);
    let shuffled = shuffle(rng, order);
    if (shuffled.join() === order.join()) shuffled = [...order].reverse();
    return { mode: 'routine', order, shuffled };
  }
  const list = level === 2 ? DAYS : MONTHS;
  const dir = pick(rng, ['after', 'before'] as const);
  const i = randInt(rng, 0, list.length - 1);
  const ref = list[i];
  const answer = list[(i + (dir === 'after' ? 1 : -1) + list.length) % list.length];
  const options = shuffle(rng, [answer, ...shuffle(rng, list.filter((d) => d !== answer && d !== ref)).slice(0, 2)]);
  return { mode: level === 2 ? 'days' : 'months', dir, ref, answer, options };
}

/* ─────────── Money Market (play rupees) ─────────── */
export const ITEMS = ['apple', 'orange', 'strawberry', 'pear', 'cupcake', 'cookie', 'ball', 'book'];
export interface ShopQ { items: { name: string; price: number }[]; wallet: number[] }
export function genShop(level: Level, rng: Rng): ShopQ {
  if (level === 1) return { items: [{ name: pick(rng, ITEMS), price: randInt(rng, 2, 5) }], wallet: [1, 2] };
  if (level === 2) return { items: [{ name: pick(rng, ITEMS), price: randInt(rng, 6, 20) }], wallet: [1, 2, 5, 10] };
  const [a, b] = shuffle(rng, ITEMS);
  return { items: [{ name: a, price: randInt(rng, 8, 45) }, { name: b, price: randInt(rng, 8, 45) }], wallet: [1, 2, 5, 10, 20, 50] };
}

export type ChangeQ =
  | { mode: 'find'; value: number; coins: number[] }
  | { mode: 'change'; price: number; paid: number; wallet: number[] };
export function genChange(level: Level, rng: Rng): ChangeQ {
  if (level === 1) {
    const coins = [1, 2, 5, 10];
    return { mode: 'find', value: pick(rng, coins), coins: shuffle(rng, coins) };
  }
  if (level === 2) return { mode: 'change', price: randInt(rng, 1, 9), paid: 10, wallet: [1, 2, 5] };
  const paid = pick(rng, [50, 100]);
  return { mode: 'change', price: randInt(rng, 5, paid - 3), paid, wallet: [1, 2, 5, 10, 20, 50] };
}

/** Fewest coins/notes that make `amount` (used for hints). */
export function makeAmount(amount: number, wallet: number[]): number[] {
  const out: number[] = [];
  let left = amount;
  for (const d of [...wallet].sort((a, b) => b - a)) while (left >= d) { out.push(d); left -= d; }
  return out;
}

/* ─────────── Brain Puzzle Kingdom ─────────── */
export interface MazeQ { size: number; cells: number[]; path: number[]; start: number; step: number }
export function genMaze(level: Level, rng: Rng): MazeQ {
  const size = level === 1 ? 4 : 5;
  const step = level === 1 ? 1 : level === 2 ? 2 : pick(rng, [3, 5]);
  const start = level === 1 ? 1 : step;
  const len = level === 1 ? 6 : level === 2 ? 8 : 9;
  let path: number[] = [];
  for (let attempt = 0; attempt < 200 && path.length < len; attempt++) {
    path = [0];
    while (path.length < len) {
      const cur = path[path.length - 1];
      const r = Math.floor(cur / size), c = cur % size;
      const nbrs = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]
        .filter(([y, x]) => y >= 0 && x >= 0 && y < size && x < size)
        .map(([y, x]) => y * size + x)
        .filter((i) => !path.includes(i));
      if (!nbrs.length) break;
      path.push(pick(rng, nbrs));
    }
  }
  const seq = path.map((_, i) => start + i * step);
  const inSeq = new Set(seq);
  const hi = seq[seq.length - 1] + step * 3;
  const cells = Array.from({ length: size * size }, () => {
    let v = randInt(rng, 1, hi);
    for (let g = 0; inSeq.has(v) && g < 50; g++) v = randInt(rng, 1, hi);
    if (inSeq.has(v)) v = hi + 1;
    return v;
  });
  path.forEach((cell, i) => (cells[cell] = seq[i]));
  return { size, cells, path, start, step };
}

export interface SudokuQ { n: number; solution: number[]; given: boolean[] }
export function genSudoku(level: Level, rng: Rng): SudokuQ {
  const n = level === 1 ? 3 : 4;
  const perm = shuffle(rng, Array.from({ length: n }, (_, i) => i + 1));
  const shifts = n === 4 ? shuffle(rng, [0, 1, 2, 3]).map((s) => [0, 2, 1, 3][s]) : shuffle(rng, [0, 1, 2]);
  const solution: number[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) solution.push(perm[(c + shifts[r]) % n]);
  const remove = level === 1 ? 3 : level === 2 ? 5 : 8;
  const given = Array(n * n).fill(true);
  shuffle(rng, given.map((_, i) => i)).slice(0, remove).forEach((i) => (given[i] = false));
  return { n, solution, given };
}

/** A grid is solved when every row and column holds each of 1..n once (any valid answer counts). */
export function sudokuSolved(n: number, grid: number[]): boolean {
  const full = Array.from({ length: n }, (_, i) => i + 1).join();
  for (let i = 0; i < n; i++) {
    const row = grid.slice(i * n, i * n + n);
    const col = Array.from({ length: n }, (_, r) => grid[r * n + i]);
    if ([...row].sort().join() !== full || [...col].sort().join() !== full) return false;
  }
  return true;
}

export type LogicQ =
  | { mode: 'odd'; items: string[]; answer: number }
  | { mode: 'rule'; items: number[]; answer: number; rule: 'even' | 'odd' | 'five' }
  | { mode: 'riddle'; min: number; max: number; parity: 'even' | 'odd'; options: number[]; answer: number };
export function genLogic(level: Level, rng: Rng): LogicQ {
  if (level === 1) {
    const [a, b] = shuffle(rng, ['apple', 'star', 'bunny', 'balloon', 'candy', 'chick', 'frog']);
    const answer = randInt(rng, 0, 3);
    return { mode: 'odd', items: [0, 1, 2, 3].map((i) => (i === answer ? b : a)), answer };
  }
  if (level === 2) {
    const rule = pick(rng, ['even', 'odd', 'five'] as const);
    const fits = (v: number) => (rule === 'even' ? v % 2 === 0 : rule === 'odd' ? v % 2 === 1 : v % 5 === 0);
    const pickFit = (want: boolean) => { let v = randInt(rng, 1, 30); while (fits(v) !== want || v === 0) v = randInt(rng, 1, 30); return v; };
    const answer = randInt(rng, 0, 3);
    const items: number[] = [];
    while (items.length < 4) {
      const v = items.length === answer ? pickFit(false) : pickFit(true);
      if (!items.includes(v)) items.push(v);
    }
    return { mode: 'rule', rule, items, answer };
  }
  const parity = pick(rng, ['even', 'odd'] as const);
  const min = randInt(rng, 2, 12);
  const max = min + 3;
  const ok = [min + 1, min + 2].filter((v) => (v % 2 === 0) === (parity === 'even'));
  const answer = ok[0];
  const wrong = [min, max, min + 1, min + 2, max + 1, min - 1].filter((v) => v !== answer && v > 0);
  return { mode: 'riddle', min, max, parity, answer, options: shuffle(rng, [answer, ...shuffle(rng, [...new Set(wrong)]).slice(0, 3)]) };
}
