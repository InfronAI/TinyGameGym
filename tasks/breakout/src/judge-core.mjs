import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describeToneDifference } from './tone-feedback.mjs';
import { boot, readInterruptedFrame } from './runtime.mjs';
import { matchesPaddle, readReplaySuite } from './replays.mjs';
import { checkPaddleContact } from './paddle-contacts.mjs';
import { probeInputs, probes } from './probes.mjs';
import { checkHostReset, hostResetCases } from './host-reset.mjs';
import { sha256 } from './io.mjs';

// Compare adjacent observations so a change is attributed to the call that made it.
function probeEffects(host, before) {
  const effects = {};
  if (!host.palette.equals(before.palette)) {
    const offset = host.palette.findIndex((value, i) => value !== before.palette[i]) & ~3;
    effects.palette = { index: offset / 4, before: before.palette.readUInt32LE(offset), after: host.palette.readUInt32LE(offset) };
    host.palette.copy(before.palette);
  }
  if (!host.framebuffer.equals(before.framebuffer)) {
    const offset = host.framebuffer.findIndex((value, i) => value !== before.framebuffer[i]);
    effects.framebuffer = { byteOffset: offset, before: before.framebuffer[offset], after: host.framebuffer[offset] };
    host.framebuffer.copy(before.framebuffer);
  }
  const tones = host.takeAudio();
  if (tones.length) effects.tones = tones;
  if (Object.keys(effects).length) return effects;
}

function checkProbeOrder(cart, probeVersion, inputs, repeated) {
  let host, before;
  let probeCases = 0;
  const failedByFunction = {};
  const trapsByFunction = {};
  const effectsByFunction = {};
  const examples = [];
  for (const { name, args, expected } of inputs) {
    if (!host) {
      try {
        host = boot(cart, true);
      } catch (error) {
        if (probeVersion < 5 || !error.startFailure) throw error;
        return { pass: false, stage: 'subtasks', error: error.message, startFailure: error.startFailure, probeCases };
      }
      if (probeVersion >= 4) {
        // start() belongs to the cartridge lifecycle, outside the rule call.
        host.takeAudio();
        before = { palette: Buffer.from(host.palette), framebuffer: Buffer.from(host.framebuffer) };
      }
    }
    ++probeCases;
    let actual, trap;
    try {
      actual = host.game[name](...args);
    } catch (error) {
      if (probeVersion < 2) throw error;
      trap = error;
    }
    const effects = before && probeEffects(host, before);
    if (!trap && actual === expected && !effects) continue;
    const example = { name, args, expected, ...(trap ? { error: trap.message } : { actual }), ...(effects && { effects }) };
    if (effects) {
      const summary = effectsByFunction[name] ??= { count: 0, first: example };
      summary.count++;
    }
    if (trap) {
      const traps = trapsByFunction[name] ??= { count: 0, first: example };
      traps.count++;
      // A failed call can leave memory or globals partly updated.
      host = undefined;
    }
    if (repeated) example.callIndex = probeCases - 1;
    failedByFunction[name] = (failedByFunction[name] || 0) + 1;
    if (failedByFunction[name] <= 4) examples.push(example);
  }
  if (examples.length) {
    const hasTraps = Object.keys(trapsByFunction).length > 0;
    const hasEffects = Object.keys(effectsByFunction).length > 0;
    return {
      pass: false,
      stage: 'subtasks',
      error: hasTraps ? 'Probe execution failed' : hasEffects ? 'Probe changed observable output' : 'Probe mismatch',
      probeCases,
      counterexample: examples[0],
      failedByFunction,
      ...(hasTraps && { trapsByFunction }),
      ...(hasEffects && { effectsByFunction }),
      examples,
    };
  }
  return { pass: true, probeCases };
}

