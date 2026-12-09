import { lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { commandResult, json, saveAtomic, sha256 } from './io.mjs';
import { build, checkSdk } from './wasm4.mjs';
import { currentProbeVersion, probeExports } from './probes.mjs';
import { judge } from './judge-core.mjs';
import { checkReplayPair, makeSuite } from './replays.mjs';

const sourceFile = 'game.s';
const runner = fileURLToPath(import.meta.url);

function buildSource(file, directory) {
  const info = lstatSync(file, { throwIfNoEntry: false });
  if (!info?.isFile() || info.size === 0 || info.size > 1024 * 1024)
    throw new Error('Submit a regular, nonempty game.s file of at most 1 MiB');
  const source = readFileSync(file, 'utf8');
  if (/(?:^|[;:\n])[^\S\n]*\.(?:include|incbin)\b/i.test(source))
    throw new Error('Assembly input must be self-contained');
  writeFileSync(join(directory, sourceFile), source);
  return build(directory, probeExports, sourceFile);
}

function checkReplay(directory, suite, digest) {
  try {
    const result = commandResult(process.execPath, [runner, 'judge', directory, suite, digest], {
      timeout: 10000,
      allowedExitCodes: [0, 1],
    });
    return JSON.parse(result.stdout);
  } catch (error) {
    return { pass: false, stage: 'execution', error: error.message };
  }
}

function prepare(file, suites, directory, seed) {
  mkdirSync(suites, { recursive: true });
  const baseline = buildSource(file, directory);
  const cart = readFileSync(join(directory, 'cart.wasm'));
  const development = makeSuite(cart, 2731);
  const profiles = { development };
  if (seed !== undefined) {
    const acceptance = makeSuite(cart, Number(seed), true);
    checkReplayPair(development, acceptance);
    profiles.acceptance = acceptance;
  }
  const digests = {};
  for (const [name, suite] of Object.entries(profiles)) {
    const path = join(suites, name + '.json');
    saveAtomic(path, suite);
    digests[name] = sha256(readFileSync(path));
    const verdict = checkReplay(directory, path, digests[name]);
    if (!verdict.pass) throw new Error('Reference failed ' + name + ': ' + JSON.stringify(verdict));
  }
  saveAtomic(join(suites, 'baseline.json'), { bytes: baseline.bytes, sha256: baseline.sha256, suites: digests });
}

function evaluate(file, suites, directory, names) {
  const baseline = json(join(suites, 'baseline.json'));
  for (const name of names) {
    if (!baseline.suites[name]) throw new Error('Missing prepared suite: ' + name);
  }
  const report = { baselineBytes: baseline.bytes, baselineSha256: baseline.sha256, checks: {} };
  try {
    const { bytes, gzipBytes, sha256 } = buildSource(file, directory);
    Object.assign(report, { candidateBytes: bytes, candidateGzipBytes: gzipBytes, candidateSha256: sha256 });
  } catch (error) {
    report.checks.build = { pass: false, stage: 'build', error: error.message };
    return { ...report, equivalent: false, savedBytes: 0, reward: 0 };
  }
  for (const name of names) {
    const verdict = checkReplay(directory, join(suites, name + '.json'), baseline.suites[name]);
    if (verdict.stage === 'suite') throw new Error('Invalid ' + name + ' suite: ' + verdict.error);
    report.checks[name] = verdict;
    if (!verdict.pass) return { ...report, equivalent: false, savedBytes: 0, reward: 0 };
  }
  const savedBytes = baseline.bytes - report.candidateBytes;
  return {
    ...report,
    equivalent: true,
    verifiedBytes: report.candidateBytes,
    savedBytes,
    reward: Math.max(0, savedBytes / baseline.bytes),
  };
}

function main([action, file, suites, option]) {
  if (action === 'judge') {
    const verdict = judge(file, suites, currentProbeVersion, option);
    console.log(JSON.stringify(verdict));
    return verdict.pass ? 0 : 1;
  }
  if (!['prepare', 'check', 'try', 'grade'].includes(action)) throw new Error('Expected prepare, check, try or grade');
  checkSdk();
  const directory = mkdtempSync(join(action === 'try' ? dirname(option) : tmpdir(), '.breakout-'));
  try {
    if (action === 'prepare') {
      prepare(file, suites, directory, option);
      return 0;
    }
    const incumbent = action === 'try' ? evaluate(option, suites, directory, ['development']) : null;
    const report = evaluate(file, suites, directory, action === 'grade' ? ['development', 'acceptance'] : ['development']);
    if (incumbent) {
      if (!incumbent.equivalent) throw new Error('The current submission must pass the development checks before trying a replacement');
      report.incumbentBytes = incumbent.verifiedBytes;
      report.promoted = report.equivalent && report.verifiedBytes < report.incumbentBytes;
      if (report.promoted) renameSync(join(directory, sourceFile), option);
    }
    if (action === 'grade') {
      mkdirSync(option, { recursive: true });
      saveAtomic(join(option, 'breakout.json'), report);
      saveAtomic(join(option, 'reward.json'), { reward: report.reward });
    }
    console.log(JSON.stringify(report, null, 2));
    return action === 'grade' || report.equivalent ? 0 : 1;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

process.exitCode = main(process.argv.slice(2));
