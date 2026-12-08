export type Rng = () => number;

/** Small seeded PRNG so question generation is reproducible in tests. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randInt = (rng: Rng, min: number, max: number) =>
  min + Math.floor(rng() * (max - min + 1));

export function shuffle<T>(rng: Rng, arr: readonly T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const pick = <T,>(rng: Rng, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];

/** `count` distinct numbers in [min,max] that include `answer`, clustered near it, sorted ascending. */
export function choicesAround(rng: Rng, answer: number, count: number, min: number, max: number): number[] {
  const set = new Set<number>([answer]);
  let spread = 2;
  let guard = 0;
  while (set.size < count && guard++ < 500) {
    const v = answer + randInt(rng, -spread, spread);
    if (v >= min && v <= max) set.add(v);
    if (guard % 20 === 0) spread++;
  }
  for (let v = min; set.size < count && v <= max; v++) set.add(v);
  return [...set].sort((x, y) => x - y);
}

export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
