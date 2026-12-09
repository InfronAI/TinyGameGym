import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { command, sha256 } from './io.mjs';

const sdk = resolve(process.env.WASI_SDK_PATH || '/opt/wasi-sdk');
const clang = join(sdk, 'bin/clang');
export const flags = [
  '--target=wasm32-unknown-unknown',
  '-x',
  'assembler',
  '-nostdlib',
  '-Wl,--no-entry,--strip-all,--gc-sections,--import-memory,--global-base=6560',
  '-Wl,-z,stack-size=8192,--initial-memory=65536,--max-memory=65536',
  '-Wl,--export=start,--export=update',
  '-Wl,--compress-relocations',
];
export function checkSdk() {
  if (!existsSync(clang) || readFileSync(join(sdk, 'VERSION'), 'utf8').split('\n')[0] !== '25.0')
    throw new Error('WASI SDK 25.0 is required. Set WASI_SDK_PATH to its installation directory.');
}

export function build(dir, probeExports, sourceFile) {
  for (const isProbe of [false, true]) {
    const extra = isProbe ? probeExports : [];
    command(clang, [...flags, ...extra, sourceFile, '-o', isProbe ? 'probe.wasm' : 'cart.wasm'], {
      cwd: dir,
    });
  }
  const cart = readFileSync(join(dir, 'cart.wasm'));
  return {
    sha256: sha256(cart),
    bytes: cart.length,
    gzipBytes: gzipSync(cart, { level: 9 }).length,
  };
}

/* Section sizes include the section id and the encoded length. */
export function sections(cart) {
  const names = [
    'custom',
    'type',
    'import',
    'function',
    'table',
    'memory',
    'global',
    'export',
    'start',
    'element',
    'code',
    'data',
    'dataCount',
    'tag',
  ];
  const sizes = { header: 8 };
  for (let p = 8; p < cart.length; ) {
    const start = p,
      name = names[cart[p++]] || 'unknown';
    let length = 0,
      shift = 0,
      byte;
    do {
      byte = cart[p++];
      length += (byte & 127) * 2 ** shift;
      shift += 7;
    } while (byte & 128);
    p += length;
    sizes[name] = (sizes[name] || 0) + p - start;
  }
  return sizes;
}

