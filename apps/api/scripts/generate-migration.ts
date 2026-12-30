import { execFileSync } from 'node:child_process';

const MIGRATIONS_DIRECTORY = 'src/database/migrations';
const NAME_PATTERN = /^[a-z][a-z0-9-]*$/;

const name = process.argv[2];

if (!name || !NAME_PATTERN.test(name)) {
  console.error('Usage: pnpm db:generate <kebab-case-name>');
  process.exit(1);
}

try {
  runPnpm('build');
  runPnpm('typeorm', 'migration:generate', '--pretty', `${MIGRATIONS_DIRECTORY}/${name}`);
  runPnpm('exec', 'eslint', '--fix', MIGRATIONS_DIRECTORY);
  runPnpm('--workspace-root', 'exec', 'prettier', '--write', `apps/api/${MIGRATIONS_DIRECTORY}`);
} catch {
  process.exit(1);
}

function runPnpm(...args: string[]): void {
  execFileSync('pnpm', args, { stdio: 'inherit' });
}
