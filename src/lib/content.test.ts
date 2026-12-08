import { describe, expect, it } from 'vitest';
import { blankQuestion, hashSecret, parsePack, sniff, validateQuestion, answerText, type Question } from './content';
import { pickQuestion } from '../games/bonus';
import { createsCycle, gameStats } from '../screens/Admin';
import { purgeOld, type DB } from './store';
import { mulberry32 } from './rng';

const q = (p: Partial<Question>): Question => ({ ...blankQuestion('forest'), objective: 'Count to 5', instructions: 'How many?', ...p });

describe('question engine validation', () => {
  it('accepts a complete question of each type', () => {
    const ok: Partial<Question>[] = [
      { type: 'choice', config: { options: ['3', '4'], answer: 1 } },
      { type: 'fill', config: { template: '3 + _ = 7', answer: 4 } },
      { type: 'count', config: { sprite: 'apple', count: 4, options: ['3', '4', '5'] } },
      { type: 'order', config: { numbers: [3, 1, 2] } },
      { type: 'compare', config: { left: 2, right: 5, ask: 'more' } },
      { type: 'match', config: { pairs: [1, 2, 3] } },
      { type: 'numberline', config: { min: 0, max: 10, answer: 7 } },
    ];
    for (const p of ok) expect(validateQuestion(q(p))).toEqual([]);
  });
  it('rejects broken questions with readable reasons', () => {
    expect(validateQuestion(q({ instructions: '' }))).toContain('Instructions are required.');
    expect(validateQuestion(q({ type: 'choice', config: { options: ['a', 'a'], answer: 0 } }))).toContain('Options must be different.');
    expect(validateQuestion(q({ type: 'fill', config: { template: '3 + 4', answer: 7 } })).length).toBeGreaterThan(0);
    expect(validateQuestion(q({ type: 'count', config: { count: 4, options: ['1', '2'] } }))).toContain('Choices must include the correct count.');
    expect(validateQuestion(q({ type: 'compare', config: { left: 3, right: 3 } }))).toContain('The two amounts must differ.');
    expect(validateQuestion(q({ type: 'numberline', config: { min: 0, max: 10, answer: 12 } }))).toContain('Answer must be on the line.');
    expect(validateQuestion(q({ ageGroups: [] }))).toContain('Choose at least one age group.');
  });
  it('describes answers for the reveal step', () => {
    expect(answerText(q({ type: 'order', config: { numbers: [3, 1, 2], descending: true } }))).toBe('3, 2, 1');
    expect(answerText(q({ type: 'compare', config: { left: 2, right: 5, ask: 'fewer' } }))).toBe('2');
  });
});

describe('bonus question picking', () => {
  const pool = [1, 2, 3, 3].map((d, i) => q({ id: `q_${i}`, difficulty: d as 1 | 2 | 3, type: 'choice', config: { options: ['a', 'b'], answer: 0 }, published: true }));
  it('prefers the child’s level and avoids immediate repeats', () => {
    const rng = mulberry32(7);
    const a = pickQuestion('test', 3, rng, pool)!;
    const b = pickQuestion('test', 3, rng, pool)!;
    expect(a.difficulty).toBe(3);
    expect(b.difficulty).toBe(3);
    expect(a.id).not.toBe(b.id);
    expect(pickQuestion('test2', 1, rng, pool)!.difficulty).toBe(1);
    expect(pickQuestion('none', 1, rng, [])).toBeNull();
  });
});

describe('safe uploads', () => {
  const bytes = (...v: (number | string)[]) => new Uint8Array(v.flatMap((x) => (typeof x === 'string' ? [...x].map((c) => c.charCodeAt(0)) : [x])));
  it('recognises real image and audio files by signature', () => {
    expect(sniff(bytes(0x89, 'PNG', 0, 0, 0, 0))).toBe('image/png');
    expect(sniff(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg');
    expect(sniff(bytes('RIFF', 0, 0, 0, 0, 'WEBP'))).toBe('image/webp');
    expect(sniff(bytes('OggS', 0))).toBe('audio/ogg');
    expect(sniff(bytes('ID3', 3, 0))).toBe('audio/mpeg');
  });
  it('refuses SVG, HTML and unknown files even if renamed', () => {
    expect(sniff(bytes('<svg xmlns="'))).toBeNull();
    expect(sniff(bytes('<!doctype html>'))).toBeNull();
    expect(sniff(bytes('<script>'))).toBeNull();
  });
});

describe('content packs', () => {
  it('drops unknown ids and unpublishes invalid questions', () => {
    const good = q({ id: 'q_good', type: 'fill', config: { template: '_ + 1 = 3', answer: 2 }, published: true });
    const bad = q({ id: 'q_bad', type: 'fill', config: { template: 'no blank', answer: 2 }, published: true, imageAsset: 'asset_x' });
    const { pack, notes } = parsePack(JSON.stringify({ format: 'mathverse-content', version: 1, worlds: { forest: { title: 'Woods' }, atlantis: {} }, games: {}, skills: {}, questions: [good, bad] }));
    expect(pack.worlds).toEqual({ forest: { title: 'Woods' } });
    expect(pack.questions.find((x) => x.id === 'q_good')!.published).toBe(true);
    expect(pack.questions.find((x) => x.id === 'q_bad')!.published).toBe(false);
    expect(pack.questions.every((x) => !x.imageAsset)).toBe(true);
    expect(notes.join(' ')).toMatch(/atlantis/);
  });
  it('rejects files that are not content packs', () => {
    expect(() => parsePack('{"hello":1}')).toThrow();
  });
});

describe('admin logic', () => {
  it('detects prerequisite loops', () => {
    const graph: Record<string, string[]> = { a: [], b: ['a'], c: ['b'] };
    expect(createsCycle('a', 'c', (id) => graph[id] ?? [])).toBe(true);
    expect(createsCycle('c', 'a', (id) => graph[id] ?? [])).toBe(false);
  });
  it('flags games that look too hard only with enough evidence', () => {
    const s = (firstTry: number) => ({ gameId: 'g', completed: true, questions: 5, firstTry, hints: 1, start: 0, end: 60000 });
    expect(gameStats([s(1), s(1), s(1)])[0].flag).toBe('');
    expect(gameStats([s(1), s(1), s(1), s(0), s(1)])[0].flag).toBe('hard');
    expect(gameStats(Array(5).fill(s(5)))[0].flag).toBe('easy');
  });
});

describe('privacy', () => {
  it('purges sessions outside the retention window and keeps the rest', () => {
    const now = 1_000 * 86_400_000;
    const d = { sessions: [{ start: now - 10 * 86_400_000 }, { start: now - 100 * 86_400_000 }], privacy: { retentionDays: 30 } } as unknown as DB;
    expect(purgeOld(d, now).sessions).toHaveLength(1);
    expect(purgeOld({ ...d, privacy: { retentionDays: 0 } }, now).sessions).toHaveLength(2);
  });
  it('hashes secrets with a salt', async () => {
    expect(await hashSecret('1234', 'a')).toBe(await hashSecret('1234', 'a'));
    expect(await hashSecret('1234', 'a')).not.toBe(await hashSecret('1234', 'b'));
  });
});
