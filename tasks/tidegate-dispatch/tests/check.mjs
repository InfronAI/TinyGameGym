import { readFileSync, mkdirSync, chmodSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { resolve, join } from 'node:path';

const cases = JSON.parse(readFileSync(new URL('cases.json', import.meta.url), 'utf8'));
const app = resolve(process.env.APP_DIR ?? '/app');
const logs = process.env.VERIFIER_LOGS ?? '/logs/verifier';
const isolated = process.env.TINYGYM_VERIFIER_CONTAINER === '1';
const limits = isolated ? { uid: 65534, gid: 65534 } : {};
const report = { passed: 0, total: cases.length, failures: [] };
mkdirSync(logs, { recursive: true });
if (isolated) chmodSync(logs, 0o700);

for (const fixture of cases) {
  const result = spawnSync(process.execPath, [join(app, 'game.mjs')], {
    cwd: app, input: JSON.stringify(fixture.input), encoding: 'utf8', timeout: 6000, maxBuffer: 2_000_000, ...limits,
  });
  try {
    if (result.error || result.status !== 0) throw Error('program did not complete successfully');
    if (!isDeepStrictEqual(JSON.parse(result.stdout), fixture.expected)) throw Error('unexpected output');
    report.passed++;
  } catch (error) {
    report.failures.push({ case: fixture.name, error: error.message.slice(0, 250) });
  }
}

writeFileSync(join(logs, 'checks.json'), JSON.stringify(report) + '\n');
writeFileSync(join(logs, 'reward.txt'), cases.length && report.passed === report.total ? '1\n' : '0\n');
console.log(JSON.stringify(report));
