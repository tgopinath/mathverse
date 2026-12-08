import { useState } from 'react';
import { WORLDS } from '../data/curriculum';
import { useChild } from '../lib/hooks';
import { sfx } from '../lib/audio';
import { actions } from '../lib/store';
import { COSTUMES, STICKERS } from '../lib/rewards';
import { COMPANIONS, COMPANION_IDS, Companion } from '../components/Companion';
import { Btn, CoinIcon } from '../components/ui';
import { Sprite } from '../art/Sprites';
import { Shell } from './Child';
import { WORLD_ART } from './World';

type Tab = 'stickers' | 'wardrobe' | 'badges' | 'friend';

export function Rewards() {
  const { child, t } = useChild();
  const [tab, setTab] = useState<Tab>('stickers');
  if (!child) return null;
  return (
    <Shell tab="rewards">
      <section className="wardrobe-hero">
        <Companion kind={child.companion} mood="happy" costume={child.wearing} size={120} />
        <div>
          <h1>{t('rewards')}</h1>
          <p>{child.stickers.length} / {STICKERS.length} {t('stickers').toLowerCase()}</p>
        </div>
      </section>
      <div className="seg" role="tablist">
        {(['stickers', 'wardrobe', 'badges', 'friend'] as Tab[]).map((x) => (
          <button type="button" role="tab" key={x} aria-selected={tab === x} className={tab === x ? 'is-on' : ''} onClick={() => { sfx('tap'); setTab(x); }}>{t(x)}</button>
        ))}
      </div>

      {tab === 'stickers' && (
        <div className="sticker-grid">
          {STICKERS.map((s) => {
            const has = child.stickers.includes(s.id);
            return (
              <div key={s.id} className={`sticker ${has ? '' : 'is-locked'}`} title={s.how}>
                <Sprite kind={s.art} color={s.color} size={60} />
                <span>{has ? s.name : '?'}</span>
                {!has && <small>{s.how}</small>}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'wardrobe' && (
        <div className="costume-grid">
          {COSTUMES.map((c) => {
            const owned = child.costumes.includes(c.id);
            const wearing = child.wearing === c.id;
            return (
              <div key={c.id} className={`costume ${wearing ? 'is-on' : ''}`}>
                <Companion kind={child.companion} costume={c.id} size={76} />
                <b>{c.name}</b>
                {owned ? (
                  <Btn variant={wearing ? 'ghost' : 'secondary'} onClick={() => actions.updateChild(child.id, { wearing: wearing ? null : c.id })}>
                    {wearing ? t('take_off') : t('wear')}
                  </Btn>
                ) : child.coins >= c.price ? (
                  <Btn variant="sun" onClick={() => { if (actions.buyCostume(child.id, c.id, c.price)) sfx('coin'); }}>
                    {t('buy')} <CoinIcon size={18} /> {c.price}
                  </Btn>
                ) : (
                  <span className="need">{t('need_coins', { n: c.price - child.coins })}</span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'badges' && (
        <div className="badge-grid">
          {WORLDS.filter((w) => w.open).map((w) => {
            const has = child.badges.includes(w.id);
            return (
              <div key={w.id} className={`badge ${has ? 'pop-in' : 'is-locked'}`} style={{ ['--w' as string]: w.color }}>
                <span className="badge-disc"><Sprite kind={WORLD_ART[w.id]} color={has ? '#fff' : '#cfc7e2'} size={56} /></span>
                <b>{w.title}</b>
                <small>{has ? 'Complete!' : '2 stars in every game'}</small>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'friend' && (
        <div className="companion-grid big">
          {COMPANION_IDS.map((k) => (
            <button type="button" key={k} className={`companion-pick ${child.companion === k ? 'is-on' : ''}`} onClick={() => { sfx('tap'); actions.updateChild(child.id, { companion: k }); }} aria-pressed={child.companion === k}>
              <Companion kind={k} mood={child.companion === k ? 'celebrate' : 'idle'} costume={child.companion === k ? child.wearing : null} size={84} />
              <span>{COMPANIONS[k].name}</span>
            </button>
          ))}
        </div>
      )}
    </Shell>
  );
}
