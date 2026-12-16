import { describe, expect, it } from 'vitest';
import type { Level } from '../lib/learning';
import { mulberry32 } from '../lib/rng';
import { EN2 } from '../lib/strings2';
import { addF, applyF, decCheck, divF, fmtMilli, fracKey, genDec, genFracOp, mixed, mulF, parseMilli, places, subF } from './gen4';

const LEVELS: Level[] = [1, 2, 3];
const each = (fn: (level: Level, seed: number) => void, n = 400) => {
  for (const level of LEVELS) for (let s = 1; s <= n; s++) fn(level, s * 7919 + level);
};
const val = (k: string) => { const [n, d] = k.split('/').map(Number); return n / d; };

describe('exact fractions', () => {
  it('does the four operations and simplifies', () => {
    expect(fracKey(addF({ n: 1, d: 2 }, { n: 1, d: 3 }))).toBe('5/6');
    expect(fracKey(subF({ n: 3, d: 4 }, { n: 1, d: 6 }))).toBe('7/12');
    expect(fracKey(mulF({ n: 2, d: 3 }, { n: 3, d: 4 }))).toBe('1/2');
    expect(fracKey(divF({ n: 1, d: 3 }, { n: 4, d: 1 }))).toBe('1/12');
    expect(fracKey(divF({ n: 4, d: 1 }, { n: 1, d: 5 }))).toBe('20/1');
  });
  it('writes mixed numbers', () => {
    expect(mixed('7/6')).toBe('1 1/6');
    expect(mixed('6/3')).toBe('2');
    expect(mixed('20/1')).toBe('20');
    expect(mixed('2/3')).toBe('2/3');
  });
});

describe('Fraction Lab', () => {
  it('answers are exact, simplified, positive and offered among 4 distinct options', () => each((l, s) => {
    const q = genFracOp(l, mulberry32(s));
    expect(q.answer).toBe(fracKey(applyF(q.op, q.a, q.b)));
    expect(val(q.answer)).toBeGreaterThan(0);
    expect(q.options).toHaveLength(4);
    expect(q.options).toContain(q.answer);
    expect(new Set(q.options.map(val)).size).toBe(4);
    for (const o of q.options) expect(o).toBe(fracKey({ n: Number(o.split('/')[0]), d: Number(o.split('/')[1]) }));
  }));
  it('level 1 and 2 use unlike denominators; level 1 related, level 2 unrelated', () => each((l, s) => {
    const q = genFracOp(l, mulberry32(s));
    if (l === 3) { expect(['mul', 'div']).toContain(q.op); return; }
    expect(['add', 'sub']).toContain(q.op);
    expect(q.a.d).not.toBe(q.b.d);
    const [lo, hi] = [Math.min(q.a.d, q.b.d), Math.max(q.a.d, q.b.d)];
    if (l === 1) expect(hi % lo).toBe(0);
    else expect(hi % lo).not.toBe(0);
    expect(q.common! % q.a.d).toBe(0);
    expect(q.common! % q.b.d).toBe(0);
  }));
  it('level 3 covers multiplying and both kinds of division by unit fractions', () => {
    const seen = new Set<string>();
    for (let s = 1; s < 400; s++) {
      const q = genFracOp(3, mulberry32(s));
      if (q.op === 'div') {
        expect(q.a.n === 1 || q.b.n === 1).toBe(true);
        expect(q.a.d === 1 || q.b.d === 1).toBe(true);
        seen.add(q.a.d === 1 ? 'whole÷unit' : 'unit÷whole');
      } else seen.add(q.b.d === 1 ? 'frac×whole' : 'frac×frac');
    }
    expect(seen.size).toBe(4);
  });
  it('every prompt and hint has text', () => {
    for (const k of ['p_fl_add', 'p_fl_sub', 'p_fl_mul', 'p_fl_div', 'fl_hint_common', 'fl_hint_mul', 'fl_hint_whole', 'fl_hint_div_unit', 'fl_hint_div_whole']) expect(EN2[k]).toBeTruthy();
  });
});

describe('exact decimals', () => {
  it('formats and parses thousandths without float errors', () => {
    expect(fmtMilli(1250)).toBe('1.25');
    expect(fmtMilli(5)).toBe('0.005');
    expect(fmtMilli(3000)).toBe('3');
    expect(parseMilli('0.405')).toBe(405);
    expect(parseMilli('12.3')).toBe(12300);
    expect(places(450)).toBe(2);
  });
});

describe('Decimal Dock', () => {
  it('answers recompute exactly and are offered', () => each((l, s) => {
    const q = genDec(l, mulberry32(s));
    const right = decCheck(q);
    if (q.mode === 'compare') {
      expect(q.vals[0]).not.toBe(q.vals[1]);
      expect(fmtMilli(q.vals[q.answer])).toBe(right);
      return;
    }
    expect(q.answer).toBe(right);
    expect(q.options).toContain(q.answer);
    expect(new Set(q.options).size).toBe(q.options.length);
    expect(q.options.length).toBeGreaterThanOrEqual(3);
    for (const o of q.options) expect(parseMilli(o)).toBeGreaterThanOrEqual(q.mode === "round" ? 0 : 1);
  }));
  it('levels cover Grade 5: compare/round, add/subtract, multiply/divide, to thousandths', () => {
    const modes = new Set<string>();
    let thousandths = false;
    for (const l of LEVELS) for (let s = 1; s < 400; s++) {
      const q = genDec(l, mulberry32(s * 31 + l));
      modes.add(q.mode === 'op' ? `${l}${q.op}` : `${l}${q.mode}`);
      if (q.mode !== 'compare' && places(parseMilli(q.answer)) === 3) thousandths = true;
    }
    for (const m of ['1compare', '1round', '2+', '2-', '3×', '3÷']) expect(modes).toContain(m);
    expect(thousandths).toBe(true);
  });
  it('subtraction never goes below zero', () => each((l, s) => {
    const q = genDec(l, mulberry32(s));
    if (q.mode === 'op' && q.op === '-') expect(q.a).toBeGreaterThan(q.b);
  }));
});
