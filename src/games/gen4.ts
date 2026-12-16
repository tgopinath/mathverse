import type { Level } from '../lib/learning';
import { pick, randInt, shuffle, type Rng } from '../lib/rng';

/**
 * Question engine, Phase 5: Grade 5 fractions and decimals (Fraction Lab, Decimal Dock).
 * All arithmetic is exact: fractions are integer pairs, decimals are whole numbers of thousandths.
 */

/* ─────────── Exact fractions ─────────── */
export interface Frac { n: number; d: number }
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
export const simplify = ({ n, d }: Frac): Frac => { const g = gcd(n, d) || 1; return { n: n / g, d: d / g }; };
export const fracKey = (f: Frac) => { const s = simplify(f); return `${s.n}/${s.d}`; };
export const fracValue = (f: Frac) => f.n / f.d;
export const addF = (a: Frac, b: Frac): Frac => simplify({ n: a.n * b.d + b.n * a.d, d: a.d * b.d });
export const subF = (a: Frac, b: Frac): Frac => simplify({ n: a.n * b.d - b.n * a.d, d: a.d * b.d });
export const mulF = (a: Frac, b: Frac): Frac => simplify({ n: a.n * b.n, d: a.d * b.d });
export const divF = (a: Frac, b: Frac): Frac => simplify({ n: a.n * b.d, d: a.d * b.n });

/** "7/6" → "1 1/6"; "6/3" → "2"; "2/3" stays. */
export function mixed(key: string): string {
  const [n, d] = key.split('/').map(Number);
  if (d === 1) return String(n);
  if (n < d) return key;
  const w = Math.floor(n / d);
  const r = n % d;
  return r === 0 ? String(w) : `${w} ${r}/${d}`;
}

export type FracOp = 'add' | 'sub' | 'mul' | 'div';
export interface FracOpQ {
  op: FracOp;
  /** Operands. A whole number w is written { n: w, d: 1 }. */
  a: Frac;
  b: Frac;
  /** Canonical simplified answer, "n/d" (d may be 1). */
  answer: string;
  /** Four distinct simplified answers including the right one. */
  options: string[];
  /** Common denominator used in the hint (add and subtract only). */
  common?: number;
}

export const applyF = (op: FracOp, a: Frac, b: Frac) => (op === 'add' ? addF(a, b) : op === 'sub' ? subF(a, b) : op === 'mul' ? mulF(a, b) : divF(a, b));

/** Wrong answers children really give, then nearby fractions, all positive and distinct by value. */
function fracOptions(rng: Rng, op: FracOp, a: Frac, b: Frac, right: Frac): string[] {
  const keys = new Set<string>([fracKey(right)]);
  const add = (f: Frac) => { if (f.n > 0 && f.d > 0 && Number.isInteger(f.n) && Number.isInteger(f.d)) keys.add(fracKey(f)); };
  if (op === 'add') add({ n: a.n + b.n, d: a.d + b.d });
  if (op === 'sub') add({ n: Math.abs(a.n - b.n) || 1, d: Math.abs(a.d - b.d) || a.d });
  if (op === 'mul') { add({ n: a.n * b.n, d: a.d + b.d }); add({ n: a.n * b.d, d: a.d * b.n }); }
  if (op === 'div') { add(mulF(a, b)); add({ n: a.n * b.n, d: a.d * b.d * 2 }); }
  const r = simplify(right);
  let guard = 0;
  while (keys.size < 6 && guard++ < 200) {
    const k = randInt(rng, 1, 3);
    add(pick(rng, [{ n: r.n + k, d: r.d }, { n: Math.max(1, r.n - k), d: r.d }, { n: r.n, d: r.d + k }, { n: r.n * 2 + 1, d: r.d * 2 }]));
  }
  const rest = shuffle(rng, [...keys].slice(1)).slice(0, 3);
  return shuffle(rng, [fracKey(right), ...rest]);
}

const PROPER = (rng: Rng, d: number): Frac => ({ n: randInt(rng, 1, d - 1), d });

/**
 * Level 1: add or subtract when one denominator is a multiple of the other (1/2 + 1/4).
 * Level 2: add or subtract any unlike denominators, answers can be mixed numbers (2/3 + 3/4).
 * Level 3: multiply fractions, a fraction by a whole number, divide a unit fraction by a whole
 * number and a whole number by a unit fraction.
 */
