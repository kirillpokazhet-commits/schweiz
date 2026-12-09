import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'node:fs';
import path from 'node:path';

function walkFiles(dir: string, baseDir = dir): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, baseDir));
    } else if (entry.isFile() && !entry.name.endsWith('.schema.json')) {
      results.push(path.relative(baseDir, full).replace(/\\/g, '/'));
    }
  }
  return results;
}

/**
 * Serves root `data/` in dev mode and emits lesson JSONs into `dist/data/` during
 * generateBundle so Workbox automatically precaches them with content revisions.
 */
function serveAndEmitDataDir(): Plugin {
  const rootDataDir = path.resolve(__dirname, 'data');

  return {
    name: 'serve-and-emit-data-dir',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = req.url?.split('?')[0] ?? '';
        const match = rawUrl.match(/\/data\/(.+)$/);
        if (!match) {
          next();
          return;
        }
        const safeRel = path.normalize(match[1]).replace(/^(\.\.(\/|\\|$))+/, '');
        const target = path.join(rootDataDir, safeRel);
        if (!target.startsWith(rootDataDir) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
          next();
          return;
        }
        if (target.endsWith('.json')) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
        }
        fs.createReadStream(target).pipe(res);
      });
    },
    generateBundle() {
      for (const rel of walkFiles(rootDataDir)) {
        const source = fs.readFileSync(path.join(rootDataDir, rel));
        this.emitFile({
          type: 'asset',
          fileName: `data/${rel}`,
          source,
        });
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [
    react(),
    serveAndEmitDataDir(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeManifestIcons: false,
      manifestFilename: 'manifest.webmanifest',
      manifest: {
        name: 'Schritte PLUS NEU A1 (Schweiz)',
        short_name: 'Schritte Plus',
        description:
          'Мобильный тренажёр по учебнику Schritte PLUS NEU A1 (Schweiz): понятная теория, практика и слова.',
        lang: 'ru',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFFFFF',
        theme_color: '#FFFFFF',
        icons: [
          {
            src: './icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: './icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: './icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: './icons/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,webp,woff2,ico,json}'],
        globIgnores: ['release-notes.json'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            urlPattern: /\/audio\/.+\.mp3$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'audio-katja-v1',
              rangeRequests: true,
              expiration: {
                maxEntries: 4000,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
});
