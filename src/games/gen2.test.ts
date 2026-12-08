import { describe, expect, it } from 'vitest';
import type { Level } from '../lib/learning';
import { mulberry32 } from '../lib/rng';
import { GAMES, SKILLS, WORLDS, gamesInWorld } from '../data/curriculum';
import { STONES } from './generators';
import * as G from './gen2';

const LEVELS: Level[] = [1, 2, 3];
const each = (fn: (level: Level, seed: number) => void, n = 300) => {
  for (const level of LEVELS) for (let s = 1; s <= n; s++) fn(level, s * 104729 + level);
};

describe('curriculum', () => {
  it('has 33 games across 10 open worlds, each world with at least two games', () => {
    expect(GAMES.filter((g) => !g.bonus)).toHaveLength(33);
    expect(GAMES.filter((g) => g.bonus)).toHaveLength(10);
    for (const w of WORLDS) {
      expect(w.open).toBe(true);
      expect(gamesInWorld(w.id).filter((g) => !g.bonus).length).toBeGreaterThanOrEqual(2);
    }
  });
  it('maps every game to known skills whose prerequisites exist', () => {
    const ids = new Set(SKILLS.map((s) => s.id));
    for (const g of GAMES) for (const s of [...g.skills, ...Object.values(g.levelSkills ?? {}).flat()]) expect(ids.has(s)).toBe(true);
    for (const s of SKILLS) for (const p of s.prerequisites) expect(ids.has(p)).toBe(true);
  });
});

