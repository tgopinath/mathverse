import { useRef, useState } from 'react';
import { Sprite } from '../art/Sprites';
import { sfx } from '../lib/audio';
import { Btn, Icon, NumberChoices } from '../components/ui';
import { genBasket, genBubble, genCount, genTrain, type BasketQ, type BubbleQ, type CountQ, type TrainQ } from './generators';
import { Badge, DragGhost, defineGame, useAutoCount, useDrag, useLayout, type GameProps } from './kit';

/* ───────────── 1 · Animal Counter ───────────── */
function AnimalCounter({ q, showHint, locked, say, onAnswer }: GameProps<CountQ>) {
  const [counted, setCounted] = useState<number[]>([]);
  const auto = useAutoCount(showHint, q.count, say);
  const size = q.count > 12 ? 52 : q.count > 6 ? 64 : 84;
  const spots = useLayout(q.count * 101 + q.options[0], q.count);
  const label = (i: number) => (showHint ? (i < auto ? i + 1 : null) : counted.includes(i) ? counted.indexOf(i) + 1 : null);
  return (
    <div className="scene scene-meadow">
      <div className="field" aria-label="Animals to count">
        {spots.map((s, i) => {
          const n = label(i);
          return (
            <button
              type="button"
              key={i}
              className={`critter ${n ? 'is-counted' : ''}`}
              style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `${(i % 5) * 0.2}s` }}
              aria-label={n ? `Animal ${n}` : 'Animal, not counted yet'}
              disabled={locked}
              onClick={() => {
                if (counted.includes(i)) return;
                sfx('tap');
                setCounted((c) => [...c, i]);
                say(String(counted.length + 1));
              }}
            >
              <Sprite kind={q.animal} size={size} />
              {n && <Badge n={n} />}
            </button>
          );
        })}
      </div>
      <div className="dock">
        {(
          <button type="button" className="link-btn" style={{ visibility: counted.length > 0 && !showHint ? 'visible' : 'hidden' }} onClick={() => setCounted([])}>
            <Icon name="restart" size={18} /> Count again
          </button>
        )}
        <NumberChoices options={q.options} disabled={locked} onPick={(n) => { const ok = n === q.count; onAnswer(ok); return ok; }} />
      </div>
    </div>
  );
}

export const animalCounter = defineGame<CountQ>({
  id: 'animal-counter',
  generate: genCount,
  prompt: (_q, t) => t('p_count'),
  answer: (q) => q.count,
  Scene: AnimalCounter,
});

/* ───────────── 2 · Fruit Basket ───────────── */
function FruitBasket({ q, showHint, locked, t, say, onAnswer }: GameProps<BasketQ>) {
  const [inBasket, setInBasket] = useState<number[]>([]);
  const basketRef = useRef<HTMLDivElement>(null);
  const spots = useLayout(q.target * 31 + q.tree, q.tree);
  const add = (id: number) => {
    if (inBasket.includes(id)) return;
    sfx('snap');
    setInBasket((b) => [...b, id]);
    say(String(inBasket.length + 1));
  };
  const remove = (id: number) => {
    sfx('tap');
    setInBasket((b) => b.filter((x) => x !== id));
  };
  const { drag, begin } = useDrag(basketRef, (id, onTarget, tap) => {
    if (locked) return;
    if (tap || onTarget) add(id);
  });
  return (
    <div className="scene scene-orchard">
      <div className="target-sign" aria-label={`Target ${q.target}`}>
        <span className="target-num">{q.target}</span>
        {(q.dots || showHint) && (
          <span className="dots">{Array.from({ length: q.target }, (_, i) => <i key={i} />)}</span>
        )}
      </div>
      <div className="tree">
        <div className="tree-canopy">
          {spots.map((s, id) =>
            inBasket.includes(id) ? null : (
              <button
                type="button"
                key={id}
                className={`fruit ${drag?.id === id ? 'is-dragging' : ''}`}
                style={{ left: `${6 + s.x * 0.88}%`, top: `${6 + s.y * 0.86}%` }}
                aria-label="Fruit on the tree. Tap or drag to the basket."
                disabled={locked}
                onPointerDown={(e) => begin(id, e)}
              >
                <Sprite kind={q.fruit} size={q.tree > 12 ? 44 : 54} />
              </button>
            ),
          )}
        </div>
        <div className="tree-trunk" />
      </div>
      <div className="basket" ref={basketRef} aria-label={`Basket`}>
        <div className="basket-fruits">
          {inBasket.map((id, i) => (
            <button type="button" key={id} className="fruit-in" aria-label="Fruit in the basket. Tap to put back." disabled={locked} onClick={() => remove(id)}>
              <Sprite kind={q.fruit} size={40} />
              {showHint && <Badge n={i + 1} />}
            </button>
          ))}
        </div>
      </div>
      <div className="dock">
        <Btn variant="sun" size="lg" disabled={locked} onClick={() => {
          const n = inBasket.length;
          onAnswer(n === q.target, n > q.target ? t('too_many', { n: q.target }) : n < q.target ? t('too_few', { n: q.target }) : undefined);
        }}>
          <Icon name="check" /> {t('done')}
        </Btn>
      </div>
      <DragGhost drag={drag} kind={q.fruit} />
    </div>
  );
}

export const fruitBasket = defineGame<BasketQ>({
  id: 'fruit-basket',
  generate: genBasket,
  prompt: (q, t) => t('p_basket', { n: q.target }),
  answer: (q) => q.target,
  Scene: FruitBasket,
});

