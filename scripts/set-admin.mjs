// Grants or removes the content-admin role for a Firebase user.
// Run on a trusted machine with a service-account key (never ship it in the app):
//   GOOGLE_APPLICATION_CREDENTIALS=key.json node scripts/set-admin.mjs someone@example.com [--remove]
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const [email, flag] = process.argv.slice(2);
if (!email) {
  console.error('Usage: node scripts/set-admin.mjs <email> [--remove]');
  process.exit(1);
}
initializeApp({ credential: applicationDefault() });
const user = await getAuth().getUserByEmail(email);
await getAuth().setCustomUserClaims(user.uid, { ...(user.customClaims ?? {}), mathverseAdmin: flag !== '--remove' });
console.log(`${email}: admin ${flag === '--remove' ? 'removed' : 'granted'}. They must sign out and in again.`);
