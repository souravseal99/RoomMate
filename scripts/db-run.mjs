import { spawnSync } from 'node:child_process';

const scriptName = process.argv[2];
const forceLocal = process.env.DB_RUN_LOCAL === '1' || process.argv.includes('--local');
const extraArgs = process.argv.slice(3).filter((arg) => arg !== '--local');

if (!scriptName) {
  console.error('Usage: node scripts/db-run.mjs <roommate-server script> [--local]');
  process.exit(1);
}

function isDockerServerRunning() {
  if (forceLocal) return false;
  const check = spawnSync('docker', ['compose', 'ps', '--status', 'running', '--services'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  if (check.status !== 0 || !check.stdout) return false;
  return check.stdout
    .split('\n')
    .map((line) => line.trim())
    .includes('server');
}

const useDocker = isDockerServerRunning();
const cmd = useDocker ? 'docker' : 'pnpm';
const args = useDocker
  ? ['compose', 'exec', 'server', 'pnpm', 'run', scriptName, ...extraArgs]
  : ['--filter', 'roommate-server', 'run', scriptName, ...extraArgs];

const result = spawnSync(cmd, args, { stdio: 'inherit' });
process.exit(result.status ?? 1);
