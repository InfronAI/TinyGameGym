import { isDeepStrictEqual } from 'node:util';
import { boot } from './runtime.mjs';
import { maxToneCallsPerFrame, validToneCall } from './cartridge-abi.mjs';

export const hostResetPolicy = 'airborne-x-v1';
// Each row starts from a fresh boot. A number sets the gamepad byte before update().
// An explicit start resets a moving ball on the same instance.
const calls = [
  [1, 0, 'start', 0, 0],
  [1, 0, 16, 'start', 33, 33],
  [1, 0, 17, 'start', 32, 32],
  [1, 0, 33, 'start', 17, 17],
];
export const hostResetCases = calls.length;

function observe(host, call) {
  let tones;
  if (call === 'start') {
    host.game.start();
    tones = host.takeAudio();
  } else tones = host.step(call);
  return { visual: host.visualHash().toString('hex'), tones };
}

export function recordHostReset(cart) {
  return calls.map(sequence => {
    const host = boot(cart);
    return sequence.map(call => observe(host, call));
  });
}

function validObservation(value) {
  return typeof value?.visual === 'string' && /^[a-f0-9]{64}$/.test(value.visual) &&
    Array.isArray(value.tones) && value.tones.length <= maxToneCallsPerFrame && value.tones.every(validToneCall);
}

export function validateHostReset(suite) {
  if (suite.hostResetPolicy === undefined && suite.hostReset === undefined) return;
  const rows = suite.hostReset;
  if (suite.hostResetPolicy !== hostResetPolicy || !Array.isArray(rows) || rows.length !== calls.length ||
      !rows.every((row, i) => Array.isArray(row) && row.length === calls[i].length &&
        row.every(validObservation)))
    throw new Error('Invalid host reset recording');
}

export function checkHostReset(cart, recording) {
  for (const [i, sequence] of calls.entries()) {
    const host = boot(cart);
    for (const [step, call] of sequence.entries()) {
      const expected = recording[i][step];
      let actual;
      try {
        actual = observe(host, call);
      } catch (error) {
        return { calls: sequence.slice(0, step + 1), expected, trap: error.message };
      }
      if (!isDeepStrictEqual(actual, expected))
        return { calls: sequence.slice(0, step + 1), expected, actual };
    }
  }
}

export function validHostResetFailure(example, recording) {
  const prefix = example?.calls;
  if (!Array.isArray(prefix) || !prefix.length || !recording) return false;
  const i = calls.findIndex(row => isDeepStrictEqual(row.slice(0, prefix.length), prefix));
  if (i < 0 || !isDeepStrictEqual(recording[i][prefix.length - 1], example.expected)) return false;
  if (example.trap !== undefined) return typeof example.trap === 'string' && example.trap.length > 0 && example.actual === undefined;
  return validObservation(example.actual) && !isDeepStrictEqual(example.expected, example.actual);
}
