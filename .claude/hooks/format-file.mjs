// Runs after Claude Code edits a file, and formats that file with the Prettier of this repository.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { json } from 'node:stream/consumers';
import { join, sep } from 'node:path';

const root = join(import.meta.dirname, '../..');
const prettier = join(root, 'node_modules/prettier/bin/prettier.cjs');

const { tool_input: input } = await json(process.stdin);
const file = input?.file_path;

if (file?.startsWith(root + sep) && existsSync(file) && existsSync(prettier)) {
  spawnSync(process.execPath, [prettier, '--write', '--ignore-unknown', file], { cwd: root });
}
