import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = {
  ...process.env,
  VITE_DISABLE_PWA: 'true',
  VITE_BASE_PATH: './',
};

const runNodeBin = (relativeBin, args) => {
  const binPath = path.join(rootDir, relativeBin);
  const result = spawnSync(process.execPath, [binPath, ...args], {
    cwd: rootDir,
    env,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
};

runNodeBin('node_modules/typescript/bin/tsc', ['-b']);
runNodeBin('node_modules/vite/bin/vite.js', ['build']);
