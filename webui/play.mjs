import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { flags } from '../tasks/breakout/src/wasm4.mjs';
import z85 from './wasm4/z85.cjs';

const image = process.env.BREAKOUT_VERIFIER_IMAGE || 'tinygamegym-breakout-verifier:latest';
const cache = new Map();
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function compile(source) {
  return new Promise((resolve, reject) => {
    const child = execFile('docker', [
      'run', '--rm', '-i', '--pull=never', '--network=none', '--read-only',
      '--tmpfs', '/tmp:rw,exec,nosuid,nodev,size=32m', '--memory=512m', '--cpus=1', '--pids-limit=64',
      '--cap-drop=ALL', '--security-opt=no-new-privileges', '--user=65534:65534', '--entrypoint=sh', image,
      '-ec', 'cd /tmp; cat >game.s; /opt/wasi-sdk/bin/clang "$@" game.s -o cart.wasm >&2; cat cart.wasm',
      'sh', ...flags,
    ], { encoding: 'buffer', timeout: 20_000, maxBuffer: 128 * 1024 }, (error, stdout) => {
      if (error) reject(new Error('无法重建卡带。请确认本机 Docker 和 Breakout 验收镜像可用。'));
      else resolve(stdout);
    });
    child.stdin.on('error', () => { /* A failed container launch is reported by execFile. */ });
    child.stdin.end(source);
  });
}

export function canPlay(result, report, candidate) {
  return Boolean(result?.finished_at && result.task_name?.split('/').at(-1) === 'breakout' &&
    report?.equivalent && /^[a-f0-9]{64}$/.test(report.candidateSha256 ?? '') &&
    Number.isSafeInteger(report.verifiedBytes) && report.verifiedBytes > 0 && report.verifiedBytes <= 65536 && candidate);
}

export function verifiedCart(source, report) {
  if (/(?:^|[;:\n])[^\S\n]*\.(?:include|incbin)\b/i.test(source)) throw new Error('试玩需要独立的汇编文件。');
  const key = digest(source) + ':' + report.candidateSha256 + ':' + report.verifiedBytes;
  if (cache.has(key)) return cache.get(key);
  if (cache.size >= 24) cache.delete(cache.keys().next().value);
  const pending = compile(source).then(cart => {
    if (cart.length !== report.verifiedBytes || digest(cart) !== report.candidateSha256)
      throw new Error('重建结果与验收记录不一致，无法试玩。');
    return cart;
  }).catch(error => { cache.delete(key); throw error; });
  cache.set(key, pending);
  return pending;
}

const assets = name => readFile(new URL('./wasm4/' + name, import.meta.url), 'utf8');
const escapeHtml = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export function playError(message) {
  return '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><p role="alert">' +
    escapeHtml(message) + '</p>';
}

export async function playerPage(cart) {
  const [css, js, license] = await Promise.all([assets('wasm4.css'), assets('wasm4.js'), assets('LICENSE.txt')]);
  const encoded = JSON.stringify({ WASM4_CART: z85.encode(cart), WASM4_CART_SIZE: cart.length }).replaceAll('<', '\\u003c');
  // Browsers may deny gamepad access to an opaque sandbox. Keyboard play still works.
  const gamepads = '<script>if(navigator.getGamepads){const get=navigator.getGamepads.bind(navigator);navigator.getGamepads=()=>{try{return get()}catch(error){if(error.name!=="SecurityError")throw error;return []}}}</script>';
  const controls = '<script>window.addEventListener("message",e=>{const d=e.data;if(e.source!==parent||!["ArrowLeft","ArrowRight","KeyX"].includes(d?.gameCode))return;window.dispatchEvent(new KeyboardEvent(d.pressed?"keydown":"keyup",{code:d.gameCode,key:d.gameCode==="KeyX"?"x":d.gameCode,cancelable:true}))});</script>';
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
    '<title>Breakout 试玩</title><style>' + css + '</style></head><body><!--\n' + license +
    '\n--><script id="wasm4-cart-json" type="application/json">' + encoded + '</script>' + gamepads + controls + '<script>' +
    js.replace(/<\/script/gi, '<\\/script') + '</script><wasm4-app></wasm4-app></body></html>';
}
