import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const streams = new Map();
const chunkSize = 4 * 1024 * 1024;

const readChunk = `
file=/logs/agent/claude-code.txt
set -- "$1" "$2" "$(stat -c %i "$file")" "$(stat -c %s "$file")"
printf '%s %s\\n' "$3" "$4"
offset=$2
if [ "$1" != "$3" ] || [ "$4" -lt "$offset" ]; then offset=0; fi
tail -c "+$((offset + 1))" "$file" | head -c ${chunkSize}
`;

function step(state, source, timestamp) {
  const entry = { id: state.steps.length + 1, source, timestamp, message: '', calls: [], results: [] };
  state.steps.push(entry);
  return entry;
}

function consume(state, line) {
  let event;
  try { event = JSON.parse(line); } catch { return false; }
  if (event.type !== 'assistant' && event.type !== 'user') return false;
  const message = event.message;
  const blocks = Array.isArray(message?.content) ? message.content : [];
  let entry = state.messages.get(message?.id);
  let changed = false;
  const timestamp = event.timestamp ?? message?.timestamp;
  for (const block of blocks) {
    if (block.type === 'tool_result') {
      const owner = state.calls.get(block.tool_use_id) ?? step(state, 'tool', timestamp);
      owner.results.push({ call: block.tool_use_id, content: block.content, error: block.is_error });
    } else if (block.type === 'text' || block.type === 'tool_use') {
      if (!entry) {
        entry = step(state, event.type === 'assistant' ? 'agent' : 'user', timestamp);
        if (message.id) state.messages.set(message.id, entry);
      }
      if (block.type === 'text') entry.message += (entry.message ? '\n\n' : '') + block.text;
      else {
        entry.calls.push({ id: block.id, name: block.name, args: block.input });
        state.calls.set(block.id, entry);
      }
    } else continue;
    changed = true;
  }
  return changed;
}

async function pull(state, trial) {
  const { stdout } = await exec('docker', [
    'exec', trial.toLowerCase() + '__env-main-1', 'sh', '-ec', readChunk, 'sh', state.inode, String(state.offset),
  ], { encoding: 'buffer', timeout: 2500, maxBuffer: chunkSize + 1024 });
  const header = stdout.indexOf(10);
  if (header < 0) return;
  const [inode, length] = stdout.subarray(0, header).toString().split(' ');
  if (inode !== state.inode || Number(length) < state.offset) {
    Object.assign(state, { inode, offset: 0, rest: Buffer.alloc(0), steps: [], messages: new Map(), calls: new Map() });
    state.version++;
  }
  const received = stdout.subarray(header + 1);
  state.offset += received.length;
  const data = Buffer.concat([state.rest, received]);
  const end = data.lastIndexOf(10);
  if (end < 0) {
    state.rest = data;
    return;
  }
  state.rest = data.subarray(end + 1);
  let changed = false;
  for (const line of data.subarray(0, end).toString('utf8').split('\n')) {
    if (consume(state, line)) changed = true;
  }
  if (changed) state.version++;
}

export async function liveClaude(key, trial, result) {
  if (result.config?.agent?.name !== 'claude-code' || result.config?.environment?.type !== 'docker' ||
      !/^[a-z0-9][a-z0-9_-]*$/i.test(trial)) return null;
  let state = streams.get(key);
  if (result.finished_at) return state ?? null;
  if (!state) {
    state = { inode: '', offset: 0, rest: Buffer.alloc(0), version: 0, steps: [], messages: new Map(), calls: new Map() };
    streams.set(key, state);
  }
  state.pending ??= pull(state, trial).catch(() => { /* The container or log may not exist yet. */ })
    .finally(() => { state.pending = null; });
  await state.pending;
  return { steps: state.steps, version: state.version };
}

export function clearLiveClaude(key) { streams.delete(key); }
