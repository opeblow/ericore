import { readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const roots = ['apps', 'packages', 'services'];

async function* files(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) yield* files(fullPath);
    else if (entry.isFile() && entry.name.endsWith('.js')) yield fullPath;
  }
}

let failed = false;
for (const directory of roots) {
  for await (const path of files(join(root, directory))) {
    const result = spawnSync(process.execPath, ['--check', path], { encoding: 'utf8' });
    if (result.status !== 0) {
      failed = true;
      process.stderr.write(`${path}\n${result.stderr || result.stdout}`);
    }
  }
}
if (failed) process.exitCode = 1;
else process.stdout.write('JavaScript syntax checks passed.\n');
