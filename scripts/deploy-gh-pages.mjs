import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function run(cmd, args, cwd = process.cwd()) {
  execFileSync(cmd, args, { cwd, stdio: 'inherit' });
}

const skipBuild = process.argv.includes('--skip-build');
if (!skipBuild) {
  run(process.execPath, [path.resolve('scripts/validate-data.mjs')]);
  run(process.execPath, [path.resolve('node_modules/typescript/bin/tsc'), '-b']);
  run(process.execPath, [path.resolve('node_modules/vite/bin/vite.js'), 'build']);
}

const distDir = path.resolve(process.cwd(), 'dist');
if (!fs.existsSync(distDir)) {
  throw new Error('dist/ directory missing after build');
}

const remoteUrl = execFileSync('git', ['remote', 'get-url', 'origin'], {
  encoding: 'utf8',
}).trim();

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'schritte-gh-pages-'));
try {
  fs.cpSync(distDir, tmpDir, { recursive: true });
  fs.writeFileSync(path.join(tmpDir, '.nojekyll'), '');

  run('git', ['init', '-b', 'gh-pages'], tmpDir);
  run('git', ['config', 'user.name', 'kirillpokazhet-commits'], tmpDir);
  run(
    'git',
    ['config', 'user.email', '233722664+kirillpokazhet-commits@users.noreply.github.com'],
    tmpDir
  );
  run('git', ['add', '-A'], tmpDir);
  run('git', ['commit', '-m', 'Deploy PWA build to GitHub Pages'], tmpDir);
  run('git', ['push', '--force', remoteUrl, 'gh-pages:gh-pages'], tmpDir);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
