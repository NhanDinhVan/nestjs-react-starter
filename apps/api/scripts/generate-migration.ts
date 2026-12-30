// Usage: pnpm db:generate <name>, e.g. pnpm db:generate add-user-name
import { execFileSync } from 'node:child_process';

const name = process.argv[2];
if (!name || !/^[a-z][a-z0-9-]*$/.test(name)) {
  console.error('Usage: pnpm db:generate <kebab-case-name>');
  process.exit(1);
}

const run = (...args: string[]) => execFileSync('pnpm', args, { stdio: 'inherit' });
const migrations = 'src/database/migrations';

try {
  run('build');
  run('typeorm', 'migration:generate', '--pretty', `${migrations}/${name}`);
  run('exec', 'eslint', '--fix', migrations);
  run('--workspace-root', 'exec', 'prettier', '--write', `apps/api/${migrations}`);
} catch {
  // The failing command has already printed its own error.
  process.exit(1);
}
