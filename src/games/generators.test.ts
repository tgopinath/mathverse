import { describe, expect, it } from 'vitest';
import type { Level } from '../lib/learning';
import { mulberry32 } from '../lib/rng';
import { STONES, genAdd, genBasket, genBubble, genCandy, genCount, genHop, genPop, genTrain, scatter } from './generators';

const LEVELS: Level[] = [1, 2, 3];
const N = 400;

const each = (fn: (level: Level, seed: number) => void) => {
  for (const level of LEVELS) for (let s = 1; s <= N; s++) fn(level, s * 7919 + level);
};
const uniq = (a: number[]) => new Set(a).size === a.length;

describe('question generators', () => {
  it('Animal Counter: answer among distinct choices, ranges grow with level', () => {
    each((level, seed) => {
      const q = genCount(level, mulberry32(seed));
      expect(q.options).toContain(q.count);
      expect(uniq(q.options)).toBe(true);
      expect(q.spots).toHaveLength(q.count);
      expect(q.count).toBeLessThanOrEqual(level === 1 ? 5 : level === 2 ? 10 : 20);
    });
  });

  it('scatter keeps items inside the scene', () => {
    for (let n = 1; n <= 20; n++) for (const p of scatter(mulberry32(n), n)) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(100);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(100);
    }
  });

  it('Fruit Basket: tree always holds more fruit than the target', () => {
    each((level, seed) => {
      const q = genBasket(level, mulberry32(seed));
      expect(q.tree).toBeGreaterThan(q.target);
      expect(q.target).toBeGreaterThanOrEqual(1);
    });
  });

  it('Number Train: shuffled is a non-trivial permutation of an ascending sequence', () => {
    each((level, seed) => {
      const q = genTrain(level, mulberry32(seed));
      expect([...q.shuffled].sort((a, b) => a - b)).toEqual(q.order);
      expect(q.shuffled.join()).not.toBe(q.order.join());
      for (let i = 1; i < q.order.length; i++) expect(q.order[i] - q.order[i - 1]).toBe(q.step);
    });
  });

  it('Bubble Numbers: exact count of correct bubbles, correct before/after/between', () => {
    each((level, seed) => {
      const q = genBubble(level, mulberry32(seed));
      expect(q.bubbles.filter((b) => b.value === q.answer)).toHaveLength(q.correctCount);
      if (q.mode === 'after') expect(q.answer).toBe(q.n + 1);
      if (q.mode === 'before') expect(q.answer).toBe(q.n - 1);
      if (q.mode === 'between') expect(q.answer).toBe((q.a + q.b) / 2);
      expect(q.bubbles.every((b) => b.value >= 0)).toBe(true);
    });
  });

  it('Fruit Addition: sums stay within the level range', () => {
    each((level, seed) => {
      const q = genAdd(level, mulberry32(seed));
      const max = level === 1 ? 5 : level === 2 ? 10 : 20;
      expect(q.a).toBeGreaterThanOrEqual(1);
      expect(q.b).toBeGreaterThanOrEqual(1);
      expect(q.a + q.b).toBeLessThanOrEqual(max);
      expect(q.options).toContain(q.a + q.b);
    });
  });

  it('Number Bridge: start and landing stone both fit on the visible number line', () => {
    each((level, seed) => {
      const q = genHop(level, mulberry32(seed));
      expect(q.start).toBeGreaterThanOrEqual(q.min);
      expect(q.start + q.add).toBeLessThanOrEqual(q.min + STONES - 1);
      expect(q.mode).toBe(level === 1 ? 'hop' : 'land');
    });
  });

  it('Balloon Pop: something is always left and the answer is offered', () => {
    each((level, seed) => {
      const q = genPop(level, mulberry32(seed));
      expect(q.start - q.pop).toBe(q.remain);
      expect(q.remain).toBeGreaterThanOrEqual(1);
      expect(q.options).toContain(q.mode === 'pop' ? q.remain : q.pop);
    });
  });

  it('Candy Takeaway: never takes away more than there is', () => {
    each((level, seed) => {
      const q = genCandy(level, mulberry32(seed));
      expect(q.b).toBeLessThan(q.a);
      expect(q.a).toBeLessThanOrEqual(20);
    });
  });
});
