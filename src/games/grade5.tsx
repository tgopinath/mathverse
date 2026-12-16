import { useState } from 'react';
import { sfx } from '../lib/audio';
import { Bar } from './stories';
import { decAnswer, decOperand, fmtMilli, genDec, genFracOp, mixed, type DecQ, type Frac, type FracOpQ } from './gen4';
import { defineGame, type GameProps, type T } from './kit';

/** A fraction card. Whole numbers show as a single number; improper fractions as mixed numbers. */
function FracText({ f, k }: { f?: Frac; k?: string }) {
  const key = k ?? `${f!.n}/${f!.d}`;
  const [n, d] = key.split('/').map(Number);
  if (d === 1) return <span className="frac-card whole"><b>{n}</b></span>;
  if (n > d) {
    const w = Math.floor(n / d);
    return <span className="frac-mixed"><b className="frac-whole">{w}</b><span className="frac-card"><b>{n % d}</b><i /><b>{d}</b></span></span>;
  }
  return <span className="frac-card"><b>{n}</b><i /><b>{d}</b></span>;
}

const OP_SIGN = { add: '+', sub: '−', mul: '×', div: '÷' } as const;
const say = (f: Frac) => (f.d === 1 ? String(f.n) : mixed(`${f.n}/${f.d}`));

/** Hint text for each kind of fraction question. */
function fracHint(q: FracOpQ, t: T): string {
  if (q.op === 'add' || q.op === 'sub') {
    const c = q.common!;
    return t('fl_hint_common', { d: c, a: `${q.a.n * (c / q.a.d)}/${c}`, b: `${q.b.n * (c / q.b.d)}/${c}` });
  }
  if (q.op === 'mul') return q.b.d === 1 ? t('fl_hint_whole', { w: q.b.n, f: `${q.a.n}/${q.a.d}` }) : t('fl_hint_mul');
  return q.a.d === 1 ? t('fl_hint_div_whole', { w: q.a.n, d: q.b.d }) : t('fl_hint_div_unit', { d: q.a.d, w: q.b.n });
}

/* ───────────── 36 · Fraction Lab ───────────── */
function FractionLab({ q, showHint, locked, t, onAnswer }: GameProps<FracOpQ>) {
  const [wrong, setWrong] = useState<string[]>([]);
  const bars = (f: Frac) => (f.d === 1 ? null : f.n > f.d
    ? <div className="frac-bars">{Array.from({ length: Math.ceil(f.n / f.d) }, (_, i) => <Bar key={i} parts={f.d} shade={Math.min(f.d, f.n - i * f.d)} />)}</div>
    : <Bar parts={f.d} shade={f.n} />);
  return (
    <div className="scene scene-frac">
      <div className="frac-sum" aria-label={`${say(q.a)} ${OP_SIGN[q.op]} ${say(q.b)}`}>
        <FracText f={q.a} /><span className="frac-op">{OP_SIGN[q.op]}</span><FracText f={q.b} /><span className="frac-op">=</span><span className="frac-card ask"><b>?</b></span>
      </div>
      <div className="frac-stack">
        {bars(q.a)}
        {bars(q.b)}
      </div>
      {showHint && <p className="hint-line">{fracHint(q, t)}</p>}
      <div className="object-grid four">
        {q.options.map((o) => (
          <button type="button" key={o} className={`object-card num frac-option ${wrong.includes(o) ? 'is-wrong' : ''}`} disabled={locked || wrong.includes(o)}
            aria-label={mixed(o)}
            onClick={() => { const ok = o === q.answer; if (ok) sfx('snap'); else setWrong((w) => [...w, o]); onAnswer(ok, ok ? undefined : t('fl_simplest')); }}>
            <FracText k={o} />
          </button>
        ))}
      </div>
    </div>
  );
}
export const fractionLab = defineGame<FracOpQ>({
  id: 'fraction-lab',
  generate: genFracOp,
  prompt: (q, t) => t(`p_fl_${q.op}`, { a: say(q.a), b: say(q.b) }),
  answer: (q) => mixed(q.answer),
  Scene: FractionLab,
});

/* ───────────── 37 · Decimal Dock ───────────── */
function placeName(to: number, t: T) { return t(to === 1000 ? 'dd_whole' : to === 100 ? 'dd_tenth' : 'dd_hundredth'); }

function DecimalDock({ q, showHint, locked, t, onAnswer }: GameProps<DecQ>) {
  const [wrong, setWrong] = useState<string[]>([]);
  const right = decAnswer(q);
  const choose = (v: string) => {
    const ok = v === right;
    if (ok) sfx('snap'); else setWrong((w) => [...w, v]);
    onAnswer(ok, ok ? undefined : t(q.mode === 'compare' ? 'dd_line_up' : 'dd_try'));
  };
  const options = q.mode === 'compare' ? q.vals.map(fmtMilli) : q.options;
  return (
    <div className="scene scene-frac">
      {q.mode === 'compare' && <p className="equation big">{fmtMilli(q.vals[0])} <span className="frac-op">?</span> {fmtMilli(q.vals[1])}</p>}
      {q.mode === 'round' && <p className="equation big">{fmtMilli(q.val)} → <span className="blank">?</span></p>}
      {q.mode === 'op' && <p className="equation big">{fmtMilli(q.a)} {q.op === '-' ? '−' : q.op} {decOperand(q)} = <span className="blank">?</span></p>}
      {showHint && (
        <p className="hint-line">
          {q.mode === 'compare' ? t('dd_hint_compare', { a: padPlaces(q.vals[0]), b: padPlaces(q.vals[1]) })
            : q.mode === 'round' ? t('dd_hint_round', { place: placeName(q.to, t) })
            : q.op === '+' || q.op === '-' ? t('dd_hint_add', { a: padPlaces(q.a), b: padPlaces(q.b) })
            : q.bWhole && [10, 100, 1000].includes(q.b) ? t(q.op === '×' ? 'dd_hint_pow_mul' : 'dd_hint_pow_div', { n: String(q.b).length - 1 })
            : q.op === '×' ? t('dd_hint_mul') : t('dd_hint_div')}
        </p>
      )}
      <div className={`object-grid ${options.length === 2 ? 'two' : 'four'}`}>
        {options.map((v) => (
          <button type="button" key={v} className={`object-card num ${wrong.includes(v) ? 'is-wrong' : ''}`} disabled={locked || wrong.includes(v)} onClick={() => choose(v)}>{v}</button>
        ))}
      </div>
    </div>
  );
}
/** 450 → "0.450" so place values line up in hints. */
const padPlaces = (m: number) => `${Math.floor(m / 1000)}.${String(m % 1000).padStart(3, '0')}`;

export const decimalDock = defineGame<DecQ>({
  id: 'decimal-dock',
  generate: genDec,
  prompt: (q, t) => q.mode === 'compare' ? t('p_dd_compare')
    : q.mode === 'round' ? t('p_dd_round', { v: fmtMilli(q.val), place: placeName(q.to, t) })
    : t('p_dd_op', { a: fmtMilli(q.a), op: t(`dd_op_${{ '+': 'add', '-': 'sub', '×': 'mul', '÷': 'div' }[q.op]}`), b: decOperand(q) }),
  answer: decAnswer,
  Scene: DecimalDock,
});
