import { useEffect, useState, type ReactNode } from 'react';
import { TRACKS, WORLDS, type AgeGroup } from '../data/curriculum';
import { useChild } from '../lib/hooks';
import { playMusic, say, sfx } from '../lib/audio';
import { actions, sessionsFor, type CompanionId } from '../lib/store';
import { MISSION_COINS, MISSION_GAMES, dayKey, worldStars } from '../lib/rewards';
import { recommendNext } from '../lib/recommend';
import { translate } from '../lib/i18n';
import { COMPANIONS, COMPANION_IDS, Companion } from '../components/Companion';
import { Btn, CoinIcon, Icon, IconBtn, StarIcon, go } from '../components/ui';
import { Sprite } from '../art/Sprites';

/* ───────── App shell: app bar + bottom tabs (child side) ───────── */
export function Shell({ tab, children }: { tab: 'home' | 'map' | 'rewards' | 'world'; children: ReactNode }) {
  const { child, t, stars } = useChild();
  if (!child) return null;
  const total = Object.values(stars).reduce((a, b) => a + b, 0);
  return (
    <div className="shell">
      <header className="app-bar">
        <button type="button" className="me" onClick={() => go('/profiles')} aria-label="Switch player">
          <span className="me-avatar" style={{ background: child.color }}><Companion kind={child.companion} costume={child.wearing} size={38} /></span>
          <span className="me-name">{child.nickname}</span>
        </button>
        <div className="wallet">
          <span className="chip" aria-label={`${total} stars`}><StarIcon size={22} /> {total}</span>
          <span className="chip" aria-label={`${child.coins} coins`}><CoinIcon size={22} /> {child.coins}</span>
          <IconBtn icon="parent" label={t('grownups')} onClick={() => go('/gate?next=/parent')} />
        </div>
      </header>
      <div className="shell-body">{children}</div>
      <nav className="tabs" aria-label="Main">
        {([['home', 'home', '/home'], ['map', 'map', '/map'], ['rewards', 'gift', '/rewards']] as const).map(([id, icon, path]) => (
          <button type="button" key={id} className={`tab ${tab === id || (id === 'map' && tab === 'world') ? 'is-on' : ''}`} onClick={() => { sfx('tap'); go(path); }} aria-current={tab === id ? 'page' : undefined}>
            <Icon name={icon} size={28} />
            <span>{t(id)}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

/* ───────── Welcome ───────── */
export function Welcome() {
  const { db, t } = useChild();
  const start = () => go(db.children.length ? '/profiles' : '/gate?next=/setup');
  return (
    <main className="welcome">
      <div className="welcome-sky" aria-hidden>
        <span className="cloud c1" /><span className="cloud c2" /><span className="cloud c3" />
      </div>
      <h1 className="logo" aria-label="MathVerse">
        {'MathVerse'.split('').map((ch, i) => <span key={i} style={{ animationDelay: `${i * 0.08}s` }}>{ch}</span>)}
      </h1>
      <p className="welcome-tag">A universe of number adventures</p>
      <div className="parade">
        {COMPANION_IDS.map((k, i) => (
          <span key={k} style={{ animationDelay: `${i * 0.25}s` }}><Companion kind={k} mood={i === 2 ? 'happy' : 'idle'} size={i === 2 ? 120 : 76} /></span>
        ))}
      </div>
      <Btn variant="sun" size="xl" onClick={start}><Icon name="play" /> {t('play')}</Btn>
      <button type="button" className="link-btn" onClick={() => go('/gate?next=/parent')}><Icon name="parent" size={20} /> {t('grownups')}</button>
      <div className="welcome-hills" aria-hidden />
    </main>
  );
}

/* ───────── Who's playing? ───────── */
export function Profiles() {
  const { db, t } = useChild();
  useEffect(() => {
    if (!db.children.length) go('/');
  }, [db.children.length]);
  return (
    <main className="screen profiles">
      <h1 className="screen-title">{t('who')}</h1>
      <div className="profile-grid">
        {db.children.map((c) => (
          <button type="button" key={c.id} className="profile-tile" style={{ ['--tile' as string]: c.color }} onClick={() => { sfx('tap'); actions.setActive(c.id); go('/home'); }}>
            <Companion kind={c.companion} costume={c.wearing} size={96} />
            <span className="profile-name">{c.nickname}</span>
            <span className="profile-track">{TRACKS[c.ageGroup].name}</span>
          </button>
        ))}
        <button type="button" className="profile-tile add" onClick={() => go('/gate?next=/setup')}>
          <span className="add-plus"><Icon name="plus" size={40} /></span>
          <span className="profile-name">{t('add_player')}</span>
          <span className="profile-track">Grown-up help</span>
        </button>
      </div>
    </main>
  );
}

/* ───────── Parent-mediated profile setup ───────── */
const COLORS = ['#ffd6e0', '#d6f0ff', '#dff7c8', '#fff0bf', '#e8ddff', '#ffe2cc'];

export function Setup({ editId }: { editId?: string }) {
  const { db } = useChild();
  const existing = editId ? db.children.find((c) => c.id === editId) : undefined;
  const [nickname, setNickname] = useState(existing?.nickname ?? '');
  const [age, setAge] = useState<AgeGroup>(existing?.ageGroup ?? 'little');
  const [companion, setCompanion] = useState<CompanionId>(existing?.companion ?? 'rabbit');
  const [color, setColor] = useState(existing?.color ?? COLORS[db.children.length % COLORS.length]);
  const clean = nickname.trim().replace(/\s+/g, ' ').slice(0, 14);
  const save = () => {
    if (!clean) return;
    if (existing) {
      actions.updateChild(existing.id, { nickname: clean, ageGroup: age, companion, color });
      go('/parent');
    } else {
      actions.addChild({ nickname: clean, ageGroup: age, companion, color });
      sfx('unlock');
      go('/home');
    }
  };
  return (
    <main className="screen setup">
      <header className="parent-bar">
        <IconBtn icon="back" label="Back" onClick={() => history.back()} />
        <h1>{existing ? 'Edit player' : 'New player'}</h1>
      </header>
      <div className="setup-body">
        <div className="setup-preview" style={{ background: color }}>
          <Companion kind={companion} mood="happy" size={130} />
          <strong>{clean || 'Nickname'}</strong>
        </div>
        <label className="field-label" htmlFor="nick">Nickname</label>
        <input id="nick" className="text-input" value={nickname} maxLength={14} autoComplete="off" placeholder="e.g. Little Star" onChange={(e) => setNickname(e.target.value)} />
        <p className="help">A nickname is enough. Please don't use a full name.</p>

        <span className="field-label">Learning track</span>
        <div className="track-grid">
          {(Object.keys(TRACKS) as AgeGroup[]).map((a) => (
            <button type="button" key={a} className={`track ${age === a ? 'is-on' : ''}`} style={{ ['--track' as string]: TRACKS[a].color }} onClick={() => setAge(a)} aria-pressed={age === a}>
              <b>{TRACKS[a].name}</b>
              <span>Ages {TRACKS[a].ages}</span>
            </button>
          ))}
        </div>

        <span className="field-label">Companion</span>
        <div className="companion-grid">
          {COMPANION_IDS.map((k) => (
            <button type="button" key={k} className={`companion-pick ${companion === k ? 'is-on' : ''}`} onClick={() => { sfx('tap'); setCompanion(k); }} aria-pressed={companion === k} aria-label={COMPANIONS[k].label}>
              <Companion kind={k} mood={companion === k ? 'happy' : 'idle'} size={64} />
              <span>{COMPANIONS[k].label}</span>
            </button>
          ))}
        </div>

        <span className="field-label">Colour</span>
        <div className="color-row">
          {COLORS.map((c) => (
            <button type="button" key={c} className={`swatch ${color === c ? 'is-on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={`Colour ${c}`} aria-pressed={color === c} />
          ))}
        </div>

        <Btn variant="sun" size="lg" disabled={!clean} onClick={save}>
          <Icon name="check" /> {existing ? 'Save changes' : 'Start adventure'}
        </Btn>
      </div>
    </main>
  );
}

/* ───────── Home dashboard ───────── */
export function Home() {
  const { db, child, settings, t, stars, progress, unlocked } = useChild();
  useEffect(() => {
    playMusic(WORLDS[0].music);
  }, []);
  useEffect(() => {
    if (child) say(`${translate(settings.lang, 'hello', { name: child.nickname })} ${translate(settings.lang, 'ready')}`);
  }, [child?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!child) {
    go('/');
    return null;
  }
  const sessions = sessionsFor(child.id, db);
  const today = dayKey(Date.now());
  const playedToday = sessions.filter((s) => s.completed && dayKey(s.start) === today).length;
  const missionReady = playedToday >= MISSION_GAMES;
  const claimed = child.missionClaimed === today;
  const rec = recommendNext(child.ageGroup, progress, sessions, unlocked);
  const worldsOpen = WORLDS.filter((w) => unlocked.has(w.id)).length;
  const level = Math.floor(child.xp / 200) + 1;

  return (
    <Shell tab="home">
      <section className="hero">
        <Companion kind={child.companion} mood="happy" costume={child.wearing} size={128} />
        <div>
          <h1 className="hero-title">{t('hello', { name: child.nickname })}</h1>
          <p className="hero-sub">{t('ready')}</p>
          <div className="xp">
            <span className="xp-level">Lv {level}</span>
            <span className="xp-bar"><i style={{ width: `${(child.xp % 200) / 2}%` }} /></span>
          </div>
        </div>
      </section>

      {rec && (
        <button type="button" className="card continue" onClick={() => go(`/play/${rec.game.id}`)}>
          <span className="continue-art"><Sprite kind={rec.game.sprite} size={70} /></span>
          <span className="continue-text">
            <small>{t('continue')}</small>
            <b>{rec.game.title}</b>
            <span>{rec.game.blurb}</span>
          </span>
          <span className="go-btn"><Icon name="play" size={30} /></span>
        </button>
      )}

      <section className="card mission">
        <div className="mission-head">
          <Sprite kind="sun" size={46} />
          <div>
            <small>{t('mission')}</small>
            <b>{missionReady ? t('mission_done') : t('mission_text', { n: MISSION_GAMES })}</b>
          </div>
        </div>
        <div className="mission-dots">
          {Array.from({ length: MISSION_GAMES }, (_, i) => <i key={i} className={i < playedToday ? 'on' : ''} />)}
        </div>
        {missionReady && (
          <Btn variant={claimed ? 'ghost' : 'sun'} disabled={claimed} onClick={() => {
            sfx('coin');
            actions.claimMission(child.id, today, MISSION_COINS, 'daily-explorer');
          }}>
            {claimed ? t('claimed') : <>{t('claim')} <CoinIcon size={20} /> +{MISSION_COINS}</>}
          </Btn>
        )}
      </section>

      <button type="button" className="card continue watch-card" onClick={() => { sfx('tap'); go('/videos'); }}>
        <span className="continue-art"><Icon name="play" size={52} /></span>
        <span className="continue-text">
          <small>{t('vid_title')}</small>
          <b>{t('vid_open')}</b>
          <span>{t('vid_card')}</span>
        </span>
      </button>

      <section className="card progress-card">
        <h2>{t('your_progress')}</h2>
        <div className="world-progress">
          {WORLDS.filter((w) => w.open).map((w) => (
            <button type="button" key={w.id} className={`wp ${unlocked.has(w.id) ? '' : 'is-locked'}`} onClick={() => go(unlocked.has(w.id) ? `/world/${w.id}` : '/map')} style={{ ['--w' as string]: w.color }}>
              <span className="wp-title">{w.title}</span>
              <span className="wp-stars"><StarIcon size={18} /> {worldStars(stars, w.id)}</span>
            </button>
          ))}
        </div>
        <Btn variant="secondary" onClick={() => go('/map')}><Icon name="map" /> {t('open_map')} · {worldsOpen}/{WORLDS.length}</Btn>
      </section>
    </Shell>
  );
}
