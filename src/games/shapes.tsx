import { useState } from 'react';
import { Sprite } from '../art/Sprites';
import { ShapeSvg, shapePath } from '../art/Extra';
import { sfx } from '../lib/audio';
import { Btn, Icon } from '../components/ui';
import { MODELS, genBuilder, genMirror, genPattern, genSpotShape, type BuilderQ, type MirrorQ, type PatternQ, type SpotShapeQ } from './gen2';
import { defineGame, type GameProps } from './kit';

/* ───────────── 20 · Shape Builder ───────────── */
function ShapeBuilder({ q, showHint, locked, t, say, onAnswer }: GameProps<BuilderQ>) {
  const parts = MODELS[q.model];
  const [placed, setPlaced] = useState(0);
  const [shake, setShake] = useState<string | null>(null);
  const cur = parts[placed];
  return (
    <div className="scene scene-city">
      <svg viewBox="-10 -10 220 180" className="build-canvas" aria-label={`Building a ${q.model}: ${placed} of ${parts.length} parts`}>
        {parts.map((p, i) => {
          const d = shapePath(p.kind, p.w, p.h);
          const tf = `translate(${p.x} ${p.y})${p.rot ? ` rotate(${p.rot} ${p.w / 2} ${p.h / 2})` : ''}`;
          return i < placed ? (
            <path key={i} d={d} transform={tf} fill={p.color} stroke="#00000022" strokeWidth={2} className="snap-in" />
          ) : (
            <path key={i} d={d} transform={tf} fill={i === placed ? '#ffffff' : 'none'} stroke={i === placed ? '#8b6cf6' : '#c9c2e0'} strokeWidth={i === placed ? 4 : 2} strokeDasharray="7 5" className={i === placed ? 'pulse-stroke' : ''} />
          );
        })}
      </svg>
      <div className="dock">
        <p className="dock-q">{cur ? t('which_shape_fits') : ''}</p>
        <div className="palette">
          {q.palette.map((k) => (
            <button type="button" key={k} className={`shape-btn ${shake === k ? 'wiggle' : ''} ${showHint && cur?.kind === k ? 'glow' : ''}`} disabled={locked || !cur} aria-label={k} onClick={() => {
              say(t(`shape_${k}`));
              if (k === cur.kind) {
                sfx('snap');
                const n = placed + 1;
                setPlaced(n);
                if (n === parts.length) onAnswer(true);
              } else {
                setShake(k);
                window.setTimeout(() => setShake(null), 500);
                onAnswer(false, t('try_shape'));
              }
            }}>
              <ShapeSvg kind={k} color="#5bb8ff" size={50} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
export const shapeBuilder = defineGame<BuilderQ>({ id: 'shape-builder', generate: genBuilder, prompt: (q, t) => t('p_builder', { m: t(`model_${q.model}`) }), answer: () => 'the outlined shape', Scene: ShapeBuilder });

/* ───────────── 21 · Shape Detective ───────────── */
function ShapeDetective({ q, showHint, locked, t, say, onAnswer }: GameProps<SpotShapeQ>) {
  const [found, setFound] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number[]>([]);
  return (
    <div className="scene scene-city">
      <div className="target-sign">
        {!['cube', 'sphere', 'cylinder', 'cone'].includes(q.shape) && <ShapeSvg kind={q.shape} color="#ffd23f" size={48} />}
        <span className="target-word">{t(`shape_${q.shape}`)}</span>
        <span className="sign-sub">× {q.correctCount}</span>
      </div>
      <div className="object-grid">
        {q.items.map((it, i) => (
          <button type="button" key={i} className={`object-card ${found.includes(i) ? 'is-found' : ''} ${wrong.includes(i) ? 'is-wrong' : ''} ${showHint && it.shape === q.shape ? 'glow' : ''}`}
            disabled={locked || found.includes(i) || wrong.includes(i)} aria-label={t(`obj_${it.obj}`)}
            onClick={() => {
              say(t(`obj_${it.obj}`));
              if (it.shape === q.shape) {
                sfx('pop');
                const f = [...found, i];
                setFound(f);
                if (f.length === q.correctCount) onAnswer(true);
              } else {
                setWrong((w) => [...w, i]);
                onAnswer(false);
              }
            }}>
            <Sprite kind={it.obj} size={72} />
            <small>{t(`obj_${it.obj}`)}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
export const shapeDetective = defineGame<SpotShapeQ>({ id: 'shape-detective', generate: genSpotShape, prompt: (q, t) => t('p_find_shape', { s: t(`shape_${q.shape}`) }), answer: (q) => q.items.filter((i) => i.shape === q.shape).map((i) => i.obj).join(', '), Scene: ShapeDetective });

/* ───────────── 22 · Mirror Magic ───────────── */
function MirrorMagic({ q, showHint, locked, t, onAnswer }: GameProps<MirrorQ>) {
  const half = q.cols / 2;
  const [right, setRight] = useState<boolean[]>(Array(q.rows * half).fill(false));
  /** Right-half cell (r, c) mirrors left-half cell (r, half-1-c). */
  const want = (r: number, c: number) => q.left[r * half + (half - 1 - c)];
  return (
    <div className="scene scene-city">
      <div className="mirror" style={{ gridTemplateColumns: `repeat(${q.cols}, 1fr)` }}>
        {Array.from({ length: q.rows }, (_, r) =>
          Array.from({ length: q.cols }, (_, c) => {
            if (c < half) return <span key={`${r}-${c}`} className={`m-cell left ${q.left[r * half + c] ? 'on' : ''}`} />;
            const rc = c - half;
            const i = r * half + rc;
            return (
              <button type="button" key={`${r}-${c}`} className={`m-cell ${right[i] ? 'on' : ''} ${showHint && want(r, rc) && !right[i] ? 'hint' : ''} ${rc === 0 ? 'axis' : ''}`} disabled={locked} aria-label={`Row ${r + 1}, column ${c + 1}`}
                onClick={() => { sfx('tap'); setRight(right.map((v, j) => (j === i ? !v : v))); }} />
            );
          }),
        )}
      </div>
      <div className="dock">
        <Btn variant="sun" size="lg" disabled={locked} onClick={() => {
          const ok = right.every((v, i) => v === want(Math.floor(i / half), i % half));
          onAnswer(ok, ok ? undefined : t('mirror_check'));
        }}><Icon name="check" /> {t('done')}</Btn>
      </div>
    </div>
  );
}
export const mirrorMagic = defineGame<MirrorQ>({ id: 'mirror-magic', generate: genMirror, prompt: (_q, t) => t('p_mirror'), answer: () => 'the mirror picture', Scene: MirrorMagic });

/* ───────────── 23 · Pattern Painter ───────────── */
const Token = ({ id, size = 46 }: { id: string; size?: number }) => {
  const [kind, color] = id.split('-');
  return <ShapeSvg kind={kind} color={color} size={size} />;
};
function PatternPainter({ q, showHint, locked, t, onAnswer }: GameProps<PatternQ>) {
  const [filled, setFilled] = useState<string[]>([]);
  const [shake, setShake] = useState<string | null>(null);
  const next = q.answer[filled.length];
  return (
    <div className="scene scene-city">
      <div className="pattern-row" aria-label="Pattern">
        {q.shown.map((id, i) => <span key={i} className="pat-cell"><Token id={id} /></span>)}
        {q.answer.map((_, i) => (
          <span key={'b' + i} className={`pat-cell blank ${i === filled.length ? 'is-next' : ''}`}>
            {filled[i] ? <span className="pop-in"><Token id={filled[i]} /></span> : showHint && i === filled.length ? <span className="ghost"><Token id={next} /></span> : '?'}
          </span>
        ))}
      </div>
      <div className="dock">
        <p className="dock-q">{t('what_next')}</p>
        <div className="palette">
          {q.palette.map((id) => (
            <button type="button" key={id} className={`shape-btn ${shake === id ? 'wiggle' : ''}`} disabled={locked || !next} onClick={() => {
              if (id === next) {
                sfx('snap');
                const f = [...filled, id];
                setFilled(f);
                if (f.length === q.answer.length) onAnswer(true);
              } else {
                setShake(id);
                window.setTimeout(() => setShake(null), 500);
                onAnswer(false, t('look_pattern'));
              }
            }}><Token id={id} size={50} /></button>
          ))}
        </div>
      </div>
    </div>
  );
}
export const patternPainter = defineGame<PatternQ>({ id: 'pattern-painter', generate: genPattern, prompt: (_q, t) => t('p_pattern'), answer: () => 'the next shapes in the pattern', Scene: PatternPainter });