describe('phase 3 generators', () => {
  it('Missing Number: blanks are inside the sequence and answers are offered', () => each((l, s) => {
    const q = G.genMissing(l, mulberry32(s));
    for (const i of q.blanks) { expect(i).toBeGreaterThan(0); expect(q.options).toContain(q.seq[i]); }
    expect(new Set(q.options).size).toBe(q.options.length);
  }));
  it('Number Detective: target appears exactly once', () => each((l, s) => {
    const q = G.genDetective(l, mulberry32(s));
    expect(q.signs.filter((v) => v === q.target)).toHaveLength(1);
  }));
  it('Rocket: at least one pair of cans makes the target', () => each((l, s) => {
    const q = G.genRocket(l, mulberry32(s));
    const ok = q.cans.some((a, i) => q.cans.some((b, j) => i !== j && a + b === q.target));
    expect(ok).toBe(true);
  }));
  it('Rabbit Run: start and landing fit on the visible line', () => each((l, s) => {
    const q = G.genBack(l, mulberry32(s));
    expect(q.start - q.add).toBeGreaterThanOrEqual(q.min);
    expect(q.start).toBeLessThanOrEqual(q.min + STONES - 1);
  }));
  it('Rescue: equation holds and the blank answer is offered', () => each((l, s) => {
    const q = G.genRescue(l, mulberry32(s));
    expect(q.a - q.b).toBe(q.c);
    expect(q.options).toContain(q[q.blank]);
  }));
  it('Alien, Groups, Share: totals are offered and sharing leaves less than one each', () => each((l, s) => {
    const a = G.genAlien(l, mulberry32(s));
    expect(a.options).toContain(a.aliens * a.each);
    const g = G.genGroups(l, mulberry32(s));
    expect(g.options).toContain(g.groups * g.each);
    const sh = G.genShare(l, mulberry32(s));
    expect(sh.extra).toBeLessThan(sh.friends);
    expect(sh.options).toContain(sh.each);
  }));
  it('Space Tables: the chart holds every multiple to tap', () => each((l, s) => {
    const q = G.genTables(l, mulberry32(s));
    expect(q.step * q.count).toBeLessThanOrEqual(q.size);
  }));
  it('Robot Factory: target totals can be built with 2+ rows and columns up to 6', () => each((l, s) => {
    const q = G.genArray(l, mulberry32(s));
    const ok = [2, 3, 4, 5, 6].some((r) => q.total % r === 0 && q.total / r >= 2 && q.total / r <= 6);
    expect(ok).toBe(true);
  }));
  it('Pizza: shade is a proper fraction', () => each((l, s) => {
    const q = G.genPizza(l, mulberry32(s));
    expect(q.shade).toBeGreaterThan(0);
    expect(q.shade).toBeLessThan(q.slices);
    expect(Number.isInteger(q.shade)).toBe(true);
  }));
  it('Shape Builder: palette contains every needed shape', () => each((l, s) => {
    const q = G.genBuilder(l, mulberry32(s));
    for (const p of G.MODELS[q.model]) expect(q.palette).toContain(p.kind);
  }));
  it('Shape Detective: exactly the right number of matches', () => each((l, s) => {
    const q = G.genSpotShape(l, mulberry32(s));
    expect(q.items.filter((i) => i.shape === q.shape)).toHaveLength(q.correctCount);
  }));
  it('Pattern: answers are in the palette', () => each((l, s) => {
    const q = G.genPattern(l, mulberry32(s));
    for (const a of q.answer) expect(q.palette).toContain(a);
  }));
  it('Measure: compare answer is the extreme item', () => each((l, s) => {
    const q = G.genMeasure(l, mulberry32(s));
    if (q.mode === 'compare') {
      const want = q.ask === 'shorter' || q.ask === 'lighter' ? Math.min(...q.sizes) : Math.max(...q.sizes);
      expect(q.sizes[q.answer]).toBe(want);
      expect(q.sizes.filter((v) => v === want)).toHaveLength(1);
    }
  }));
  it('Planner: answers are offered once and routines are shuffled', () => each((l, s) => {
    const q = G.genPlanner(l, mulberry32(s));
    if (q.mode === 'routine') expect(q.shuffled.join()).not.toBe(q.order.join());
    else expect(q.options.filter((o) => o === q.answer)).toHaveLength(1);
  }));
  it('Money: every amount can be made from the wallet', () => each((l, s) => {
    const q = G.genShop(l, mulberry32(s));
    const total = q.items.reduce((a, b) => a + b.price, 0);
    expect(G.makeAmount(total, q.wallet).reduce((a, b) => a + b, 0)).toBe(total);
    const c = G.genChange(l, mulberry32(s));
    if (c.mode === 'change') expect(G.makeAmount(c.paid - c.price, c.wallet).reduce((a, b) => a + b, 0)).toBe(c.paid - c.price);
  }));
  it('Maze: the path is connected and only it carries the sequence', () => each((l, s) => {
    const q = G.genMaze(l, mulberry32(s));
    const seq = new Set(q.path.map((_, i) => q.start + i * q.step));
    q.cells.forEach((v, i) => { if (!q.path.includes(i)) expect(seq.has(v)).toBe(false); });
    for (let i = 1; i < q.path.length; i++) {
      const a = q.path[i - 1], b = q.path[i];
      expect(Math.abs(Math.floor(a / q.size) - Math.floor(b / q.size)) + Math.abs((a % q.size) - (b % q.size))).toBe(1);
    }
  }));
  it('Sudoku: the stored solution is valid', () => each((l, s) => {
    const q = G.genSudoku(l, mulberry32(s));
    expect(G.sudokuSolved(q.n, q.solution)).toBe(true);
    expect(q.given.filter((g) => !g).length).toBeGreaterThan(0);
  }));
  it('Logic: exactly one option fits the riddle or rule', () => each((l, s) => {
    const q = G.genLogic(l, mulberry32(s));
    if (q.mode === 'riddle') {
      const fit = q.options.filter((v) => v > q.min && v < q.max && (v % 2 === 0) === (q.parity === 'even'));
      expect(fit).toEqual([q.answer]);
    }
    if (q.mode === 'rule') {
      const fits = (v: number) => (q.rule === 'even' ? v % 2 === 0 : q.rule === 'odd' ? v % 2 === 1 : v % 5 === 0);
      expect(q.items.filter((v) => !fits(v))).toEqual([q.items[q.answer]]);
    }
  }));
});