export function genFracOp(level: Level, rng: Rng): FracOpQ {
  let op: FracOp;
  let a: Frac;
  let b: Frac;
  if (level === 1 || level === 2) {
    op = pick(rng, ['add', 'sub'] as const);
    if (level === 1) {
      const d1 = pick(rng, [2, 3, 4, 5]);
      const d2 = d1 * pick(rng, [2, 3]);
      [a, b] = shuffle(rng, [PROPER(rng, d1), PROPER(rng, d2)]);
    } else {
      let d1 = 2;
      let d2 = 2;
      while (d1 === d2 || d1 % d2 === 0 || d2 % d1 === 0) { d1 = randInt(rng, 2, 8); d2 = randInt(rng, 2, 9); }
      a = PROPER(rng, d1);
      b = PROPER(rng, d2);
      if (rng() < 0.3) a = { n: a.n + a.d, d: a.d }; // a mixed number such as 1 2/3
    }
    if (op === 'sub' && fracValue(a) <= fracValue(b)) [a, b] = [b, a];
    if (op === 'sub' && fracValue(a) === fracValue(b)) op = 'add';
  } else {
    const kind = pick(rng, ['mul', 'mulWhole', 'divUnit', 'divWhole'] as const);
    if (kind === 'mul') { op = 'mul'; a = PROPER(rng, randInt(rng, 2, 6)); b = PROPER(rng, randInt(rng, 2, 6)); }
    else if (kind === 'mulWhole') { op = 'mul'; a = PROPER(rng, randInt(rng, 2, 8)); b = { n: randInt(rng, 2, 6), d: 1 }; }
    else if (kind === 'divUnit') { op = 'div'; a = { n: 1, d: randInt(rng, 2, 6) }; b = { n: randInt(rng, 2, 5), d: 1 }; }
    else { op = 'div'; a = { n: randInt(rng, 2, 6), d: 1 }; b = { n: 1, d: randInt(rng, 2, 5) }; }
  }
  const right = applyF(op, a, b);
  return { op, a, b, answer: fracKey(right), options: fracOptions(rng, op, a, b, right), common: op === 'add' || op === 'sub' ? lcm(a.d, b.d) : undefined };
}

/* ─────────── Exact decimals (whole numbers of thousandths) ─────────── */

/** 1250 → "1.25", 5 → "0.005", 3000 → "3". */
export function fmtMilli(m: number): string {
  const neg = m < 0;
  const v = Math.abs(Math.round(m));
  const whole = Math.floor(v / 1000);
  const frac = String(v % 1000).padStart(3, '0').replace(/0+$/, '');
  return `${neg ? '-' : ''}${whole}${frac ? `.${frac}` : ''}`;
}
/** "1.25" → 1250. */
export const parseMilli = (s: string) => {
  const [w, f = ''] = s.split('.');
  return Number(w) * 1000 + Number((f + '000').slice(0, 3));
};
/** Number of decimal places a milli value needs (0–3). */
export const places = (m: number) => (m % 1000 === 0 ? 0 : m % 100 === 0 ? 1 : m % 10 === 0 ? 2 : 3);

export type DecQ =
  /** Which is bigger? `answer` is the index of the bigger value. */
  | { mode: 'compare'; vals: [number, number]; answer: 0 | 1 }
  /** Round `val` to the nearest `to` (100 = tenth, 10 = hundredth, 1000 = whole). */
  | { mode: 'round'; val: number; to: 1000 | 100 | 10; answer: string; options: string[] }
  | { mode: 'op'; op: '+' | '-' | '×' | '÷'; a: number; b: number; /** b is a whole number (not thousandths). */ bWhole: boolean; answer: string; options: string[] };

export const roundMilli = (m: number, to: number) => Math.round(m / to) * to;

function decOptions(rng: Rng, right: number, extra: number[]): string[] {
  const set = new Set<string>([fmtMilli(right)]);
  for (const e of extra) if (e > 0 && Number.isInteger(e)) set.add(fmtMilli(e));
  const step = places(right) >= 3 ? 1 : places(right) === 2 ? 10 : 100;
  let guard = 0;
  while (set.size < 6 && guard++ < 100) {
    const v = right + pick(rng, [-1, 1]) * step * randInt(rng, 1, 3);
    if (v > 0) set.add(fmtMilli(v));
  }
  const rest = shuffle(rng, [...set].slice(1)).slice(0, 3);
  return shuffle(rng, [fmtMilli(right), ...rest]);
}

/**
 * Level 1: compare decimals to thousandths and round them.
 * Level 2: add and subtract decimals to thousandths.
 * Level 3: multiply and divide decimals (by whole numbers, by 10/100/1000, and by tenths).
 */
