import { useState } from 'react';
import { Sprite } from '../art/Sprites';
import { sfx } from '../lib/audio';
import { Btn, NumberChoices, NumberPad } from '../components/ui';
import { genBack, genBakery, genDetective, genMissing, genRescue, genRocket, type BakeryQ, type BackQ, type DetectiveQ, type MissingQ, type RescueQ, type RocketQ } from './gen2';
import { Badge, defineGame, useAutoCount, type GameProps } from './kit';
import { NumberBridge } from './village';

/* ───────────── 5 · Missing Number ───────────── */
function MissingNumber({ q, showHint, locked, t, say, onAnswer }: GameProps<MissingQ>) {
  const [filled, setFilled] = useState<number[]>([]);
  const nextBlank = q.blanks[filled.length];
  return (
    <div className="scene scene-path">
      {q.step > 1 && <p className="scene-note">{t('count_in', { n: q.step })}</p>}
      <div className="path-stones" aria-label="Number path">
        {q.seq.map((v, i) => {
          const bi = q.blanks.indexOf(i);
          const open = bi >= filled.length;
          return (
            <span key={i} className={`path-stone ${bi >= 0 ? 'is-blank' : ''} ${i === nextBlank ? 'is-next' : ''} ${showHint && i === nextBlank ? 'glow' : ''}`}>
              {bi < 0 ? v : open ? '?' : <b className="pop-in">{v}</b>}
            </span>
          );
        })}
      </div>
      {showHint && nextBlank !== undefined && (
        <p className="hint-line">{q.seq[nextBlank - 1]} → {q.seq[nextBlank - 1] + q.step}</p>
      )}
      <div className="dock">
        <p className="dock-q">{t('which_number')}</p>
        <NumberChoices
          key={filled.length}
          options={q.options}
          disabled={locked}
          onPick={(n) => {
            if (n === q.seq[nextBlank]) {
              sfx('snap');
              say(String(n));
              const f = [...filled, n];
              setFilled(f);
              if (f.length === q.blanks.length) onAnswer(true);
              return true;
            }
            onAnswer(false, t('wrong_order'));
            return false;
          }}
        />
      </div>
    </div>
  );
}
export const missingNumber = defineGame<MissingQ>({ id: 'missing-number', generate: genMissing, prompt: (_q, t) => t('p_missing'), answer: (q) => q.blanks.map((i) => q.seq[i]).join(', '), Scene: MissingNumber });

