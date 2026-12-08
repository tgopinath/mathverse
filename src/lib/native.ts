import { Capacitor } from '@capacitor/core';

/** Native shell integration for the Android and iOS apps. Everything here is a no-op on the web. */
export const isNative = Capacitor.isNativePlatform();
export const platform = Capacitor.getPlatform(); // 'android' | 'ios' | 'web'

const KEYS = ['mathverse:v1', 'mathverse:content:v1'];

/** Copies saved progress from native storage into localStorage when the WebView lost it. */
export async function restoreNativeStorage() {
  if (!isNative) return;
  const { Preferences } = await import('@capacitor/preferences');
  for (const key of KEYS) {
    try {
      const has = localStorage.getItem(key);
      const { value } = await Preferences.get({ key });
      if (!has && value) localStorage.setItem(key, value);
    } catch {
      /* keep going with whatever is available */
    }
  }
}

export async function startNative() {
  if (!isNative) return;
  const [{ App }, { StatusBar, Style }, { SplashScreen }, { Preferences }, store, content, audio] = await Promise.all([
    import('@capacitor/app'),
    import('@capacitor/status-bar'),
    import('@capacitor/splash-screen'),
    import('@capacitor/preferences'),
    import('./store'),
    import('./content'),
    import('./audio'),
  ]);

  // Mirror every save into native storage (debounced), so the OS can't wipe a child's progress.
  let timer: number | undefined;
  const mirror = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      for (const key of KEYS) {
        const value = localStorage.getItem(key);
        if (value) void Preferences.set({ key, value });
      }
    }, 400);
  };
  store.subscribeDB(mirror);
  content.subscribeContent(mirror);
  mirror();

  // Android back button: go back inside the app; on the first screens, leave the app.
  void App.addListener('backButton', () => {
    const route = location.hash.slice(1) || '/';
    if (route === '/' || route === '/home' || route === '/profiles') void App.minimizeApp();
    else history.back();
  });

  // Quiet the app when it goes to the background.
  void App.addListener('pause', () => {
    audio.stopSpeech();
    audio.setAudioPrefs({ muted: true });
    mirror();
  });
  void App.addListener('resume', () => audio.setAudioPrefs({ muted: false }));

  try {
    await StatusBar.setStyle({ style: Style.Light });
    if (platform === 'android') await StatusBar.setBackgroundColor({ color: '#bfe9ff' });
  } catch {
    /* status bar plugin unavailable */
  }
  await SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => undefined);
}