export function genDec(level: Level, rng: Rng): DecQ {
  if (level === 1) {
    if (rng() < 0.5) {
      // Tricky pairs such as 0.45 and 0.405: more digits does not mean bigger.
      const whole = randInt(rng, 0, 3) * 1000;
      const d1 = randInt(rng, 1, 9);
      const d2 = randInt(rng, 1, 9);
      let x = whole + d1 * 100 + d2 * 10;
      let y = rng() < 0.6 ? whole + d1 * 100 + d2 : whole + randInt(rng, 1, 999);
      if (y === x) y = x + 1;
      if (rng() < 0.5) [x, y] = [y, x];
      const vals: [number, number] = [x, y];
      return { mode: 'compare', vals, answer: x > y ? 0 : 1 };
    }
    const to = pick(rng, [1000, 100, 10] as const);
    let val = randInt(rng, 1, 9999);
    while (val % to === 0) val = randInt(rng, 1, 9999);
    const right = roundMilli(val, to);
    const down = Math.floor(val / to) * to;
    const up = down + to;
    const opts = new Set<string>([fmtMilli(right), fmtMilli(right === down ? up : down)]);
    opts.add(fmtMilli(roundMilli(val, to === 1000 ? 100 : to === 100 ? 10 : 100)));
    opts.add(fmtMilli(right + to * 10));
    let guard = 0;
    while (opts.size < 4 && guard++ < 20) opts.add(fmtMilli(right + to * randInt(rng, 2, 5)));
    return { mode: 'round', val, to, answer: fmtMilli(right), options: shuffle(rng, [...opts].slice(0, 4)) };
  }
  if (level === 2) {
    const op = pick(rng, ['+', '-'] as const);
    const mk = () => { const p = pick(rng, [1, 10, 100]); return randInt(rng, 1, 9999 / p) * p; }; // thousandths, hundredths or tenths
    let a = mk();
    let b = mk();
    if (op === '-' && a <= b) [a, b] = [b + (a === b ? 100 : 0), a];
    const right = op === '+' ? a + b : a - b;
    // Lining up digits wrongly: treat both as whole numbers of their own smallest place.
    return { op, mode: 'op', a, b, bWhole: false, answer: fmtMilli(right), options: decOptions(rng, right, [right * 10, Math.round(right / 10)]) };
  }
  const kind = pick(rng, ['mulWhole', 'mulDec', 'divWhole', 'divDec', 'pow'] as const);
  if (kind === 'mulWhole') {
    const a = randInt(rng, 1, 99) * pick(rng, [10, 100]);
    const b = randInt(rng, 2, 9);
    const right = a * b;
    return { mode: 'op', op: '×', a, b, bWhole: true, answer: fmtMilli(right), options: decOptions(rng, right, [right * 10, right / 10]) };
  }
  if (kind === 'mulDec') {
    const a = randInt(rng, 1, 99) * pick(rng, [10, 100]); // tenths or hundredths
    const b = randInt(rng, 1, 9) * 100; // tenths
    const right = (a * b) / 1000;
    return { mode: 'op', op: '×', a, b, bWhole: false, answer: fmtMilli(right), options: decOptions(rng, right, [right * 10, right * 100]) };
  }
  if (kind === 'divWhole') {
    const b = randInt(rng, 2, 9);
    const right = randInt(rng, 1, 99) * pick(rng, [10, 100]);
    const a = right * b;
    return { mode: 'op', op: '÷', a, b, bWhole: true, answer: fmtMilli(right), options: decOptions(rng, right, [right * 10, right / 10]) };
  }
  if (kind === 'divDec') {
    const b = randInt(rng, 2, 9) * 100; // tenths, e.g. 0.6
    const q = randInt(rng, 2, 12); // whole-number answer
    const a = (q * b);
    const right = q * 1000;
    return { mode: 'op', op: '÷', a, b, bWhole: false, answer: fmtMilli(right), options: decOptions(rng, right, [right / 10, right * 10]) };
  }
  const pow = pick(rng, [10, 100, 1000]);
  if (rng() < 0.5) {
    const a = randInt(rng, 1, 999);
    const right = a * pow;
    return { mode: 'op', op: '×', a, b: pow, bWhole: true, answer: fmtMilli(right), options: decOptions(rng, right, [right / 10, right * 10]) };
  }
  const right = randInt(rng, 1, 999);
  const a = right * pow;
  return { mode: 'op', op: '÷', a, b: pow, bWhole: true, answer: fmtMilli(right), options: decOptions(rng, right, [right * 10, right / 10]) };
}

export const decAnswer = (q: DecQ): string => (q.mode === 'compare' ? fmtMilli(q.vals[q.answer]) : q.answer);

/** Recomputes the right answer from the question, used by tests. */
export function decCheck(q: DecQ): string {
  if (q.mode === 'compare') return fmtMilli(Math.max(...q.vals));
  if (q.mode === 'round') return fmtMilli(roundMilli(q.val, q.to));
  const b = q.bWhole ? q.b * 1000 : q.b;
  if (q.op === '+') return fmtMilli(q.a + b);
  if (q.op === '-') return fmtMilli(q.a - b);
  if (q.op === '×') return fmtMilli((q.a * b) / 1000);
  return fmtMilli((q.a * 1000) / b);
}

export const decOperand = (q: Extract<DecQ, { mode: 'op' }>) => (q.bWhole ? String(q.b) : fmtMilli(q.b));
