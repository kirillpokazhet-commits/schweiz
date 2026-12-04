import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Serves root `data/` directory in dev mode and copies it to `dist/data/` on build,
 * keeping `data/lessons/*.json` as a single canonical source in the project root.
 */
function serveAndCopyDataDir(): Plugin {
  const rootDataDir = path.resolve(__dirname, 'data');

  return {
    name: 'serve-and-copy-data-dir',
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
    closeBundle() {
      const distDataDir = path.resolve(__dirname, 'dist', 'data');
      if (fs.existsSync(rootDataDir)) {
        fs.cpSync(rootDataDir, distDataDir, { recursive: true });
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), serveAndCopyDataDir()],
});