function checkProbes(cart, probeVersion) {
  const inputs = probes.flatMap(name => Array.from(probeInputs(name), input => ({ name, ...input })));
  const forward = checkProbeOrder(cart, probeVersion, inputs, false);
  if (probeVersion < 3) return forward;
  const probePasses = [{ order: 'forward', calls: forward.probeCases, pass: forward.pass }];
  if (!forward.pass) return { ...forward, probePasses };
  const reversed = inputs.reverse().flatMap(input => [input, input]);
  const repeat = checkProbeOrder(cart, probeVersion, reversed, true);
  probePasses.push({ order: 'reverse-repeat', calls: repeat.probeCases, pass: repeat.pass });
  return { ...repeat, probeCases: inputs.length, probePasses };
}

function replayContext(trace, frame) {
  const contact = trace.paddleContact;
  return {
    lifeLoss: trace.lifeLosses?.find(loss => loss.lossFrame <= frame && frame <= loss.serveFrame),
    ...(contact && frame >= contact.crossingFrame - 2 && { paddleContact: contact }),
  };
}

export function judge(dir, suitePath, probeVersion, expectedSuiteSha256) {
  let stage = 'suite';
  try {
    const bytes = readFileSync(suitePath);
    if (expectedSuiteSha256 !== undefined && sha256(bytes) !== expectedSuiteSha256)
      throw new Error('Replay suite differs from recorded replay snapshot');
    const suite = JSON.parse(bytes);
    const traces = readReplaySuite(suite);
    stage = 'abi';
    const cart = readFileSync(join(dir, 'cart.wasm'));
    boot(cart);
    stage = 'subtasks';
    const probesResult = checkProbes(readFileSync(join(dir, 'probe.wasm')), probeVersion);
    if (!probesResult.pass) return probesResult;
    stage = 'replay';
    const cases = [];
    for (const trace of traces) {
      const host = boot(cart);
      const { inputs, hashes } = trace;
      const start = performance.now();
      for (let i = 0; i < inputs.length; ++i) {
        let actualAudio;
        try {
          actualAudio = host.step(inputs[i]);
        } catch (error) {
          return {
            pass: false, stage, error: error.message, ...replayContext(trace, i),
            interruptedFrame: readInterruptedFrame(host),
            counterexample: { case: trace.name, frame: i, pad: inputs[i], channel: 'execution', error: error.message },
          };
        }
        const expectedAudio = trace.sounds[i] || [];
        const expectedVisual = hashes.subarray(i * 32, i * 32 + 32),
          actualVisual = host.visualHash();
        const mismatch = !actualVisual.equals(expectedVisual)
          ? 'video'
          : JSON.stringify(actualAudio) !== JSON.stringify(expectedAudio)
            ? 'tone'
            : null;
        if (mismatch) {
          const counterexample = {
            case: trace.name, frame: i, pad: inputs[i], channel: mismatch,
            expected: mismatch === 'video' ? expectedVisual.toString('hex') : expectedAudio,
            actual: mismatch === 'video' ? actualVisual.toString('hex') : actualAudio,
          };
          const toneDifference = describeToneDifference({ channel: 'tone', expected: expectedAudio, actual: actualAudio });
          return { pass: false, stage, counterexample, toneDifference, ...replayContext(trace, i) };
        }
        if (trace.paddleContact) {
          try { checkPaddleContact(host, trace.paddleContact, i); }
          catch (error) { return { pass: false, stage: 'suite', error: error.message }; }
        }
        if (trace.paddle && !matchesPaddle(host, trace.paddle.positions[i]))
          return { pass: false, stage: 'suite', error: 'Recorded paddle image violates movement rules at frame ' + i };
      }
      cases.push({
        name: trace.name,
        frames: trace.frames,
        startupMs: host.startupMs,
        peakFrameMs: host.peakFrameMs,
        replayMs: Math.round(performance.now() - start),
      });
    }
    const verdict = { ...probesResult, memoryBytes: 65536, cases };
    if (suite.hostResetPolicy) {
      stage = 'host-reset';
      const counterexample = checkHostReset(cart, suite.hostReset);
      if (counterexample) return { ...verdict, pass: false, stage, error: 'Cartridge differs during host reset', counterexample };
      verdict.hostResetCases = hostResetCases;
    }
    return verdict;
  } catch (e) {
    return { pass: false, stage, error: e.message, counterexample: e.cause,
      ...(probeVersion >= 5 && e.startFailure && { startFailure: e.startFailure }) };
  }
}