/* ───────────── 6 · Number Detective ───────────── */
export function Quantity({ n, rep }: { n: number; rep: DetectiveQ['rep'] }) {
  if (rep === 'dots') return <span className="qty-dots">{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>;
  if (rep === 'frame') {
    const frames = Math.ceil(n / 10);
    return (
      <span className="qty-frames">
        {Array.from({ length: frames }, (_, f) => (
          <span key={f} className="frame">{Array.from({ length: 10 }, (_, i) => <i key={i} className={f * 10 + i < n ? 'on' : ''} />)}</span>
        ))}
      </span>
    );
  }
  const tens = Math.floor(n / 10), ones = n % 10;
  return (
    <span className="qty-blocks" aria-label={`${tens} tens and ${ones} ones`}>
      {Array.from({ length: tens }, (_, i) => <i key={'t' + i} className="rod" />)}
      <span className="ones">{Array.from({ length: ones }, (_, i) => <i key={'o' + i} />)}</span>
    </span>
  );
}
function NumberDetective({ q, showHint, locked, say, onAnswer }: GameProps<DetectiveQ>) {
  const [wrong, setWrong] = useState<number[]>([]);
  return (
    <div className="scene scene-detective">
      <div className="clue-card">
        <Sprite kind="chick" size={48} />
        <Quantity n={q.target} rep={q.rep} />
        {showHint && <span className="hint-line">{q.rep === 'blocks' ? `${Math.floor(q.target / 10)} tens, ${q.target % 10} ones` : `${q.target}`}</span>}
      </div>
      <div className="sign-grid">
        {q.signs.map((v) => (
          <button
            type="button"
            key={v}
            className={`leaf-sign ${wrong.includes(v) ? 'is-wrong' : ''}`}
            disabled={locked || wrong.includes(v)}
            onClick={() => {
              say(String(v));
              if (v === q.target) {
                sfx('correct');
                onAnswer(true);
              } else {
                setWrong((w) => [...w, v]);
                onAnswer(false);
              }
            }}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}
export const numberDetective = defineGame<DetectiveQ>({ id: 'number-detective', generate: genDetective, prompt: (_q, t) => t('p_detective'), answer: (q) => q.target, Scene: NumberDetective });

/* ───────────── 8 · Rocket Addition ───────────── */
function RocketAddition({ q, showHint, locked, t, say, onAnswer }: GameProps<RocketQ>) {
  const [sel, setSel] = useState<number[]>([]);
  const [launch, setLaunch] = useState(false);
  const fuel = sel.reduce((s, i) => s + q.cans[i], 0);
  const pairIdx = (() => {
    for (let i = 0; i < q.cans.length; i++) for (let j = i + 1; j < q.cans.length; j++) if (q.cans[i] + q.cans[j] === q.target) return [i, j];
    return [];
  })();
  const tap = (i: number) => {
    if (locked || launch) return;
    if (sel.includes(i)) return setSel(sel.filter((x) => x !== i));
    sfx('snap');
    say(String(q.cans[i]));
    const s = [...sel, i];
    setSel(s);
    if (s.length === 2) {
      const sum = q.cans[s[0]] + q.cans[s[1]];
      if (sum === q.target) {
        setLaunch(true);
        sfx('whoosh');
        onAnswer(true);
      } else {
        onAnswer(false, sum > q.target ? t('too_many', { n: q.target }) : t('too_few', { n: q.target }));
        window.setTimeout(() => setSel([]), 700);
      }
    }
  };
  return (
    <div className="scene scene-launch">
      <div className="pad-row">
        <div className={`rocket-wrap ${launch ? 'lift' : ''}`}>
          <Sprite kind="rocket" size={110} />
        </div>
        <div className="gauge" aria-label={`Fuel ${fuel} of ${q.target}`}>
          <span className="gauge-target">{q.target}</span>
          <span className="gauge-bar"><i style={{ height: `${Math.min(100, (fuel / q.target) * 100)}%` }} /></span>
          <span className="gauge-now">{sel.length ? fuel : ''}</span>
        </div>
      </div>
      <p className="dock-q">{t('pick_two', { n: q.target })}</p>
      <div className="can-row">
        {q.cans.map((v, i) => (
          <button type="button" key={i} className={`fuel-can ${sel.includes(i) ? 'is-on' : ''} ${showHint && pairIdx.includes(i) ? 'glow' : ''}`} disabled={locked} onClick={() => tap(i)} aria-label={`Fuel can ${v}`}>
            <Sprite kind="fuel" color={['#ff6b6b', '#5bb8ff', '#6fd06b', '#ffb340', '#b68cff', '#ff8a4c'][i]} size={58} />
            <b>{v}</b>
          </button>
        ))}
      </div>
    </div>
  );
}
export const rocketAddition = defineGame<RocketQ>({ id: 'rocket-addition', generate: genRocket, prompt: (q, t) => t('p_rocket', { n: q.target }), answer: (q) => q.target, Scene: RocketAddition });

/* ───────────── 9 · Bakery Calculator ───────────── */
function Bakery({ q, level, showHint, locked, t, say, onAnswer }: GameProps<BakeryQ>) {
  const [tray, setTray] = useState<('cupcake' | 'cookie')[]>([]);
  const cups = tray.filter((x) => x === 'cupcake').length;
  const cooks = tray.length - cups;
  const ready = cups === q.cup && cooks === q.cook;
  const total = q.cup + q.cook;
  const auto = useAutoCount(showHint && ready, total, say, 500);
  const add = (k: 'cupcake' | 'cookie') => {
    if (locked || ready) return;
    sfx('snap');
    setTray((tr) => [...tr, k]);
  };
  return (
    <div className="scene scene-bakery">
      <div className="order-card">
        <small>{t('order')}</small>
        <span className="order-line"><Sprite kind="cupcake" size={36} /> × {level === 1 ? <span className="mini-dots">{Array.from({ length: q.cup }, (_, i) => <i key={i} />)}</span> : <b>{q.cup}</b>}</span>
        <span className="order-line"><Sprite kind="cookie" size={36} /> × {level === 1 ? <span className="mini-dots">{Array.from({ length: q.cook }, (_, i) => <i key={i} />)}</span> : <b>{q.cook}</b>}</span>
      </div>
      <div className="tray" aria-label={`Tray: ${cups} cupcakes, ${cooks} cookies`}>
        {tray.map((k, i) => (
          <button type="button" key={i} className="tray-item drop-in" disabled={locked || ready} onClick={() => setTray((tr) => tr.filter((_, j) => j !== i))} aria-label={`${k}, tap to remove`}>
            <Sprite kind={k} size={38} />
            {showHint && ready && i < auto && <Badge n={i + 1} />}
          </button>
        ))}
      </div>
      <div className="dock">
        {ready ? (
          <>
            <p className="equation">{q.cup} + {q.cook} = ?</p>
            <NumberPad disabled={locked} max={2} onSubmit={(n) => { const ok = n === total; onAnswer(ok); return ok; }} />
          </>
        ) : (
          <div className="hop-controls">
            <Btn variant="secondary" size="lg" disabled={locked} onClick={() => add('cupcake')}><Sprite kind="cupcake" size={34} /> +1</Btn>
            <Btn variant="secondary" size="lg" disabled={locked} onClick={() => add('cookie')}><Sprite kind="cookie" size={34} /> +1</Btn>
            {(cups > q.cup || cooks > q.cook) && <p className="dock-q">{t('too_many_order')}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
export const bakery = defineGame<BakeryQ>({ id: 'bakery-calculator', generate: genBakery, prompt: (q, t) => t('p_bakery', { a: q.cup, b: q.cook }), answer: (q) => q.cup + q.cook, Scene: Bakery });

/* ───────────── 13 · Rabbit Run (counting back on a number line) ───────────── */
export const rabbitRun = defineGame<BackQ>({
  id: 'rabbit-run',
  generate: genBack,
  prompt: (q, t) => (q.mode === 'hop' ? t('p_back_hop', { a: q.start, b: q.add }) : t('p_back_land', { a: q.start, b: q.add })),
  answer: (q) => q.start - q.add,
  Scene: NumberBridge as never,
});

/* ───────────── 14 · Subtraction Rescue ───────────── */
function Rescue({ q, showHint, locked, onAnswer }: GameProps<RescueQ>) {
  const [saved, setSaved] = useState(false);
  const ans = q[q.blank];
  const cell = (k: 'a' | 'b' | 'c') => (k === q.blank ? <b className={`blank ${saved ? 'pop-in' : ''}`}>{saved ? ans : '?'}</b> : <b>{q[k]}</b>);
  return (
    <div className="scene scene-cliff">
      <div className="cliff">
        <div className={`rope ${saved ? 'pulled' : ''}`}><span className="basket-friend"><Sprite kind="chick" size={52} /></span></div>
        <div className="block-tower" aria-label={`${q.a} blocks, ${q.b} taken away`}>
          {Array.from({ length: q.a }, (_, i) => (
            <i key={i} className={i >= q.c ? 'ghost' : ''}>{showHint && i < q.c ? i + 1 : ''}</i>
          ))}
        </div>
      </div>
      <p className="equation big">{cell('a')} − {cell('b')} = {cell('c')}</p>
      <div className="dock">
        <NumberChoices options={q.options} disabled={locked || saved} onPick={(n) => {
          const ok = n === ans;
          if (ok) { setSaved(true); sfx('whoosh'); }
          onAnswer(ok);
          return ok;
        }} />
      </div>
    </div>
  );
}
export const rescue = defineGame<RescueQ>({ id: 'subtraction-rescue', generate: genRescue, prompt: (_q, t) => t('p_rescue'), answer: (q) => q[q.blank], Scene: Rescue });

