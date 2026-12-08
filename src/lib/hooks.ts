import { useCallback } from 'react';
import { translate } from './i18n';
import { activeChild, settingsFor, useDB } from './store';
import { isWorldUnlocked } from './rewards';
import { WORLDS } from '../data/curriculum';

export function useChild() {
  const db = useDB();
  const child = activeChild(db);
  const settings = settingsFor(child?.id ?? null, db);
  const t = useCallback((k: string, v?: Record<string, string | number>) => translate(settings.lang, k, v), [settings.lang]);
  const stars = (child && db.gameStars[child.id]) || {};
  const progress = (child && db.progress[child.id]) || {};
  const unlocked = new Set(
    child ? WORLDS.filter((w) => isWorldUnlocked(w.id, stars, child.ageGroup, settings.unlockAll)).map((w) => w.id) : [],
  );
  return { db, child, settings, t, stars, progress, unlocked };
}
