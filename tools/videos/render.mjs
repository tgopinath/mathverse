/**
 * Renders the MathVerse learning videos into public/videos/ (MP4 H.264 + AAC, poster JPEG, WebVTT captions).
 * Uses an installed Google Chrome through playwright-core:  node tools/videos/render.mjs [id...]
 * Set CHROME=/path/to/chrome and PLAYWRIGHT_CORE=/path/to/playwright-core if needed.
 */
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const out = join(root, 'public', 'videos');
mkdirSync(out, { recursive: true });
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? 'playwright-core');
const { VIDEOS } = await import('./scenes.js');
const { fixMp4 } = await import('./fixmp4.mjs');

const font = join(root, 'node_modules/@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2');
const server = createServer((req, res) => {
  const p = req.url === '/font.woff2' ? font : join(here, req.url === '/' ? 'render.html' : req.url.slice(1));
  let body;
  try { body = readFileSync(p); } catch { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'font/woff2' });
  res.end(body);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`http://localhost:${port}/`);
await page.waitForFunction(() => window.ready === true);
const mime = await page.evaluate(() => ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported(m)));
if (!mime) throw new Error('This Chrome cannot record MP4');
console.log('recording as', mime);

const vtt = (cues) => 'WEBVTT\n\n' + cues.map(([a, b, s], i) => `${i + 1}\n${ts(a)} --> ${ts(b)}\n${s}\n`).join('\n');
const ts = (s) => `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}.000`;

const want = process.argv.slice(2).filter((a) => a !== '--fix-only');
if (process.argv.includes('--fix-only')) {
  for (const v of VIDEOS) { const p = join(out, `${v.id}.mp4`); const f = fixMp4(readFileSync(p)); writeFileSync(p, f.buf); console.log(v.id, f.seconds); }
  process.exit(0);
}
for (const v of VIDEOS.filter((x) => !want.length || want.includes(x.id))) {
  const b64 = await page.evaluate(([id, m]) => window.renderVideo(id, m), [v.id, mime]);
  const fixed = fixMp4(Buffer.from(b64, 'base64'));
  if (Math.abs(fixed.seconds - v.dur) > 1.5) throw new Error(`${v.id}: recorded ${fixed.seconds}s, expected ${v.dur}s`);
  writeFileSync(join(out, `${v.id}.mp4`), fixed.buf);
  const jpg = await page.evaluate(([id, t]) => window.poster(id, t), [v.id, v.dur * 0.6]);
  writeFileSync(join(out, `${v.id}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
  writeFileSync(join(out, `${v.id}.en.vtt`), vtt(v.cues));
  console.log('rendered', v.id);
}
// Catalogue the app reads (titles, captions as text for read-aloud).
writeFileSync(join(root, 'src', 'data', 'videos.json'), '[\n' + VIDEOS.map(({ id, title, blurb, world, dur, cues }) => '  ' + JSON.stringify({ id, title, blurb, world, dur, cues })).join(',\n') + '\n]\n');
await browser.close();
server.close();
