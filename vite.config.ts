import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com",
  "frame-src https://*.firebaseapp.com",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ');

/** Production only: content security policy, and a precache list baked into the service worker. */
function production(): Plugin {
  let outDir = 'dist';
  return {
    name: 'mathverse-production',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    transformIndexHtml(html) {
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
    },
    closeBundle() {
      const files: string[] = [];
      const walk = (d: string) => {
        for (const f of readdirSync(d)) {
          const p = join(d, f);
          if (statSync(p).isDirectory()) walk(p);
          else if (!/sw\.js$|\.map$|\.woff$|\.mp4$/.test(f)) files.push('./' + relative(outDir, p).split('\\').join('/'));
        }
      };
      walk(outDir);
      const sw = join(outDir, 'sw.js');
      const version = Date.now().toString(36);
      writeFileSync(sw, readFileSync(sw, 'utf8').replace("'__PRECACHE__'", JSON.stringify(files)).replace('__VERSION__', version));
    },
  };
}

export default defineConfig({
  plugins: [react(), production()],
  base: './',
  server: { port: 5320 },
  build: { chunkSizeWarningLimit: 900 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
} as never);
