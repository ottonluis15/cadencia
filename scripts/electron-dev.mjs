import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const devPort = 5173;
const devUrl = `http://localhost:${devPort}`;

const viteBin = path.join(rootDir, 'node_modules/vite/bin/vite.js');
const electronCli = path.join(rootDir, 'node_modules/electron/cli.js');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Wait for Vite to finish booting.
    }
    await sleep(300);
  }
  throw new Error(`Servidor Vite não respondeu em ${url}.`);
}

const vite = spawn(process.execPath, [viteBin, '--port', String(devPort), '--strictPort'], {
  cwd: rootDir,
  env: { ...process.env, VITE_DISABLE_PWA: 'true' },
  stdio: 'inherit',
});

let electron;

const shutdown = (code = 0) => {
  if (electron && !electron.killed) electron.kill();
  if (!vite.killed) vite.kill();
  process.exit(code);
};

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

try {
  await waitForServer(devUrl);
  const electronEnv = { ...process.env, ELECTRON_DEV_URL: devUrl };
  delete electronEnv.ELECTRON_RUN_AS_NODE;
  electron = spawn(process.execPath, [electronCli, '.'], {
    cwd: rootDir,
    env: electronEnv,
    stdio: 'inherit',
  });
  electron.on('close', (code) => shutdown(code ?? 0));
} catch (error) {
  console.error(error);
  shutdown(1);
}
