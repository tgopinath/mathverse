import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tgopinath.mathverse',
  appName: 'MathVerse',
  webDir: 'dist',
  backgroundColor: '#bfe9ff',
  android: { allowMixedContent: false, webContentsDebuggingEnabled: false },
  ios: { contentInset: 'never' },
  plugins: {
    SplashScreen: { launchShowDuration: 1500, launchAutoHide: false, backgroundColor: '#bfe9ff', showSpinner: false },
    StatusBar: { overlaysWebView: false, style: 'LIGHT', backgroundColor: '#bfe9ff' },
  },
};

export default config;
