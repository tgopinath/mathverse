import { useState } from 'react';
import { Sprite } from '../art/Sprites';
import { sfx } from '../lib/audio';
import { Btn, Icon, NumberChoices } from '../components/ui';
import { STONES, genAdd, genHop, type AddQ, type HopQ } from './generators';
import { Badge, defineGame, useAutoCount, type GameProps } from './kit';

/* ───────────── 5 · Fruit Addition ───────────── */
function FruitAddition({ q, level, showHint, locked, t, say, onAnswer }: GameProps<AddQ>) {
  const [poured, setPoured] = useState({ a: false, b: false });
  const sum = q.a + q.b;
  const both = poured.a && poured.b;
  const auto = useAutoCount(showHint && both, sum, say, 550);
  const bowl = [...(poured.a ? Array(q.a).fill('a') : []), ...(poured.b ? Array(q.b).fill('b') : [])];
  const pour = (k: 'a' | 'b') => {
    if (poured[k] || locked) return;
    sfx('whoosh');
    say(String(q[k]));
    setPoured((p) => ({ ...p, [k]: true }));
  };
  return (
    <div className="scene scene-village">
      <div className="add-row">
        {(['a', 'b'] as const).map((k, i) => (
          <div key={k} className="add-col">
            {i === 1 && <span className="op">+</span>}
            <button type="button" className={`mini-basket ${poured[k] ? 'is-empty' : 'pulse'}`} disabled={poured[k] || locked} onClick={() => pour(k)} aria-label={`Basket with ${q[k]} fruit. Tap to pour.`}>
              <span className="mini-fruits">
                {!poured[k] && Array.from({ length: q[k] }, (_, j) => <Sprite key={j} kind={q.fruit} size={q[k] > 6 ? 24 : 32} />)}
              </span>
            </button>
            <span className="add-num">{q[k]}</span>
          </div>
        ))}
      </div>
      <div className={`bowl ${both ? 'is-full' : ''}`} aria-label={`Bowl with ${bowl.length} fruit`}>
        <div className="ten-frame">
          {bowl.map((k, i) => (
            <span key={i} className={`bowl-fruit drop-in ${k === 'b' ? 'tint' : ''}`} style={{ animationDelay: `${(k === 'b' ? i - q.a : i) * 0.06}s` }}>
              <Sprite kind={q.fruit} size={30} />
              {showHint && i < auto && <Badge n={i + 1} />}
            </span>
          ))}
        </div>
      </div>
      {(level > 1 || both) && <p className="equation">{q.a} + {q.b} = ?</p>}
      <div className="dock">
        <p className="dock-q">{both ? t('how_many_all') : ''}</p>
        <NumberChoices options={q.options} disabled={locked || !both} onPick={(n) => { const ok = n === sum; onAnswer(ok); return ok; }} />
      </div>
    </div>
  );
}

export const fruitAddition = defineGame<AddQ>({
  id: 'fruit-addition',
  generate: genAdd,
  prompt: (q, t) => t('p_add', { a: q.a, b: q.b }),
  answer: (q) => q.a + q.b,
  Scene: FruitAddition,
});

/* ───────────── 6 · Number Bridge ───────────── */
export function NumberBridge({ q, round, total, showHint, locked, t, say, onAnswer }: GameProps<HopQ & { dir?: 1 | -1 }>) {
  const dir = q.dir ?? 1;
  const [pos, setPos] = useState(q.start);
  const [hops, setHops] = useState(0);
  const [shake, setShake] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const target = q.start + dir * q.add;
  const stones = Array.from({ length: STONES }, (_, i) => q.min + i);
  const idx = (v: number) => v - q.min;
  const planks = round + (solved ? 1 : 0);

  const hop = () => {
    if (dir === 1 ? pos >= q.min + STONES - 1 : pos <= q.min) return;
    sfx('tap');
    setPos((p) => p + dir);
    setHops((h) => h + 1);
    say(String(hops + 1));
  };

  return (
    <div className="scene scene-river">
      <div className="bridge" aria-label={`Bridge: ${planks} of ${total} planks`}>
        {Array.from({ length: total }, (_, i) => <i key={i} className={i < planks ? 'plank on' : 'plank'} />)}
      </div>
      <p className="equation">{q.start} {dir === 1 ? '+' : '−'} {q.add} = {q.mode === 'hop' ? (solved ? target : '?') : '?'}</p>
      <div className="numberline">
        <div className="frog" style={{ left: `${((idx(pos) + 0.5) / STONES) * 100}%` }} aria-hidden>
          <Sprite kind={dir === 1 ? 'frog' : 'bunny'} size={54} />
        </div>
        {showHint && (
          <svg className="arcs" viewBox={`0 0 ${STONES * 10} 12`} preserveAspectRatio="none" aria-hidden>
            {Array.from({ length: q.add }, (_, i) => {
              const x0 = (idx(q.start) + dir * i + 0.5) * 10;
              return <path key={i} d={`M${x0} 11 Q${x0 + dir * 5} 0 ${x0 + dir * 10} 11`} />;
            })}
          </svg>
        )}
        <div className="stones">
          {stones.map((v) => (
            <button
              type="button"
              key={v}
              className={`stone ${v === q.start ? 'is-start' : ''} ${shake === v ? 'wiggle' : ''} ${showHint && v === target ? 'glow' : ''}`}
              disabled={locked || q.mode === 'hop' || solved}
              aria-label={`Stone ${v}`}
              onClick={() => {
                if (v === target) {
                  setPos(v);
                  setSolved(true);
                  sfx('snap');
                  onAnswer(true);
                } else {
                  setShake(v);
                  window.setTimeout(() => setShake(null), 500);
                  onAnswer(false);
                }
              }}
            >
              <span>{v}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="dock">
        {q.mode === 'hop' ? (
          <div className="hop-controls">
            <span className="hop-count" aria-live="polite">{Array.from({ length: Math.max(hops, q.add) }, (_, i) => <i key={i} className={i < hops ? 'on' : ''} />)}</span>
            <Btn variant="secondary" size="lg" disabled={locked || solved} onClick={hop}>{t(dir === 1 ? 'hop' : 'hop_back')}</Btn>
            <Btn variant="sun" size="lg" disabled={locked || solved || hops === 0} onClick={() => {
              if (hops === q.add) {
                setSolved(true);
                onAnswer(true);
              } else {
                onAnswer(false, hops > q.add ? t('too_many', { n: q.add }) : t('too_few', { n: q.add }));
                setPos(q.start);
                setHops(0);
              }
            }}>
              <Icon name="check" /> {t('done')}
            </Btn>
          </div>
        ) : (
          <p className="dock-q">{t(dir === 1 ? 'p_land' : 'p_back_land', { a: q.start, b: q.add })}</p>
        )}
      </div>
    </div>
  );
}

export const numberBridge = defineGame<HopQ>({
  id: 'number-bridge',
  generate: genHop,
  prompt: (q, t) => (q.mode === 'hop' ? t('p_hop', { a: q.start, b: q.add }) : t('p_land', { a: q.start, b: q.add })),
  answer: (q) => q.start + q.add,
  Scene: NumberBridge,
});
