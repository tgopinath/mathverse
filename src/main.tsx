import { restoreNativeStorage } from './lib/native';

// On Android and iOS, progress is mirrored to native storage (the OS may clear WebView storage).
// Restore it before the app's stores load, then start the app.
void restoreNativeStorage().finally(() => import('./boot'));
