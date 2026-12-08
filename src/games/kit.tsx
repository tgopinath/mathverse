import { useEffect, useMemo, useRef, useState, type FC, type PointerEvent as RPointerEvent, type RefObject } from 'react';
import type { Level } from '../lib/learning';
import type { Rng } from '../lib/rng';
import { Sprite } from '../art/Sprites';
import { mulberry32 } from '../lib/rng';
import { scatter, type Spot } from './generators';

/** Lays n items out for the current screen shape, inset so nothing touches the edges. */
export function useLayout(seed: number, n: number): Spot[] {
  const portrait = typeof window !== 'undefined' && window.innerWidth < window.innerHeight;
  return useMemo(
    () => scatter(mulberry32(seed), n, portrait ? 0.75 : 1.8).map((p) => ({ x: 9 + p.x * 0.82, y: 9 + p.y * 0.82 })),
    [seed, n, portrait],
  );
}

export type T = (key: string, vars?: Record<string, string | number>) => string;

export interface GameProps<Q> {
  q: Q;
  level: Level;
  /** Challenges already completed in this session. */
  round: number;
  total: number;
  showHint: boolean;
  locked: boolean;
  reducedMotion: boolean;
  t: T;
  say: (text: string) => void;
  /** Report an answer. `msg` replaces the generic "try again" line. */
  onAnswer: (correct: boolean, msg?: string) => void;
}

export interface GameDef<Q = unknown> {
  id: string;
  generate: (level: Level, rng: Rng) => Q;
  prompt: (q: Q, t: T) => string;
  answer: (q: Q) => string | number;
  Scene: FC<GameProps<Q>>;
  /** Skills to record for this question, when they depend on the question (question bank). */
  skillsFor?: (q: Q) => string[];
  /** Uploaded narration to play instead of text-to-speech. */
  audio?: (q: Q) => string | undefined;
  /** Custom praise line shown when the answer is right. */
  praise?: (q: Q) => string | undefined;
}

export const defineGame = <Q,>(g: GameDef<Q>) => g as unknown as GameDef;

/** Drag an item onto a target; a short press without movement counts as a tap. */
export function useDrag(target: RefObject<HTMLElement>, onDrop: (id: number, onTarget: boolean, tap: boolean) => void) {
  const [drag, setDrag] = useState<{ id: number; x: number; y: number } | null>(null);
  const dropRef = useRef(onDrop);
  dropRef.current = onDrop;
  const begin = (id: number, e: RPointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 10) moved = true;
      if (moved) setDrag({ id, x: ev.clientX, y: ev.clientY });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      setDrag(null);
      const r = target.current?.getBoundingClientRect();
      const pad = 24;
      const on = !!r && ev.clientX >= r.left - pad && ev.clientX <= r.right + pad && ev.clientY >= r.top - pad && ev.clientY <= r.bottom + pad;
      dropRef.current(id, moved && on, !moved);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  return { drag, begin };
}

export function DragGhost({ drag, kind, color, size = 64 }: { drag: { x: number; y: number } | null; kind: string; color?: string; size?: number }) {
  if (!drag) return null;
  return (
    <div className="drag-ghost" style={{ left: drag.x - size / 2, top: drag.y - size / 2 }}>
      <Sprite kind={kind} color={color} size={size} />
    </div>
  );
}

/** Counts 1..n out loud, one per beat, while a hint is showing. Returns how many are counted so far. */
export function useAutoCount(active: boolean, n: number, say: (s: string) => void, beat = 650) {
  const [k, setK] = useState(0);
  useEffect(() => {
    if (!active) {
      setK(0);
      return;
    }
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      setK(i);
      say(String(i));
      if (i >= n) window.clearInterval(id);
    }, beat);
    return () => window.clearInterval(id);
  }, [active, n]); // eslint-disable-line react-hooks/exhaustive-deps
  return k;
}

export const Badge = ({ n, className = '' }: { n: number | string; className?: string }) => <span className={`count-badge ${className}`}>{n}</span>;