/* ───────────── 3 · Number Train ───────────── */
const CAR_COLORS = ['#5bb8ff', '#ffb340', '#6fd06b', '#b68cff', '#ff6b8b'];

function NumberTrain({ q, showHint, locked, t, say, onAnswer }: GameProps<TrainQ>) {
  const [attached, setAttached] = useState<number[]>([]);
  const [shake, setShake] = useState<number | null>(null);
  const next = q.order[attached.length];
  const done = attached.length === q.order.length;
  return (
    <div className="scene scene-rail">
      <div className={`train ${done ? 'depart' : ''}`} aria-label={`Train: ${attached.join(', ') || 'no carriages yet'}`}>
        <Sprite kind="train" size={92} className="engine" />
        {attached.map((v) => (
          <div key={v} className="car snap-in" style={{ background: CAR_COLORS[q.order.indexOf(v) % CAR_COLORS.length] }}>
            <span>{v}</span>
            <i className="wheel" /><i className="wheel" />
          </div>
        ))}
        {q.order.slice(attached.length).map((v) => (
          <div key={'slot' + v} className="car car-slot" aria-hidden>{showHint && v === next ? '?' : ''}</div>
        ))}
      </div>
      <div className="rail" />
      {q.step > 1 && <p className="scene-note">Count in {q.step}s</p>}
      <div className="platform">
        {q.shuffled.map((v) =>
          attached.includes(v) ? (
            <div key={v} className="car car-gone" aria-hidden />
          ) : (
            <button
              type="button"
              key={v}
              className={`car car-btn ${shake === v ? 'wiggle' : ''} ${showHint && v === next ? 'glow' : ''}`}
              style={{ background: CAR_COLORS[q.order.indexOf(v) % CAR_COLORS.length] }}
              disabled={locked}
              onClick={() => {
                if (v === next) {
                  sfx('snap');
                  say(String(v));
                  const a = [...attached, v];
                  setAttached(a);
                  if (a.length === q.order.length) {
                    sfx('whoosh');
                    onAnswer(true);
                  }
                } else {
                  setShake(v);
                  window.setTimeout(() => setShake(null), 500);
                  onAnswer(false, t('wrong_order'));
                }
              }}
            >
              <span>{v}</span>
              <i className="wheel" /><i className="wheel" />
            </button>
          ),
        )}
      </div>
    </div>
  );
}

export const numberTrain = defineGame<TrainQ>({
  id: 'number-train',
  generate: genTrain,
  prompt: (_q, t) => t('p_train'),
  answer: (q) => q.order.join(', '),
  Scene: NumberTrain,
});

/* ───────────── 4 · Bubble Numbers ───────────── */
function BubbleNumbers({ q, showHint, locked, say, onAnswer }: GameProps<BubbleQ>) {
  const [popped, setPopped] = useState<number[]>([]);
  const [wobble, setWobble] = useState<number | null>(null);
  const spots = useLayout(q.answer * 97 + q.bubbles.length, q.bubbles.length);
  return (
    <div className="scene scene-pond">
      <div className="target-sign" aria-live="polite">
        {q.mode === 'find' && <span className="target-num">{q.n}</span>}
        {q.mode === 'after' && <span className="target-seq"><b>{q.n}</b><i>→</i><b className="q">?</b></span>}
        {q.mode === 'before' && <span className="target-seq"><b className="q">?</b><i>→</i><b>{q.n}</b></span>}
        {q.mode === 'between' && <span className="target-seq"><b>{q.a}</b><b className="q">?</b><b>{q.b}</b></span>}
        {q.mode === 'find' && <span className="sign-sub">× {q.correctCount}</span>}
      </div>
      <div className="field">
        {q.bubbles.map((b, i) =>
          popped.includes(b.id) ? (
            <span key={b.id} className="burst" style={{ left: `${spots[i].x}%`, top: `${spots[i].y}%` }} aria-hidden />
          ) : (
            <button
              type="button"
              key={b.id}
              className={`bubble ${wobble === b.id ? 'wiggle' : ''} ${showHint && b.value === q.answer ? 'glow' : ''}`}
              style={{ left: `${spots[i].x}%`, top: `${spots[i].y}%`, animationDelay: `${(i * 0.37) % 2}s` }}
              disabled={locked}
              aria-label={`Bubble ${b.value}`}
              onClick={() => {
                if (b.value === q.answer) {
                  sfx('pop');
                  say(String(b.value));
                  const p = [...popped, b.id];
                  setPopped(p);
                  if (p.length === q.correctCount) onAnswer(true);
                } else {
                  setWobble(b.id);
                  window.setTimeout(() => setWobble(null), 500);
                  onAnswer(false);
                }
              }}
            >
              <span>{b.value}</span>
            </button>
          ),
        )}
      </div>
    </div>
  );
}

export const bubbleNumbers = defineGame<BubbleQ>({
  id: 'bubble-numbers',
  generate: genBubble,
  prompt: (q, t) =>
    q.mode === 'find' ? t('p_bubble_find', { n: q.n }) : q.mode === 'after' ? t('p_bubble_after', { n: q.n }) : q.mode === 'before' ? t('p_bubble_before', { n: q.n }) : t('p_bubble_between', { a: q.a, b: q.b }),
  answer: (q) => q.answer,
  Scene: BubbleNumbers,
});
