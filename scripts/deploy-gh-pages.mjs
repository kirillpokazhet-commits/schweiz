import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function run(cmd, args, cwd = process.cwd()) {
  execFileSync(cmd, args, { cwd, stdio: 'inherit' });
}

function readGitConfig(key, fallback) {
  try {
    const value = execFileSync('git', ['config', key], { encoding: 'utf8' }).trim();
    return value || fallback;
  } catch {
    return fallback;
  }
}

const skipBuild = process.argv.includes('--skip-build');
const allowDirty = process.argv.includes('--allow-dirty');

if (!allowDirty) {
  const status = execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim();
  if (status) {
    throw new Error(
      'Working tree has uncommitted changes. Commit them first or re-run with --allow-dirty.'
    );
  }
}

if (!skipBuild) {
  run(process.execPath, [path.resolve('scripts/validate-data.mjs')]);
  run(process.execPath, [path.resolve('node_modules/typescript/bin/tsc'), '--noEmit']);
  run(process.execPath, [path.resolve('node_modules/vite/bin/vite.js'), 'build']);
  run(process.execPath, [path.resolve('scripts/verify-app.mjs')]);
}

const distDir = path.resolve(process.cwd(), 'dist');
if (!fs.existsSync(distDir)) {
  throw new Error('dist/ directory missing after build');
}

const remoteUrl = execFileSync('git', ['remote', 'get-url', 'origin'], {
  encoding: 'utf8',
}).trim();
const gitUserName = readGitConfig('user.name', 'GitHub Pages Deploy');
const gitUserEmail = readGitConfig('user.email', 'deploy@users.noreply.github.com');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'schritte-gh-pages-'));
try {
  fs.cpSync(distDir, tmpDir, { recursive: true });
  const nojekyllPath = path.join(tmpDir, '.nojekyll');
  if (!fs.existsSync(nojekyllPath)) {
    fs.writeFileSync(nojekyllPath, '');
  }

  run('git', ['init', '-b', 'gh-pages'], tmpDir);
  run('git', ['config', 'user.name', gitUserName], tmpDir);
  run('git', ['config', 'user.email', gitUserEmail], tmpDir);
  run('git', ['add', '-A'], tmpDir);
  run('git', ['commit', '-m', 'Deploy PWA build to GitHub Pages'], tmpDir);
  run('git', ['push', '--force', remoteUrl, 'gh-pages:gh-pages'], tmpDir);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
