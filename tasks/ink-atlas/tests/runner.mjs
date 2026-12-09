import { spawnSync } from 'node:child_process';
import {
  chmodSync, chownSync, lstatSync, mkdirSync, mkdtempSync, readFileSync,
  renameSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { WASI } from 'node:wasi';

const here = process.env.TINYGYM_SUITE_DIR ?? dirname(fileURLToPath(import.meta.url));
const self = fileURLToPath(import.meta.url);
const candidateLimit = 2 * 1024 * 1024;
const maxOutput = 2_000_000;

function output(value) {
  console.log(JSON.stringify(value));
}

function sandboxUser() {
  return process.env.TINYGYM_VERIFIER === '1' && process.getuid() === 0
    ? { uid: 65534, gid: 65534 } : {};
}

function invoke(command, args, options) {
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: maxOutput, ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const error = result.stderr?.trim().split('\n').slice(0, 3).join('\n').slice(0, 600);
    throw new Error(error || (result.signal ? 'terminated by ' + result.signal : 'exit status ' + result.status));
  }
  return result.stdout;
}

function loadSource(path) {
  const file = lstatSync(path);
  if (!file.isFile() || file.size === 0 || file.size > candidateLimit) throw new Error('invalid assembly file');
  const source = readFileSync(path);
  if (/\.(?:include|incbin)\b/i.test(source.toString())) {
    throw new Error('external assembler files are disallowed');
  }
  return source;
}

function build(path, work) {
  const source = loadSource(path);
  const assembly = join(work, 'candidate.s');
  const wasm = join(work, 'game.wasm');
  writeFileSync(assembly, source);
  const compiler = join(process.env.WASI_SDK_PATH ?? '/opt/wasi-sdk', 'bin', 'clang++');
  invoke(compiler, ['-x', 'assembler', '-Wa,--no-type-check', assembly, '-Wl,--strip-all', '-Wl,-z,stack-size=1048576', '-o', wasm], {
    cwd: work, timeout: 20_000, ...sandboxUser(),
  });
  return { source, wasm, bytes: statSync(wasm).size };
}

function runModule(path) {
  const wasi = new WASI({ version: 'preview1', args: ['game'], env: {}, preopens: {}, returnOnExit: true });
  const module = new WebAssembly.Module(readFileSync(path));
  const imports = WebAssembly.Module.imports(module);
  if (imports.some(({ module, kind }) => module !== 'wasi_snapshot_preview1' || kind !== 'function')) {
    throw new Error('only WASI Preview 1 function imports are allowed');
  }
  const instance = new WebAssembly.Instance(module, wasi.getImportObject());
  process.exitCode = wasi.start(instance);
}

function check(wasm, cases, work) {
  const report = { passed: 0, total: cases.length, failures: [] };
  for (const fixture of cases) {
    try {
      const stdout = invoke(process.execPath, ['--no-warnings', self, 'run-wasi', wasm], {
        input: JSON.stringify(fixture.input), cwd: work, timeout: 6_000, ...sandboxUser(),
      });
      if (!stdout.endsWith('\n')) throw new Error('stdout must end with a newline');
      if (!isDeepStrictEqual(JSON.parse(stdout), fixture.expected)) throw new Error('unexpected JSON output');
      report.passed++;
    } catch (error) {
      report.failures.push({ case: fixture.name, error: error.message.slice(0, 200) });
    }
  }
  return report;
}

function evaluate(candidatePath, manifestPath) {
  const fixtures = JSON.parse(readFileSync(manifestPath));
  const work = mkdtempSync(join(tmpdir(), 'tinygamegym-'));
  try {
    const { uid, gid } = sandboxUser();
    if (uid !== undefined) chownSync(work, uid, gid);
    const { wasm, bytes, source } = build(candidatePath, work);
    return { ...check(wasm, fixtures, work), bytes, source };
  } catch (error) {
    return { passed: 0, total: fixtures.length, failures: [{ error: error.message }], bytes: null };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function promote(candidate, report) {
  if (report.passed !== report.total || !report.total) return { promoted: false, incumbentBytes: null };
  const target = '/app/game.s';
  const incumbent = evaluate(target, join(here, 'cases.json'));
  const better = incumbent.passed === incumbent.total && report.bytes < incumbent.bytes;
  if (better) {
    const directory = mkdtempSync(join(dirname(target), '.promote-'));
    try {
      const replacement = join(directory, basename(target));
      writeFileSync(replacement, candidate);
      renameSync(replacement, target);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
  return { promoted: better, incumbentBytes: incumbent.bytes };
}

function main() {
  const [mode, source = '/app/game.s', logDir = '/logs/verifier', suite = join(here, 'cases.json')] = process.argv.slice(2);
  if (mode === 'run-wasi') {
    runModule(source);
    return;
  }
  if (mode === 'build-run') {
    const work = mkdtempSync(join(tmpdir(), 'tinygamegym-'));
    try {
      const { wasm } = build(source, work);
      runModule(wasm);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
    return;
  }
  if (!['check', 'try', 'grade'].includes(mode)) throw new Error('expected check, try, or grade');
  if (mode === 'grade') {
    mkdirSync(logDir, { recursive: true });
    if (sandboxUser().uid) chmodSync(logDir, 0o700);
  }
  const { source: candidate, ...report } = evaluate(source, suite);
  if (mode === 'try') {
    Object.assign(report, promote(candidate, report));
  }
  if (mode === 'grade') {
    const { baselineBytes } = JSON.parse(readFileSync(join(here, 'baseline.json')));
    const valid = report.total > 0 && report.passed === report.total;
    const reward = valid ? Math.max(0, (baselineBytes - report.bytes) / baselineBytes) : 0;
    const result = { ...report, baselineBytes, verifiedBytes: valid ? report.bytes : null, reward };
    writeFileSync(join(logDir, 'checks.json'), JSON.stringify(result) + '\n');
    writeFileSync(join(logDir, 'reward.txt'), String(reward) + '\n');
    output(result);
  } else {
    output(report);
    process.exitCode = report.passed === report.total ? 0 : 1;
  }
}

main();
