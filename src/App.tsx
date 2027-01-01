import { useEffect } from 'react';
import { useChild } from './lib/hooks';
import { useContent } from './lib/content';
import { setAudioPrefs } from './lib/audio';
import { LANGS } from './lib/i18n';
import { followLang } from './lib/btLang';
import { actions } from './lib/store';
import { useRoute } from './components/ui';
import { Home, Profiles, Setup, Welcome } from './screens/Child';
import { WorldMap, WorldScreen } from './screens/World';
import { Rewards } from './screens/Rewards';
import { Play } from './screens/Play';
import { Gate, ParentDashboard } from './screens/Parent';
import { Admin } from './screens/Admin';
import { Videos } from './screens/Videos';

export function App() {
  const route = useRoute();
  const { child, settings } = useChild();
  useContent(); // re-render when admins publish changes

  useEffect(() => {
    setAudioPrefs({ music: settings.music, sfx: settings.sfx, voice: settings.voice, lang: settings.lang });
    const root = document.documentElement;
    root.dataset.reducedMotion = String(settings.reducedMotion);
    root.dataset.contrast = settings.highContrast ? 'high' : 'normal';
    if (settings.lang !== 'en') root.lang = LANGS.find((l) => l.id === settings.lang)!.speech;
  }, [settings]);

  // The shared language choice applies to every child on this device.
  useEffect(() => {
    if (child) return followLang(settings.lang, (lang) => actions.updateSettings(child.id, { lang }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the older saved choice is only read when the child changes
  }, [child?.id]);

  const [path, query = ''] = route.split('?');
  const params = new URLSearchParams(query);
  const seg = path.split('/').filter(Boolean);
  const needsChild = ['home', 'map', 'world', 'play', 'rewards', 'videos'].includes(seg[0]);
  if (needsChild && !child) return <Welcome />;

  switch (seg[0]) {
    case undefined:
      return <Welcome />;
    case 'profiles':
      return <Profiles />;
    case 'gate':
      return <Gate next={params.get('next') ?? '/parent'} />;
    case 'setup':
      return <GatedSetup editId={params.get('edit') ?? undefined} />;
    case 'home':
      return <Home />;
    case 'map':
      return <WorldMap />;
    case 'world':
      return <WorldScreen key={seg[1]} id={seg[1]} />;
    case 'play':
      return <Play key={seg[1]} gameId={seg[1]} />;
    case 'videos':
      return <Videos key={seg[1] ?? 'list'} id={seg[1]} />;
    case 'rewards':
      return <Rewards />;
    case 'parent':
      return <ParentDashboard />;
    case 'admin':
      return <Admin />;
    default:
      return <Welcome />;
  }
}

function GatedSetup({ editId }: { editId?: string }) {
  let ok = false;
  try {
    ok = Number(sessionStorage.getItem('mathverse:parent-until') ?? 0) > Date.now();
  } catch {
    ok = false;
  }
  if (!ok) return <Gate next={`/setup${editId ? `?edit=${editId}` : ''}`} />;
  return <Setup editId={editId} />;
}
