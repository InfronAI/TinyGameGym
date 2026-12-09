import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';

export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
export const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const save = (path, obj) => writeFileSync(path, JSON.stringify(obj, null, 2) + '\n');

export function saveAtomic(path, value) {
  const temp = mkdtempSync(join(dirname(path), '.receipt-'));
  try {
    const file = join(temp, 'result.json');
    save(file, value);
    renameSync(file, path);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

export function commandResult(program, args, { allowedExitCodes = [0], ...options } = {}) {
  const result = spawnSync(program, args, {
    encoding: 'utf8',
    timeout: 30000,
    killSignal: 'SIGKILL',
    maxBuffer: 1024 * 1024,
    ...options,
  });
  if (result.error || !allowedExitCodes.includes(result.status)) {
    throw new Error(
      (
        result.error?.message ||
        result.stderr ||
        result.stdout ||
        'process exited ' + result.status
      ).slice(0, 3000),
    );
  }
  return result;
}

export function command(program, args, options) {
  return commandResult(program, args, options).stdout;
}

