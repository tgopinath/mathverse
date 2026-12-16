import { useEffect, useRef, useState } from 'react';
import VIDEOS from '../data/videos.json';
import { worldById, type WorldId } from '../data/curriculum';
import { useChild } from '../lib/hooks';
import { say, stopMusic } from '../lib/audio';
import { Btn, Icon, IconBtn, go } from '../components/ui';
import { Shell } from './Child';

export interface Video { id: string; title: string; blurb: string; world: string; dur: number; cues: [number, number, string][] }
export const VIDEO_LIST = VIDEOS as Video[];
const src = (id: string, ext: string) => `./videos/${id}.${ext}`;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/** Original animated clips drawn by MathVerse. Captions can be read aloud by the device voice. */
export function Videos({ id }: { id?: string }) {
  const { child, t } = useChild();
  if (!child) return null;
  const current = VIDEO_LIST.find((v) => v.id === id);
  return (
    <Shell tab="home">
      <section className="card videos-head">
        <IconBtn icon="back" label={t('vid_back')} onClick={() => go(current ? '/videos' : '/home')} />
        <h1>{current ? current.title : t('vid_title')}</h1>
      </section>
      {current ? <Player key={current.id} v={current} /> : (
        <div className="video-grid">
          {VIDEO_LIST.map((v) => {
            const w = worldById(v.world as WorldId);
            return (
              <button type="button" key={v.id} className="video-card" onClick={() => go(`/videos/${v.id}`)} style={{ ['--w' as string]: w?.color ?? '#8b6cf6' }}>
                <span className="video-thumb"><img src={src(v.id, 'jpg')} alt="" loading="lazy" /><span className="video-play"><Icon name="play" size={30} /></span><small>{mmss(v.dur)}</small></span>
                <b>{v.title}</b>
                <span>{v.blurb}</span>
              </button>
            );
          })}
        </div>
      )}
      <p className="video-note">{t('vid_note')}</p>
    </Shell>
  );
}

function Player({ v }: { v: Video }) {
  const { t, settings } = useChild();
  const ref = useRef<HTMLVideoElement>(null);
  const [readAloud, setReadAloud] = useState(settings.voice > 0);
  const [cue, setCue] = useState(-1);
  const [failed, setFailed] = useState(false);
  useEffect(() => { stopMusic(); return () => { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); }; }, []);
  const onTime = () => {
    const now = ref.current?.currentTime ?? 0;
    const i = v.cues.findIndex(([a, b]) => now >= a && now < b);
    if (i !== cue) {
      setCue(i);
      if (i >= 0 && readAloud && !ref.current?.paused) say(v.cues[i][2]);
    }
  };
  return (
    <section className="card player">
      {failed ? <p className="video-note">{t('vid_offline')}</p> : (
        <video ref={ref} className="player-video" controls playsInline preload="metadata" poster={src(v.id, 'jpg')}
          onTimeUpdate={onTime} onPause={() => typeof speechSynthesis !== 'undefined' && speechSynthesis.cancel()} onError={() => setFailed(true)}>
          <source src={src(v.id, 'mp4')} type="video/mp4" />
          <track kind="captions" src={src(v.id, 'en.vtt')} srcLang="en" label="English" default />
        </video>
      )}
      <p className="player-caption" aria-live="polite">{cue >= 0 ? v.cues[cue][2] : v.blurb}</p>
      <Btn variant={readAloud ? 'sun' : 'secondary'} onClick={() => setReadAloud((r) => !r)} aria-pressed={readAloud}>
        <Icon name="speaker" /> {readAloud ? t('vid_read_on') : t('vid_read_off')}
      </Btn>
    </section>
  );
}
