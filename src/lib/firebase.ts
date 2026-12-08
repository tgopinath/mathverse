import type { DB } from './store';
import type { SyncBackend, SyncUser } from './sync';

/**
 * Firebase adapter for parent accounts and sync. Loaded only when the build has a Firebase
 * config (VITE_FIREBASE_*). The project (gopinath-apps) is shared with other apps, so MathVerse
 * keeps everything in its own place:
 *   users/{uid}/mathverse/family   – the family's merged progress snapshot (owner only)
 *   users/{uid}/mathverse/profile  – parent email, consent time, role
 *   mathverse/content              – the published content pack (admins write, families read)
 * Admins carry the custom claim `mathverseAdmin: true`, which no other app uses.
 */
export async function createFirebaseBackend(): Promise<SyncBackend> {
  const [{ initializeApp }, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
  const app = initializeApp({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  });
  const a = auth.initializeAuth(app, { persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence] });
  const db = fs.getFirestore(app);
  const uid = () => {
    if (!a.currentUser) throw new Error('Not signed in.');
    return a.currentUser.uid;
  };
  const MAX = 900_000;

  return {
    onAuth(cb) {
      auth.onAuthStateChanged(a, async (u) => {
        if (!u) return cb(null);
        const token = await u.getIdTokenResult().catch(() => null);
        const user: SyncUser = { uid: u.uid, email: u.email, admin: token?.claims.mathverseAdmin === true };
        cb(user);
      });
    },
    async signIn(email, password) {
      await auth.signInWithEmailAndPassword(a, email, password);
    },
    async signUp(email, password) {
      const cred = await auth.createUserWithEmailAndPassword(a, email, password);
      await fs.setDoc(fs.doc(db, 'users', cred.user.uid, 'mathverse', 'profile'), { email, createdAt: fs.serverTimestamp(), accountRole: 'parent', consentAt: fs.serverTimestamp() });
    },
    async signOut() {
      await auth.signOut(a);
    },
    async pull() {
      const snap = await fs.getDoc(fs.doc(db, 'users', uid(), 'mathverse', 'family'));
      if (!snap.exists()) return null;
      const data = snap.data().data;
      return typeof data === 'string' ? (JSON.parse(data) as DB) : null;
    },
    async push(d) {
      const data = JSON.stringify(d);
      if (data.length > MAX) throw new Error('Saved progress is too large to sync. Shorten data retention in Privacy settings.');
      await fs.setDoc(fs.doc(db, 'users', uid(), 'mathverse', 'family'), { data, schema: 1, updatedAt: fs.serverTimestamp() });
    },
    async deleteCloud() {
      await fs.deleteDoc(fs.doc(db, 'users', uid(), 'mathverse', 'family'));
      await fs.deleteDoc(fs.doc(db, 'users', uid(), 'mathverse', 'profile'));
    },
    async pullContent() {
      const snap = await fs.getDoc(fs.doc(db, 'mathverse', 'content')).catch(() => null);
      const pack = snap?.exists() ? snap.data().pack : null;
      return typeof pack === 'string' ? pack : null;
    },
    async pushContent(pack) {
      if (pack.length > MAX) throw new Error('Content pack is too large to publish.');
      await fs.setDoc(fs.doc(db, 'mathverse', 'content'), { pack, publishedAt: fs.serverTimestamp(), by: uid() });
    },
  };
}
