import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readdir, readFile, rename, rmdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { clearLiveClaude, liveClaude } from './live-claude.mjs';
import { canPlay, playError, playerPage, verifiedCart } from './play.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = new Map([
  ['/app.js', 'text/javascript'], ['/catalog.js', 'text/javascript'], ['/style.css', 'text/css'],
  ['/favicon.ico', 'image/x-icon'], ['/favicon.png', 'image/png'], ['/apple-touch-icon.png', 'image/png'],
]);
const diff = promisify(execFile);
const routes = new Set(['/', '/tasks', '/leaderboard']);
const logs = ['agent/oracle.txt', 'verifier/test-stdout.txt', 'verifier/test-stderr.txt', 'trial.log'];
const trashName = '.trash';

async function directories(path) {
  try {
    return (await readdir(path, { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

// Only expose expected files under genuine directories. Harbor output may contain symlinks.
async function localInfo(base, path, limit = 2_000_000) {
  try {
    const segments = path.split('/');
    let current = base;
    for (const [index, segment] of segments.entries()) {
      current = join(current, segment);
      const info = await lstat(current);
      if (index < segments.length - 1) {
        if (!info.isDirectory()) return null;
      } else return info.isFile() && info.size <= limit ? { current, info } : null;
    }
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
    throw error;
  }
}

async function localFile(base, path, limit) {
  const entry = await localInfo(base, path, limit);
  if (!entry) return null;
  try { return await readFile(entry.current, 'utf8'); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

async function json(base, path, limit) {
  const content = await localFile(base, path, limit);
  if (!content) return null;
  try { return JSON.parse(content); } catch { return null; }
}

async function trialResult(base, job) {
  const result = await json(base, 'result.json');
  if (result?.task_name) return result;
  const config = await json(base, 'config.json');
  if (!config?.task || !config?.agent) return null;
  const task = config.task.name || basename(config.task.path ?? '');
  if (!task) return null;
  const tasks = join(root, 'tasks');
  const definition = (await directories(tasks)).includes(task)
    ? await localFile(join(tasks, task), 'task.toml') : null;
  const taskName = definition?.match(/^\[task\][ \t]*\r?\n([^\[]*)/m)?.[1]
    .match(/^name\s*=\s*["']([^"']+)["']/m)?.[1] ?? task;
  const aggregate = await json(job, 'result.json');
  return { task_name: taskName, config, started_at: aggregate?.started_at, finished_at: null };
}

async function index() {
  const jobs = join(root, 'jobs');
  const records = await Promise.all((await directories(jobs)).filter(job => job !== trashName).map(async job => {
    const path = join(jobs, job);
    return Promise.all((await directories(path)).map(async trial => {
      const base = join(path, trial);
      const result = await trialResult(base, path);
      if (!result?.task_name) return null;
      const report = await json(path, trial + '/verifier/breakout.json');
      const reward = result.reward_valid === false ? null : result.verifier_result?.rewards?.reward ?? null;
      return {
        job, trial, task: result.task_name, agent: result.agent_info?.name ?? result.config?.agent?.name ?? '未知',
        model: result.config?.agent?.model_name || result.agent_info?.model_info?.name || null,
        status: /timeout/i.test(result.exception_info?.exception_type ?? '') ? 'timeout'
          : result.exception_info ? 'error' : result.finished_at ? 'done' : 'running',
        started: result.started_at, finished: result.finished_at, reward,
        size: report?.verifiedBytes ?? null, saved: report?.savedBytes ?? null,
      };
    }));
  }));
  return records.flat().filter(Boolean).sort((a, b) => (b.started ?? '').localeCompare(a.started ?? ''));
}

async function trialDirectory(job, trial) {
  const jobs = join(root, 'jobs');
  if (job === trashName || !(await directories(jobs)).includes(job) || !(await directories(join(jobs, job))).includes(trial)) return null;
  return join(jobs, job, trial);
}

async function archiveTrial(base, job, trial) {
  const trash = join(root, 'jobs', trashName);
  await mkdir(trash, { recursive: true });
  if (!(await lstat(trash)).isDirectory()) throw new Error('Trash is not a directory');
  const destination = await mkdtemp(join(trash, job + '-'));
  try {
    await rename(base, join(destination, trial));
  } catch (error) {
    await rmdir(destination);
    throw error;
  }
}

async function detail(base, result, live) {
  const report = await json(base, 'verifier/breakout.json');
  const trajectory = await json(base, 'agent/trajectory.json', 25_000_000);
  const entries = await Promise.all(logs.map(async path => ({ path, text: await localFile(base, path) })));
  const candidate = await localFile(base, 'artifacts/app/game.s');
  const task = result.task_name.split('/').at(-1);
  let patch = null;
  if (candidate !== null && (await directories(join(root, 'tasks'))).includes(task)
    && await localFile(join(root, 'tasks', task), 'environment/game.s') !== null) {
    try {
      patch = (await diff('diff', ['-u', '-L', '当前任务基线', '-L', '提交文件', join(root, 'tasks', task, 'environment/game.s'), join(base, 'artifacts/app/game.s')])).stdout;
    } catch (error) {
      if (error.code !== 1) throw error;
      patch = error.stdout;
    }
  }
  const steps = Array.isArray(trajectory?.steps) ? trajectory.steps.map(step => ({
    id: step.step_id, timestamp: step.timestamp, source: step.source, message: step.message,
    calls: (step.tool_calls ?? []).map(call => ({
      id: call.tool_call_id, name: call.function_name, args: call.arguments,
    })),
    results: (step.observation?.results ?? []).map(result => ({
      call: result.source_call_id, content: result.content, error: result.extra?.tool_result_metadata?.is_error,
    })),
  })) : live?.steps ?? [];
  return { report, logs: entries.filter(entry => entry.text !== null), patch, steps,
    playable: canPlay(result, report, candidate),
    liveTrajectory: !trajectory && Boolean(live) && !result.finished_at,
    exception: result.exception_info?.exception_message ?? result.exception_info?.exception_type ?? null,
    phases: Object.fromEntries(['environment_setup', 'agent_setup', 'agent_execution', 'verifier'].map(key => [key, result[key]])) };
}

async function detailTag(base, result, liveVersion) {
  const tracked = ['verifier/breakout.json', 'agent/trajectory.json', 'artifacts/app/game.s', ...logs];
  const task = result.task_name.split('/').at(-1);
  const baseline = (await directories(join(root, 'tasks'))).includes(task)
    ? localInfo(join(root, 'tasks', task), 'environment/game.s') : null;
  const entries = await Promise.all([baseline, ...tracked.map(path => localInfo(base, path, 25_000_000))]);
  const versions = entries.map(entry => entry && [entry.info.ino, entry.info.size, entry.info.mtimeMs, entry.info.ctimeMs]);
  return '"' + createHash('sha256').update(JSON.stringify([result, versions, liveVersion])).digest('hex') + '"';
}

async function tasks() {
  return (await Promise.all((await directories(join(root, 'tasks'))).map(async id => {
    const base = join(root, 'tasks', id);
    const instruction = await localFile(base, 'instruction.md');
    const config = await localFile(base, 'task.toml');
    return instruction && config ? { id, instruction, config } : null;
  }))).filter(Boolean);
}

const server = createServer(async (req, res) => {
  function send(status, content, type = 'application/json') {
    res.writeHead(status, { 'Content-Type': type.startsWith('image/') ? type : type + '; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
    res.end(content);
  }
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'DELETE' && url.pathname === '/api/run') {
      const port = server.address().port;
      const hosts = ['127.0.0.1:' + port, 'localhost:' + port];
      if (!hosts.includes(req.headers.host) || req.headers.origin !== 'http://' + req.headers.host)
        return send(403, '{"error":"请在本机 Web UI 中删除运行"}');
      const job = url.searchParams.get('job');
      const trial = url.searchParams.get('trial');
      const base = await trialDirectory(job, trial);
      const result = base && await json(base, 'result.json');
      if (!result?.task_name) return send(404, '{"error":"未找到记录"}');
      if (!result.finished_at) return send(409, '{"error":"运行尚未结束，暂时无法删除"}');
      await archiveTrial(base, job, trial);
      clearLiveClaude(base);
      return send(200, '{"ok":true}');
    }
    if (req.method !== 'GET') return send(405, '{"error":"不支持此请求方法"}');
    if (routes.has(url.pathname)) return send(200, await readFile(new URL('index.html', import.meta.url)), 'text/html');
    if (files.has(url.pathname)) return send(200, await readFile(new URL('.' + url.pathname, import.meta.url)), files.get(url.pathname));
    if (url.pathname === '/api/runs') return send(200, JSON.stringify(await index()));
    if (url.pathname === '/api/tasks') return send(200, JSON.stringify(await tasks()));
    if (url.pathname === '/play') {
      res.setHeader('Content-Security-Policy', "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'unsafe-inline'; font-src data:; img-src data:");
      const base = await trialDirectory(url.searchParams.get('job'), url.searchParams.get('trial'));
      const result = base && await json(base, 'result.json');
      const report = base && await json(base, 'verifier/breakout.json');
      const candidate = base && await localFile(base, 'artifacts/app/game.s', 1024 * 1024);
      if (!canPlay(result, report, candidate)) return send(404, playError('这条运行没有通过验收的 Breakout 提交。'), 'text/html');
      try {
        return send(200, await playerPage(await verifiedCart(candidate, report)), 'text/html');
      } catch (error) {
        return send(503, playError(error.message), 'text/html');
      }
    }
    if (url.pathname === '/api/run') {
      const job = url.searchParams.get('job');
      const trial = url.searchParams.get('trial');
      const base = await trialDirectory(job, trial);
      const result = base && await trialResult(base, join(root, 'jobs', job));
      if (result) {
        const saved = await localInfo(base, 'agent/trajectory.json', 25_000_000);
        if (saved && result.finished_at) clearLiveClaude(base);
        const live = saved && result.finished_at ? null : await liveClaude(base, trial, result);
        const tag = await detailTag(base, result, live?.version);
        res.setHeader('ETag', tag);
        if (req.headers['if-none-match'] === tag) {
          res.writeHead(304);
          return res.end();
        }
        return send(200, JSON.stringify(await detail(base, result, live)));
      }
    }
    send(404, '{"error":"未找到记录"}');
  } catch (error) {
    console.error(error);
    send(500, '{"error":"无法读取本地记录"}');
  }
});

const port = Number(process.env.PORT ?? 8770);
server.listen(port, '127.0.0.1', () => console.log('TinyGameGym · http://127.0.0.1:' + server.address().port));
