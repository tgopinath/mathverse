import { useEffect, useMemo, useRef, useState } from 'react';
import { GAMES, ROUNDS, TRACKS, gameById, skillById, skillsForLevel, worldById } from '../data/curriculum';
import { GAME_DEFS } from '../games';
import { useChild } from '../lib/hooks';
import { playAsset, playMusic, say, sfx, stopSpeech } from '../lib/audio';
import type { Level, LevelChange } from '../lib/learning';
import { actions, getDB, inQuietHours, minutesToday, sessionsFor } from '../lib/store';
import { coinsFor, earnedStickers, isWorldComplete, starsFor, xpFor, STICKERS, type RoundStat } from '../lib/rewards';
import { recommendNext } from '../lib/recommend';
import { cms } from '../lib/content';
import { WORLDS } from '../data/curriculum';
import { Companion, type Mood } from '../components/Companion';
import { Btn, CoinIcon, Confetti, Icon, IconBtn, Sheet, StarRow, go } from '../components/ui';
import { Sprite } from '../art/Sprites';

interface Feedback { kind: 'right' | 'wrong' | 'reveal'; text: string }
interface Summary { stars: number; coins: number; xp: number; stickers: string[]; skills: string[]; solved: number }

export function Play({ gameId }: { gameId: string }) {
  const { child, settings, t, unlocked } = useChild();
  const meta = gameById(gameId);
  const def = GAME_DEFS[gameId];
  const world = meta ? worldById(meta.worldId) : undefined;

  const [phase, setPhase] = useState<'intro' | 'play' | 'results'>('intro');
  const [q, setQ] = useState<unknown>(null);
  const [qKey, setQKey] = useState(0);
  const [level, setLevel] = useState<Level>(1);
  const [attempts, setAttempts] = useState(0);
  const [hint, setHint] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  const results = useRef<RoundStat[]>([]);
  const changes = useRef<LevelChange[]>([]);
  const started = useRef(0);
  const demoNext = useRef(false);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  useEffect(() => {
    if (world) playMusic(world.music);
    return () => {
      timers.current.forEach(clearTimeout);
      stopSpeech();
    };
  }, [world]);

  // Leaving mid-game still records time and answers (without stars).
  const saved = useRef(false);
  useEffect(() => () => {
    if (!saved.current && child && meta && started.current && results.current.length) {
      const r = results.current;
      actions.saveSession({ childId: child.id, gameId: meta.id, start: started.current, end: Date.now(), questions: r.length, firstTry: r.filter((x) => x.firstTry && !x.hinted).length, attempts: r.length, hints: r.filter((x) => x.hinted).length, stars: 0, level, completed: false }, { coins: 0, xp: 0, stickers: [] });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!child || !meta || !def || !world || meta.hidden) {
    go('/home');
    return null;
  }
  if (!unlocked.has(meta.worldId)) {
    go('/map');
    return null;
  }

  const limitHit = settings.dailyLimitMin > 0 && minutesToday(child.id) >= settings.dailyLimitMin;
  if (phase === 'intro' && (limitHit || inQuietHours(settings))) {
    return <Rest name={child.nickname} kind={child.companion} quiet={!limitHit} t={t} />;
  }

  const currentLevel = (): Level => getDB().progress[child.id]?.[meta.skills[0]]?.level ?? TRACKS[child.ageGroup].startLevel;

  const narrate = (question: unknown) => {
    const a = def.audio?.(question);
    if (a && settings.voice > 0) void playAsset(a, settings.voice).then((ok) => { if (!ok) say(def.prompt(question, t)); });
    else say(def.prompt(question, t));
  };

  const nextQuestion = () => {
    const lvl = currentLevel();
    const nq = def.generate(lvl, Math.random);
    setLevel(lvl);
    setQ(nq);
    setQKey((k) => k + 1);
    setAttempts(0);
    setHint(demoNext.current);
    setHintUsed(demoNext.current);
    demoNext.current = false;
    setLocked(false);
    setFeedback(null);
    narrate(nq);
  };

  const begin = () => {
    results.current = [];
    changes.current = [];
    saved.current = false;
    started.current = Date.now();
    setSummary(null);
    setPhase('play');
    nextQuestion();
  };

  const finish = () => {
    const r = results.current;
    const stars = starsFor(r);
    const coins = coinsFor(r);
    const xp = xpFor(r);
    const db = getDB();
    const gameStars = { ...(db.gameStars[child.id] ?? {}) };
    gameStars[meta.id] = Math.max(gameStars[meta.id] ?? 0, stars);
    const completedBefore = sessionsFor(child.id, db).filter((s) => s.completed).length;
    const stickers = earnedStickers(
      {
        gamesCompleted: completedBefore + 1,
        coinsEarned: child.coinsEarned + coins,
        gameStars,
        progress: db.progress[child.id] ?? {},
        lastGameId: meta.id,
        lastStars: stars,
        persevered: r.some((x) => x.solved && !x.firstTry),
        levelledUp: changes.current.includes('up'),
      },
      child.stickers,
    );
    saved.current = true;
    actions.saveSession(
      { childId: child.id, gameId: meta.id, start: started.current, end: Date.now(), questions: r.length, firstTry: r.filter((x) => x.firstTry && !x.hinted).length, attempts: r.length, hints: r.filter((x) => x.hinted).length, stars, level, completed: true },
      { coins, xp, stickers },
    );
    actions.addBadges(child.id, WORLDS.filter((w) => isWorldComplete(w.id, gameStars)).map((w) => w.id));
    const skills = [...new Set(r.length ? [...meta.skills, ...Object.values(meta.levelSkills ?? {}).flat()] : [])]
      .filter((s) => getDB().progress[child.id]?.[s])
      .map((s) => skillById(s).title);
    setSummary({ stars, coins, xp, stickers, skills, solved: r.filter((x) => x.solved).length });
    setPhase('results');
    sfx('star');
    say(`${t('great_playing')}`);
  };

  const record = (stat: RoundStat) => {
    results.current.push(stat);
    const skills = def.skillsFor ? def.skillsFor(q) : [...new Set([...meta.skills, ...skillsForLevel(meta, level)])];
    const change = actions.recordQuestion(child.id, child.ageGroup, skills, stat);
    changes.current.push(change);
    if (change === 'up') later(() => setToast(t('trickier')), 300);
    if (change === 'down') demoNext.current = true;
  };

  const advance = (delay: number) =>
    later(() => {
      setToast(null);
      if (results.current.length >= ROUNDS) finish();
      else nextQuestion();
    }, delay);

  const onAnswer = (correct: boolean, msg?: string) => {
    if (locked || paused) return;
    if (correct) {
      setLocked(true);
      record({ solved: true, firstTry: attempts === 0, hinted: hintUsed });
      const line = def.praise?.(q) ?? t(`correct_${Math.floor(Math.random() * 4)}`);
      sfx('correct');
      say(line);
      setFeedback({ kind: 'right', text: line });
      advance(1700);
      return;
    }
    const a = attempts + 1;
    setAttempts(a);
    if (a >= 3) {
      setLocked(true);
      record({ solved: false, firstTry: false, hinted: true });
      const line = t('reveal', { x: def.answer(q) });
      sfx('gentle');
      say(line);
      setFeedback({ kind: 'reveal', text: line });
      advance(2800);
      return;
    }
    const line = msg ?? t('try_again');
    sfx('gentle');
    say(line);
    setFeedback({ kind: 'wrong', text: line });
    if (a === 2) {
      setHint(true);
      setHintUsed(true);
    }
    setLocked(true);
    later(() => {
      setLocked(false);
      setFeedback((f) => (f?.kind === 'wrong' ? null : f));
    }, 1100);
  };

  const mood: Mood = feedback?.kind === 'right' ? 'celebrate' : feedback ? 'encourage' : hint ? 'thinking' : 'idle';
  const Scene = def.Scene;
  const done = results.current.length;

  return (
    <div className="play" style={{ ['--world' as string]: world.color, ['--world-2' as string]: world.color2, ['--world-sky' as string]: world.sky }}>
      <header className="play-bar">
        {phase === 'play' ? (
          <IconBtn icon="pause" label={t('pause')} onClick={() => { stopSpeech(); setPaused(true); }} />
        ) : (
          <IconBtn icon="close" label={t('exit')} onClick={() => go(`/world/${meta.worldId}`)} />
        )}
        <div className="progress-dots" aria-label={`${done} of ${ROUNDS} done`}>
          {Array.from({ length: ROUNDS }, (_, i) => (
            <i key={i} className={i < done ? (results.current[i].solved ? 'on' : 'tried') : i === done && phase === 'play' ? 'now' : ''} />
          ))}
        </div>
        <div className="play-bar-right">
          {phase === 'play' && <IconBtn icon="speaker" label="Hear again" onClick={() => narrate(q)} />}
          {phase === 'play' && (
            <IconBtn icon="bulb" label={t('hint')} className={hint ? 'is-on' : ''} disabled={hint || locked} onClick={() => { setHint(true); setHintUsed(true); }} />
          )}
        </div>
      </header>

      {phase === 'intro' && <Intro title={meta.title} howTo={meta.howTo} sprite={meta.sprite} kind={child.companion} costume={child.wearing} level={currentLevel()} t={t} onStart={begin} />}

      {phase === 'play' && q !== null && (
        <main className="play-area">
          <div className="guide">
            <Companion kind={child.companion} mood={mood} costume={child.wearing} size={64} />
            <p className={`guide-bubble ${feedback ? 'fb-' + feedback.kind : ''}`} aria-live="polite">{feedback?.text ?? def.prompt(q, t)}</p>
          </div>
          <Scene key={qKey} q={q} level={level} round={done} total={ROUNDS} showHint={hint} locked={locked || paused || reporting} reducedMotion={settings.reducedMotion} t={t} say={say} onAnswer={onAnswer} />
          {feedback?.kind === 'right' && !settings.reducedMotion && <Confetti />}
          {toast && <div className="toast">{toast}</div>}
        </main>
      )}

      {phase === 'results' && summary && (
        <Results
          summary={summary}
          kind={child.companion}
          costume={child.wearing}
          t={t}
          reduced={settings.reducedMotion}
          onAgain={begin}
          onNext={() => {
            const rec = recommendNext(child.ageGroup, getDB().progress[child.id] ?? {}, sessionsFor(child.id), unlocked);
            const nextId = rec && rec.game.id !== meta.id ? rec.game.id : GAMES.find((g) => g.id !== meta.id && !g.hidden && unlocked.has(g.worldId))?.id;
            go(nextId ? `/play/${nextId}` : '/map');
          }}
          onMap={() => go(`/world/${meta.worldId}`)}
        />
      )}

      {paused && (
        <Sheet title={t('pause')} onClose={() => setPaused(false)}>
          <div className="sheet-actions">
            <Btn size="lg" onClick={() => setPaused(false)}><Icon name="play" /> {t('resume')}</Btn>
            <Btn size="lg" variant="secondary" onClick={() => { setPaused(false); begin(); }}><Icon name="restart" /> {t('restart')}</Btn>
            <Btn size="lg" variant="ghost" onClick={() => go(`/world/${meta.worldId}`)}><Icon name="back" /> {t('exit')}</Btn>
            <button type="button" className="link-btn" onClick={() => { setPaused(false); setReporting(true); }}>{t('report_problem')}</button>
          </div>
        </Sheet>
      )}

      {reporting && (
        <Sheet title={t('report_problem')} onClose={() => setReporting(false)}>
          <p className="help">{t('report_help')}</p>
          <div className="sheet-actions">
            {(['too-hard', 'broken', 'confusing', 'other'] as const).map((r) => (
              <Btn key={r} variant="secondary" size="lg" onClick={() => {
                cms.report({ gameId: meta.id, level, reason: r, ageGroup: child.ageGroup });
                setReporting(false);
                setToast(t('report_thanks'));
                later(() => setToast(null), 2200);
              }}>{t(`report_${r}`)}</Btn>
            ))}
            <Btn variant="ghost" onClick={() => setReporting(false)}>{t('resume')}</Btn>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function Intro({ title, howTo, sprite, kind, costume, level, t, onStart }: { title: string; howTo: string; sprite: string; kind: Parameters<typeof Companion>[0]['kind']; costume: string | null; level: Level; t: (k: string) => string; onStart: () => void }) {
  useEffect(() => {
    say(`${title}. ${howTo}`);
  }, [title, howTo]);
  return (
    <main className="intro">
      <div className="intro-card bounce-in">
        <div className="intro-stage">
          <Companion kind={kind} mood="happy" costume={costume} size={110} />
          <div className="demo">
            <Sprite kind={sprite} size={72} className="demo-sprite" />
            <span className="demo-hand" aria-hidden>
              <svg viewBox="0 0 40 48" width={36}><path d="M14 4 a4 4 0 0 1 8 0 V22 l10 2 a5 5 0 0 1 4 6 l-3 12 a6 6 0 0 1 -6 4 H16 a6 6 0 0 1 -5 -3 L4 30 a4 4 0 0 1 6 -5 l4 4 Z" fill="#fff" stroke="#2b2350" strokeWidth={2.5} strokeLinejoin="round" /></svg>
            </span>
          </div>
        </div>
        <h1 className="intro-title">{title}</h1>
        <p className="intro-how">{howTo}</p>
        <p className="level-pill" aria-label={`Level ${level}`}>{Array.from({ length: 3 }, (_, i) => <i key={i} className={i < level ? 'on' : ''} />)}</p>
        <Btn variant="sun" size="xl" onClick={onStart}><Icon name="play" /> {t('start')}</Btn>
      </div>
    </main>
  );
}

function Results({ summary, kind, costume, t, reduced, onAgain, onNext, onMap }: { summary: Summary; kind: Parameters<typeof Companion>[0]['kind']; costume: string | null; t: (k: string, v?: Record<string, string | number>) => string; reduced: boolean; onAgain: () => void; onNext: () => void; onMap: () => void }) {
  const [chest, setChest] = useState(false);
  const stickers = useMemo(() => summary.stickers.map((id) => STICKERS.find((s) => s.id === id)!).filter(Boolean), [summary]);
  const effort = summary.stars === 3 ? 'You are a maths superstar!' : summary.stars === 2 ? 'Great thinking! Keep it up!' : 'You kept trying. That is how we learn!';
  return (
    <main className="results">
      {!reduced && <Confetti count={40} />}
      <div className="results-card bounce-in">
        <Companion kind={kind} mood="celebrate" costume={costume} size={110} />
        <h1>{t('great_playing')}</h1>
        <StarRow n={summary.stars} size={56} animate />
        <p className="effort">{effort}</p>
        <div className="results-stats">
          <span><CoinIcon size={26} /> +{summary.coins}</span>
          <span>⚡ +{summary.xp} XP</span>
          <span>{t('questions_done', { n: summary.solved, t: ROUNDS })}</span>
        </div>
        {summary.skills.length > 0 && (
          <p className="practised">{t('you_practised')}: <b>{summary.skills.join(', ')}</b></p>
        )}
        {stickers.length > 0 && (
          <div className="chest-wrap">
            {!chest ? (
              <button type="button" className="chest pulse" onClick={() => { sfx('unlock'); setChest(true); }} aria-label="Open the treasure chest">
                <svg viewBox="0 0 100 80" width={110}><rect x={10} y={30} width={80} height={44} rx={8} fill="#c9853f" stroke="#8a5523" strokeWidth={4} /><path d="M10 34 Q50 0 90 34 Z" fill="#e09a4f" stroke="#8a5523" strokeWidth={4} /><rect x={44} y={36} width={12} height={16} rx={3} fill="#ffd23f" /></svg>
              </button>
            ) : (
              <div className="sticker-reveal">
                <p className="new-sticker">{t('new_sticker')}</p>
                <div className="sticker-row">
                  {stickers.map((s) => (
                    <div key={s.id} className="sticker pop-in"><Sprite kind={s.art} color={s.color} size={64} /><span>{s.name}</span></div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        <div className="results-actions">
          <Btn variant="secondary" size="lg" onClick={onAgain}><Icon name="restart" /> {t('play_again')}</Btn>
          <Btn variant="sun" size="lg" onClick={onNext}><Icon name="play" /> {t('next_game')}</Btn>
          <Btn variant="ghost" onClick={onMap}><Icon name="map" /> {t('world_map')}</Btn>
        </div>
      </div>
    </main>
  );
}

export function Rest({ name, kind, quiet, t }: { name: string; kind: Parameters<typeof Companion>[0]['kind']; quiet: boolean; t: (k: string, v?: Record<string, string | number>) => string }) {
  useEffect(() => {
    say(quiet ? t('quiet_text') : t('rest_text', { name }));
  }, [quiet, name, t]);
  return (
    <main className="rest">
      <div className="rest-card">
        <Companion kind={kind} mood="sleep" size={150} />
        <h1>{t('rest_title')}</h1>
        <p>{quiet ? t('quiet_text') : t('rest_text', { name })}</p>
        <Btn variant="secondary" onClick={() => go('/home')}><Icon name="home" /> {t('home')}</Btn>
        <button type="button" className="link-btn" onClick={() => go('/gate?next=/parent')}>{t('grownups')}</button>
      </div>
    </main>
  );
}
