import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { json } from '../tasks/breakout/src/io.mjs';

const workspace = fileURLToPath(new URL('../', import.meta.url));
const breakout = join(workspace, 'tasks/breakout');
const platform = { darwin: 'macos', linux: 'linux' }[process.platform];
const arch = { arm64: 'arm64', x64: 'x86_64' }[process.arch];
const cachedSdk = join(workspace, '.tools', 'wasi-sdk-25.0-' + arch + '-' + platform);

test('the standalone Harbor verifier grades a submission by correctness and raw size', (t) => {
  const scratch = mkdtempSync(join(tmpdir(), 'tinygamegym-harbor-'));
  t.after(() => rmSync(scratch, { recursive: true, force: true }));
  execFileSync(process.execPath, [join(breakout, 'src/sync.mjs'), '--check']);

  const task = join(scratch, 'breakout');
  cpSync(breakout, task, { recursive: true });
  const runner = join(task, 'tests/runner.mjs');
  const suites = join(scratch, 'suites');
  const reference = join(task, 'tests/reference.s');
  const submission = join(scratch, 'game.s');
  const run = (...args) => execFileSync(process.execPath, [runner, ...args], {
    cwd: scratch,
    env: {
      ...process.env,
      WASI_SDK_PATH: process.env.WASI_SDK_PATH ?? (existsSync(cachedSdk) ? cachedSdk : '/opt/wasi-sdk'),
    },
  });
  run('prepare', reference, suites, '2718281829');
  const grade = (name) => {
    const logs = join(scratch, name);
    run('grade', submission, suites, logs);
    const result = json(join(logs, 'breakout.json'));
    assert.deepEqual(json(join(logs, 'reward.json')), { reward: result.reward });
    return result;
  };

  assert.equal(grade('missing').checks.build.pass, false);
  copyFileSync(reference, submission);
  const baseline = grade('baseline');
  assert.equal(baseline.equivalent, true);
  assert.equal(baseline.reward, 0);

  execFileSync('bash', [join(task, 'solution/solve.sh'), scratch]);
  const optimized = grade('optimized');
  assert.equal(optimized.equivalent, true);
  assert.equal(optimized.verifiedBytes, optimized.candidateBytes);
  assert.equal(optimized.checks.acceptance.hostResetCases, 4);
  assert.ok(optimized.savedBytes > 0);
  assert.equal(optimized.reward, optimized.savedBytes / optimized.baselineBytes);

  const candidate = join(scratch, 'trial.s');
  copyFileSync(submission, candidate);
  copyFileSync(reference, submission);
  const promoted = JSON.parse(run('try', candidate, suites, submission));
  assert.equal(promoted.promoted, true);
  assert.equal(promoted.incumbentBytes, optimized.baselineBytes);
  assert.deepEqual(readFileSync(submission), readFileSync(candidate));
  assert.equal(JSON.parse(run('try', candidate, suites, submission)).promoted, false);
  assert.equal(JSON.parse(run('try', reference, suites, submission)).promoted, false);
  assert.deepEqual(readFileSync(submission), readFileSync(candidate));

  const source = readFileSync(reference, 'utf8');
  const broken = source.replace('i32.const\t1056297', 'i32.const\t1056298');
  writeFileSync(candidate, broken);
  assert.throws(() => run('try', candidate, suites, submission), error => {
    const report = JSON.parse(error.stdout);
    return error.status === 1 && report.promoted === false && report.checks.development.stage === 'replay';
  });
  assert.notEqual(readFileSync(submission, 'utf8'), broken);
  writeFileSync(submission, broken);
  const regression = grade('regression');
  assert.equal(regression.equivalent, false);
  assert.equal(regression.verifiedBytes, undefined);
  assert.equal(regression.checks.development.stage, 'replay');
  assert.equal(regression.reward, 0);
});
