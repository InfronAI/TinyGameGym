import { isDeepStrictEqual } from 'node:util';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { checkExportNames, checkExportTypes, maxToneCallsPerFrame, typedTone } from './cartridge-abi.mjs';
import { sections } from './wasm4.mjs';
import { scoreDifference } from './score-display.mjs';
import { lifeDisplayDifference } from './life-display.mjs';

export function initializeConsoleMemory(memory) {
  const bytes = new Uint8Array(memory.buffer),
    data = new DataView(memory.buffer);
  const framebuffer = Buffer.from(memory.buffer, 0xa0, 6400);
  const palette = Buffer.from(memory.buffer, 4, 16);
  [0xe0f8cf, 0x86c06c, 0x306850, 0x071821].forEach((v, i) => data.setUint32(4 + 4 * i, v, true));
  data.setUint16(0x14, 0x1203, true);
  data.setUint16(0x1a, 0x7fff, true);
  data.setUint16(0x1c, 0x7fff, true);
  return { bytes, palette, framebuffer,
    pixel(x, y) {
      return (framebuffer[y * 40 + (x >> 2)] >> ((x & 3) * 2)) & 3;
    },
  };
}

// Frozen subset of the WASM-4 web runtime. The guest draws every pixel.
export function boot(cart, probing = false) {
  if (!probing && cart.length > 65536) throw new Error('Cartridge exceeds 65536 bytes');
  const module = new WebAssembly.Module(cart);
  const imports = WebAssembly.Module.imports(module);
  const allowed = new Set(['memory:memory', 'function:tone']);
  if (
    !imports.some((i) => i.kind === 'memory' && i.name === 'memory') ||
    imports.some((i) => i.module !== 'env' || !allowed.has(i.kind + ':' + i.name)) ||
    sections(cart).memory
  )
    throw new Error('Outside task ABI: only env.memory and env.tone are available');
  checkExportNames(module, probing);
  const memory = new WebAssembly.Memory({ initial: 1, maximum: 1 });
  const screen = initializeConsoleMemory(memory);
  const { bytes, framebuffer, palette } = screen;
  let audio = [],
    lastFrameMs = 0,
    peakFrameMs = 0;
  function takeAudio() {
    const events = audio;
    audio = [];
    return events;
  }
  const tone = (...args) => {
    if (audio.length >= maxToneCallsPerFrame) throw new Error('Too many tone commands in a frame');
    audio.push(args);
  };
  const env = { memory, tone: typedTone(tone) };
  const started = performance.now();
  const { exports: game } = new WebAssembly.Instance(module, { env });
  const instantiateMs = performance.now() - started;
  checkExportTypes(game, probing);
  const beforeStart = performance.now();
  try {
    game.start();
  } catch (error) {
    // Preserve the original exception type and message for replay and ABI callers.
    error.startFailure = { artifact: probing ? 'probe.wasm' : 'cart.wasm', entry: 'start' };
    throw error;
  }
  const startupMs = instantiateMs + (performance.now() - beforeStart);
  return {
    game,
    framebuffer,
    palette,
    pixel: screen.pixel,
    startupMs,
    takeAudio,
    get lastFrameMs() {
      return lastFrameMs;
    },
    get peakFrameMs() {
      return peakFrameMs;
    },
    step(pad) {
      bytes[0x16] = pad;
      if (!(bytes[0x1f] & 1)) framebuffer.fill(0);
      const t = performance.now();
      game.update();
      lastFrameMs = performance.now() - t;
      peakFrameMs = Math.max(peakFrameMs, lastFrameMs);
      return takeAudio();
    },
    visualHash() {
      return createHash('sha256').update(palette).update(framebuffer).digest();
    },
  };
}

// update() has thrown. Its writes remain in memory and accepted tone calls are still buffered.
export function readInterruptedFrame(host) {
  return { visualSha256: host.visualHash().toString('hex'), acceptedTones: host.takeAudio() };
}

export function firstDifference(reference, candidate, expectedAudio, actualAudio) {
  if (!reference.palette.equals(candidate.palette)) {
    for (let i = 0; i < 4; ++i) {
      const expected = reference.palette.readUInt32LE(i * 4);
      const actual = candidate.palette.readUInt32LE(i * 4);
      if (expected !== actual) return { channel: 'palette', index: i, expected, actual };
    }
  }
  if (!reference.framebuffer.equals(candidate.framebuffer)) {
    const byte = reference.framebuffer.findIndex((value, i) => value !== candidate.framebuffer[i]);
    for (let pixel = byte * 4; pixel < byte * 4 + 4; ++pixel) {
      const x = pixel % 160,
        y = Math.floor(pixel / 160);
      const expected = reference.pixel(x, y),
        actual = candidate.pixel(x, y);
      if (expected !== actual) return { channel: 'pixel', x, y, expected, actual };
    }
  }
  if (!isDeepStrictEqual(expectedAudio, actualAudio))
    return { channel: 'tone', expected: expectedAudio, actual: actualAudio };
}

export function jointFrameDifference(reference, candidate, expectedAudio, actualAudio) {
  const difference = firstDifference(reference, candidate, expectedAudio, actualAudio);
  if (difference && difference.channel !== 'tone' && !isDeepStrictEqual(expectedAudio, actualAudio))
    return { ...difference, simultaneousTone: { expected: expectedAudio, actual: actualAudio } };
  return difference;
}


// Inspect the indexed framebuffer separately from palette changes. A palette-only
// mismatch can recolor the whole screen while leaving every pixel index intact.
export function describeVisualDifference(reference, candidate, { fingerprint = false, sampleLimit = 0 } = {}) {
  const samples = [];
  const changes = fingerprint ? Buffer.alloc(160 * 160) : undefined;
  const palette = [];
  for (let index = 0; index < 4; index++) {
    const expected = reference.palette.readUInt32LE(index * 4);
    const actual = candidate.palette.readUInt32LE(index * 4);
    if (expected !== actual) palette.push({ index, expected, actual });
  }
  let count = 0, first;
  let left = 160, top = 160, right = -1, bottom = -1;
  for (let byte = 0; byte < reference.framebuffer.length; byte++) {
    if (reference.framebuffer[byte] === candidate.framebuffer[byte]) continue;
    for (let lane = 0; lane < 4; lane++) {
      const x = (byte % 40) * 4 + lane, y = Math.floor(byte / 40);
      const expected = reference.pixel(x, y), actual = candidate.pixel(x, y);
      if (expected === actual) continue;
      // Each changed pixel records both color indices; zero means the two agree.
      if (changes) changes[y * 160 + x] = (expected << 2) | actual;
      count++;
      first ??= { x, y, expected, actual };
      if (samples.length < sampleLimit) samples.push({ x, y, expected, actual });
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  const pixels = count ? { count, first, bounds: { left, top, right, bottom } } : { count };
  const score = count && scoreDifference(reference, candidate);
  const lives = count && lifeDisplayDifference(reference, candidate);
  const deltaSha256 = changes && createHash('sha256').update(changes).update(JSON.stringify(palette)).digest('hex');
  return { palette, pixels, ...(sampleLimit && { samples }), ...(score && { score }), ...(lives && { lives }), ...(deltaSha256 && { deltaSha256 }) };
}
