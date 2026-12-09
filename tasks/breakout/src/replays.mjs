import { isDeepStrictEqual } from 'node:util';
import { checkCornerBall, corners } from './corners.mjs';
import { checkWallLossApproach, checkWallLossSounds, wallLossInputs } from './wall-loss.mjs';
import { checkPaddleContact, contactTones, paddleContactPolicy, paddleContacts } from './paddle-contacts.mjs';
import { readScore } from './score-display.mjs';
import { readLifeDisplay } from './life-display.mjs';
import { readBricks } from './brick-display.mjs';
import { boot } from './runtime.mjs';
import { hostResetPolicy, recordHostReset, validateHostReset } from './host-reset.mjs';
import { maxToneCallsPerFrame, validToneCall } from './cartridge-abi.mjs';
import { sha256 } from './io.mjs';

const mixedSteps = 1500;
const stressFrames = 12000;
const heldAtEnd = 12, heldAfterRestart = 6;
const restartPolicy = 'held-fire-v1';
export const lifeLossPolicy = 'held-fire-lives-v1';
export const terminalReleasePolicy = 'terminal-buttons-v1';
const heldAfterLoss = 8;
export const sixButtonStressPolicy = 'stress-six-v1';
const auxiliaryStates = [0, 2, 64, 66, 128, 130, 192, 194];
const extraButtonPolicy = 'six-buttons-v1';
const cornerPolicy = 'double-wall-v1';
const paddlePolicy = 'paddle-edges-v1';
// After releasing X, wait, hold Z, then try each direction and simultaneous directions.
const terminalButtons = [0, 0, 2, 2, 64, 128, 16, 32, 48, 0];
function restartPads(extended) {
  return Buffer.from([
    ...Array.from({ length: heldAtEnd }, (_, i) => i % 2 ? 17 : 33),
    ...(extended ? terminalButtons : [0]), 1, ...Array(heldAfterRestart).fill(1), 0, 1,
  ]);
}
// All subsets of FIRE (1), LEFT (16), and RIGHT (32).
export const gamepadStates = [0, 1, 16, 17, 32, 33, 48, 49];

const gameButtons = 1 | 16 | 32; // X, Left, Right
const auxiliary = [[2, 'Z'], [64, 'Up'], [128, 'Down']];
export const auxiliaryMask = 2 | 64 | 128;
export const auxiliaryButtonNames = mask => auxiliary.filter(([bit]) => mask & bit).map(([, name]) => name);

export function projectButtons(inputs, buttons) {
  if (!Array.isArray(buttons)) return undefined;
  const mask = auxiliary.reduce((bits, [bit, name]) => buttons.includes(name) ? bits | bit : bits, 0);
  if (!isDeepStrictEqual(buttons, auxiliaryButtonNames(mask))) return undefined;
  return inputs.map(pad => pad & (gameButtons | mask));
}

// Each four-frame trace starts in a fresh instance, before any neutral update.
const openingPolicy = 'held-opening-v1';
export const replayPolicies = Object.freeze({
  restartPolicy, lifeLossPolicy, terminalReleasePolicy, paddlePolicy, openingPolicy, hostResetPolicy,
  cornerPolicy, paddleContactPolicy, extraButtonPolicy, stressButtonPolicy: sixButtonStressPolicy, wallLossPolicy: 'wall-loss-v1',
});

export function checkReplayPolicies(suite, expected, label) {
  for (const key of Object.keys(replayPolicies))
    if (suite[key] !== expected[key]) throw new Error(label + ' differs for ' + key);
}

export function checkReplayPair(development, acceptance, allowLegacyAcceptance = false) {
  if (![1, 3].includes(development.version)) throw new Error('Expected a development replay suite');
  if (acceptance.version !== 2 && !(allowLegacyAcceptance && acceptance.version === 1))
    throw new Error('Expected an independent acceptance suite');
  if (development.seed === acceptance.seed) throw new Error('Development and acceptance share a seed');
  checkReplayPolicies(acceptance, development, 'Acceptance policy');
}

const openingInputs = new Map(gamepadStates.map(pad => ['opening-' + pad, Buffer.from([pad, pad, 0, 1])]));

export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// WASM-4 exposes X, Z, Left, Right, Up and Down at bits 0, 1, 4, 5, 6 and 7.
export const hasReservedButtons = pad => (pad & ~0xf3) !== 0;

function extraButtonInputs(seed) {
  const rand = random(seed);
  const chords = gamepadStates.flatMap(active => auxiliaryStates.map(extra => active | extra));
  for (let i = chords.length - 1; i > 0; --i) {
    const j = Math.floor(rand() * (i + 1));
    [chords[i], chords[j]] = [chords[j], chords[i]];
  }
  const inputs = [0, 2, 64, 128, 194, 0];
  for (const pad of chords) {
    const active = pad & gameButtons;
    inputs.push(active, pad, active);
  }
  return Buffer.from(inputs);
}

function heldControls(seed, frames, states) {
  const rand = random(seed), inputs = Buffer.alloc(frames);
  // Mix frame-precise transitions with holds long enough to reach either paddle limit.
  let offset = 0;
  while (offset < frames) {
    const pad = states[Math.floor(rand() * states.length)];
    const duration = rand() < 0.5 ? 1 : 2 + Math.floor(rand() * 90);
    inputs.fill(pad, offset, Math.min(frames, offset + duration));
    offset += duration;
  }
  return inputs;
}

export function stressControls(seed, frames, inputPolicy) {
  const active = heldControls(seed, frames, gamepadStates);
  if (inputPolicy === undefined) return active;
  if (inputPolicy !== sixButtonStressPolicy) throw new Error('Unknown stress input policy');
  // The second stream changes independently, including while game keys stay held.
  const auxiliary = heldControls(seed ^ 0x9e3779b9, frames, auxiliaryStates);
  for (let frame = 0; frame < frames; frame++) active[frame] |= auxiliary[frame];
  return active;
}

export const hasAuxiliaryControls = name => name === 'extra-buttons' || name === 'stress-six';

// These acceptance controllers can vary auxiliary buttons. Both are reproducible from their suite seed.
export function auxiliaryAcceptancePrefix(seed, name, frames) {
  if ((seed >>> 0) !== seed || !Number.isSafeInteger(frames) || frames < 1) return;
  if (name === 'extra-buttons') {
    const tape = extraButtonInputs((seed + 5) >>> 0);
    if (frames <= tape.length) return tape.subarray(0, frames);
  }
  if (name === 'stress-six' && frames <= stressFrames)
    return Buffer.concat([Buffer.of(0), stressControls((seed + 3) >>> 0, frames - 1, sixButtonStressPolicy)]);
}

// Standalone stress starts at its first generated input. The acceptance stress trace starts at rest.
export function validExternalInput(kind, seed, acceptanceCase, pads, inputPolicy, browser, auxiliaryButtons) {
  if (!pads.length || pads.some(hasReservedButtons)) return false;
  if (auxiliaryButtons !== undefined) {
    const original = kind === 'acceptance' && inputPolicy === undefined && browser === undefined && auxiliaryAcceptancePrefix(seed, acceptanceCase, pads.length);
    return Boolean(original && !original.equals(pads) && projectButtons(original, auxiliaryButtons)?.equals(pads));
  }
  if (seed === null) return inputPolicy === undefined && (kind === 'minimized' || kind === 'stress' || kind === 'paddle-grid');
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) return false;
  if (kind === 'browser') {
    if (!browser || !['keyboard', 'gamepad'].includes(browser.input) ||
        (browser.maxToneCallsPerFrame !== undefined && browser.maxToneCallsPerFrame !== maxToneCallsPerFrame) ||
        !/^[0-9a-f]{64}$/.test(browser.receiptSha256)) return false;
    if (browser.phase === 'development') {
      if (seed !== 2731 || !/^candidate-\d+$/.test(browser.version)) return false;
      if (/^regression-[1-9]\d*$/.test(browser.trace)) return true;
    } else if (browser.phase !== 'acceptance' || !['published', 'frozen'].includes(browser.version)) return false;
    return validExternalInput('acceptance', seed, browser.trace, pads, inputPolicy);
  }
  if (kind === 'stress') return (inputPolicy === undefined || inputPolicy === sixButtonStressPolicy) &&
    pads.equals(stressControls(seed, pads.length, inputPolicy));
  if (kind === 'acceptance' && hasAuxiliaryControls(acceptanceCase))
    return auxiliaryAcceptancePrefix(seed, acceptanceCase, pads.length)?.equals(pads) ?? false;
  const inputs = acceptanceCase === 'wall-loss' ? wallLossInputs :
    openingInputs.get(acceptanceCase) ?? corners.get(acceptanceCase)?.inputs ?? paddleContacts.get(acceptanceCase)?.inputs;
  if (kind === 'acceptance' && inputs) {
    return pads.length > 0 && inputs.subarray(0, pads.length).equals(pads);
  }
  if (kind !== 'acceptance' || !['clear', 'lose', 'mixed', 'paddle', 'stress'].includes(acceptanceCase) || pads[0] !== 0)
    return false;
  if (acceptanceCase === 'mixed') {
    const policySeed = (seed + 2) >>> 0;
    return pads.length <= mixedSteps + 1 && ['mixed-eight', 'mixed-seven'].some(policy =>
      (inputPolicy === undefined || inputPolicy === policy) &&
      pads.subarray(1).equals(mixedControls(policySeed, policy).subarray(0, pads.length - 1)));
  }
  if (acceptanceCase === 'paddle') return paddleTrace((seed + 4) >>> 0).inputs.subarray(0, pads.length).equals(pads);
  if (acceptanceCase === 'stress')
    return pads.length <= stressFrames && pads.subarray(1).equals(stressControls((seed + 3) >>> 0, pads.length - 1));
  return true;
}

export function mixedControls(seed, policy = 'mixed-eight') {
  // The earliest mixed controller drew from seven states, without a fixed opening cycle.
  const legacy = policy === 'mixed-seven';
  const states = legacy ? [0, 1, 16, 32, 48, 17, 33] : gamepadStates;
  const rand = random(seed), inputs = Buffer.alloc(mixedSteps);
  for (let first = 0; first < mixedSteps; first += 7) {
    const block = first / 7;
    const index = !legacy && block < states.length
      ? (block + seed) % states.length : Math.floor(rand() * states.length);
    inputs.fill(states[index], first, Math.min(first + 7, mixedSteps));
  }
  return inputs;
}

export function movePaddle(x, pad) {
  const left = Number(Boolean(pad & 16)), right = Number(Boolean(pad & 32));
  return Math.max(4, Math.min(132, x + 3 * (right - left)));
}

export function* paddleGridTrials() {
  const start = 68;
  const routes = new Map([[start, [0]]]);
  for (const [x, route] of routes) {
    for (const pad of [16, 32]) {
      const next = movePaddle(x, pad);
      if (!routes.has(next)) routes.set(next, [...route, pad]);
    }
  }
  const pads = Array.from({ length: 256 }, (_, pad) => pad).filter(pad => !hasReservedButtons(pad));
  if (routes.size !== 129 || pads.length !== 64) throw new Error('Incomplete paddle input grid');
  for (const [position, route] of routes)
    for (const button of pads) yield { position, button, inputs: [...route, button] };
}

export function matchesPaddleTrial(trial, inputs) {
  if (trial?.version !== 1 || !Number.isInteger(trial.index) || trial.index < 0 || trial.index >= 8256 || !inputs.length)
    return false;
  let index = 0;
  for (const scheduled of paddleGridTrials()) {
    // A deterministic failure on a shared route must have stopped the first trial using that prefix.
    if (inputs.length <= scheduled.inputs.length && inputs.every((pad, i) => pad === scheduled.inputs[i]))
      return index === trial.index && trial.position === scheduled.position && trial.button === scheduled.button;
    if (index++ === trial.index) return false;
  }
  return false;
}

export function checkPaddleRegression(kind, trial, inputs) {
  if (kind === 'paddle-grid' ? !matchesPaddleTrial(trial, inputs) : trial !== undefined)
    throw new Error('Paddle grid regression trial differs from scheduled input');
}

function paddleTrace(seed) {
  const rand = random(seed);
  const inputs = [0];
  const positions = [68];
  const edges = {};
  let x = 68;
  function hold(pad, frames) {
    for (let i = 0; i < frames; ++i) {
      x = movePaddle(x, pad);
      inputs.push(pad);
      positions.push(x);
    }
  }
  const directions = seed % 2 ? [16, 32] : [32, 16];
  for (const outward of directions) {
    const edge = outward === 16 ? 4 : 132;
    const inward = outward === 16 ? 32 : 16;
    hold(outward, Math.ceil(Math.abs(x - edge) / 3));
    const reachedFrame = inputs.length - 1;
    hold(outward, 2 + Math.floor(rand() * 6));
    hold(48, 2 + Math.floor(rand() * 6));
    hold(outward, 1); // Release only the inward key. The paddle stays clamped.
    hold(48, 2 + Math.floor(rand() * 6));
    hold(inward, 1); // Release only the outward key. The paddle leaves immediately.
    edges[outward === 16 ? 'left' : 'right'] = { reachedFrame, inwardFrame: inputs.length - 1 };
    hold(48, 3);
    hold(0, 2);
  }
  return { inputs: Buffer.from(inputs), positions, edges };
}

// These controllers use only the seed. Clear and lose also observe the running reference.
export function seededAcceptanceInputs(seed, includeExtraButtons = false, stressButtonPolicy) {
  const neutral = Buffer.from([0]);
  return {
    ...(includeExtraButtons && { 'extra-buttons': extraButtonInputs((seed + 5) >>> 0) }),
    ...(stressButtonPolicy && {
      'stress-six': Buffer.concat([neutral, stressControls((seed + 3) >>> 0, stressFrames - 1, stressButtonPolicy)]),
    }),
    paddle: paddleTrace((seed + 4) >>> 0).inputs,
    mixed: Buffer.concat([neutral, mixedControls((seed + 2) >>> 0)]),
    stress: Buffer.concat([neutral, stressControls((seed + 3) >>> 0, stressFrames - 1)]),
  };
}

// Row 143 contains the full 24-pixel paddle. Exclude the two court walls.
export function matchesPaddle(host, x) {
  for (let col = 3; col < 157; ++col)
    if ((host.pixel(col, 143) === 1) !== (col >= x && col < x + 24)) return false;
  return true;
}

function paddlePosition(host) {
  for (let x = 4; x <= 132; ++x) if (host.pixel(x, 143) === 1) return x;
  throw new Error('Reference paddle missing');
}

function ballX(host) {
  // Observe the 3 x 3 paper-colored ball. The tester has no guest-state pointer.
  for (let y = 16; y <= 153; ++y)
    for (let x = 4; x <= 153; ++x) {
      if (
        host.pixel(x, y) === 3 &&
        host.pixel(x + 1, y) === 3 &&
        host.pixel(x + 2, y) === 3 &&
        host.pixel(x, y + 1) === 3 &&
        host.pixel(x + 2, y + 1) === 3 &&
        host.pixel(x + 1, y + 2) === 3
      )
        return x + 1;
    }
}

function record(cart, policy, seed, outcomePolicy = restartPolicy) {
  const host = boot(cart),
    rand = random(seed);
  const pads = [],
    hashes = [],
    sounds = {},
    counts = {};
  let score = 0,
    lives = 3,
    terminal = false;
  function step(pad) {
    const restart = terminal && pad & 1 && !(pads.at(-1) & 1);
    const events = host.step(pad);
    if (restart) {
      score = 0;
      lives = 3;
      terminal = false;
    }
    for (const [freq] of events) {
      if (freq === 660) ++score;
      if (freq === 110) --lives;
      if (freq === 880 || freq === 80) terminal = true;
    }
    const visible = readScore(host), expectedScore = String(score).padStart(2, '0');
    if (visible !== expectedScore)
      throw new Error('Reference score at frame ' + pads.length + ': expected ' + expectedScore + ', saw ' + visible);
    const display = readLifeDisplay(host);
    if (display.count !== lives)
      throw new Error('Reference lives at frame ' + pads.length + ': expected ' + lives + ', saw ' + display.slots.join(', '));
    if (readBricks(host).count !== 18 - score)
      throw new Error('Reference brick pixels disagree with sound events at frame ' + pads.length);
    if (events.length) sounds[pads.length] = events;
    pads.push(pad);
    hashes.push(host.visualHash());
    for (const [freq] of events) counts[freq] = (counts[freq] || 0) + 1;
    return events.map((e) => e[0]);
  }
  const opening = openingInputs.get(policy);
  const corner = corners.get(policy);
  const contact = paddleContacts.get(policy);
  if (!opening && !corner && !contact && policy !== 'extra-buttons' && policy !== 'wall-loss') step(0);
  if (opening) {
    let x = 68;
    for (const pad of opening) {
      step(pad);
      x += 3 * (Number(Boolean(pad & 32)) - Number(Boolean(pad & 16)));
      if (!matchesPaddle(host, x)) throw new Error('Incorrect opening paddle position in ' + policy);
    }
  } else if (policy === 'extra-buttons') {
    const activeOnly = boot(cart);
    for (const [frame, pad] of extraButtonInputs(seed).entries()) {
      step(pad);
      const tones = activeOnly.step(pad & gameButtons);
      if (!hashes[frame].equals(activeOnly.visualHash()) || !isDeepStrictEqual(tones, sounds[frame] ?? []))
        throw new Error('Reference responded to unused buttons at frame ' + frame);
    }
  } else if (policy === 'wall-loss') {
    for (const [frame, pad] of wallLossInputs.entries()) {
      step(pad);
      checkWallLossApproach(host, frame);
    }
    checkWallLossSounds(sounds);
  } else if (corner) {
    for (const [frame, pad] of corner.inputs.entries()) {
      step(pad);
      checkCornerBall(host, corner, frame);
    }
  } else if (contact) {
    for (const [frame, pad] of contact.inputs.entries()) {
      step(pad);
      checkPaddleContact(host, contact.crossing, frame);
    }
  } else if (policy === 'paddle') {
    const trace = paddleTrace(seed);
    for (const [frame, pad] of trace.inputs.entries()) {
      if (frame > 0) step(pad);
      if (sounds[frame] || !matchesPaddle(host, trace.positions[frame]))
        throw new Error('Reference paddle differs from movement rules at frame ' + frame);
    }
  } else if (policy === 'stress' || policy === 'stress-six') {
    for (const pad of stressControls(seed, stressFrames - 1, policy === 'stress-six' ? sixButtonStressPolicy : undefined)) step(pad);
  } else if (policy === 'mixed') {
    for (const pad of mixedControls(seed)) step(pad);
  } else {
    const holdAfterEveryLoss = outcomePolicy === lifeLossPolicy || (policy === 'lose' && outcomePolicy === terminalReleasePolicy);
    let serving = true,
      targetOffset = 0,
      ended = false;
    const hold = 2 + Math.floor(rand() * 16);
    for (let i = 0; i < hold; ++i) step(seed % 2 ? 16 : 32);
    let lastHit = 0;
    for (let f = 0; f < 16000; ++f) {
      if (f % 23 === 0) targetOffset = rand() < 0.5 ? -6 : 6;
      const paddle = paddlePosition(host);
      const ball = serving ? paddle + 12 : ballX(host);
      const target =
        policy === 'clear' ? (ball ?? paddle + 12) + targetOffset : (ball ?? 80) < 80 ? 143 : 16;
      let pad = target < paddle + 11 ? 16 : target > paddle + 13 ? 32 : 0;
      const holdFire = holdAfterEveryLoss ||
        (outcomePolicy !== 'tap-fire' && (policy === 'clear' ? score === 17 : lives === 1));
      if (serving || holdFire) pad |= 1;
      serving = false;
      const events = step(pad);
      if (events.includes(660)) lastHit = f;
      if (events.includes(880) || events.includes(80)) {
        ended = true;
        break;
      }
      if (events.includes(110)) {
        if (holdAfterEveryLoss) {
          const x = paddlePosition(host) + 10;
          for (let y = 137; y < 140; ++y)
            for (let col = x; col < x + 3; ++col)
              if (host.pixel(col, y) !== 3) throw new Error('Reference ball is not docked after losing a life');
          for (let i = 0; i < heldAfterLoss; ++i) step(1);
        }
        step(0);
        serving = true;
      }
      if (policy === 'clear' && f - lastHit > 2500) break;
    }
    const clear = policy === 'clear';
    if (clear && (!ended || !counts[880])) return null;
    if (
      !ended ||
      (clear ? counts[660] !== 18 || counts[880] !== 1 : counts[110] !== 3 || counts[80] !== 1)
    )
      throw new Error(
        'Reference trajectory missed ' + policy + ' coverage: ' + JSON.stringify(counts),
      );
    if (outcomePolicy !== 'tap-fire') {
      for (const pad of restartPads(outcomePolicy === terminalReleasePolicy)) step(pad);
    } else {
      // Historical recordings waited at the terminal screen, restarted and served again.
      for (let frame = 0; frame < (clear ? 12 : 13); frame++) step(0);
      for (const pad of [1, 0, 1]) step(pad);
    }
  }
  return {
    name: policy,
    policySeed: seed,
    frames: pads.length,
    inputs: Buffer.from(pads).toString('base64'),
    visuals: Buffer.concat(hashes).toString('base64'),
    sounds,
    counts,
  };
}

export function outcomeTrace(cart, name, seed, inputPolicy = restartPolicy) {
  // Older callers selected held-fire versus tap-fire with a boolean.
  if (inputPolicy === true) inputPolicy = restartPolicy;
  if (inputPolicy === false) inputPolicy = 'tap-fire';
  if (inputPolicy !== terminalReleasePolicy && inputPolicy !== restartPolicy && inputPolicy !== 'tap-fire' && !(name === 'lose' && inputPolicy === lifeLossPolicy))
    throw new Error('Unknown outcome controller policy');
  if (name === 'lose') return record(cart, name, (seed + 1) >>> 0, inputPolicy);
  if (name !== 'clear') throw new Error('Expected a clear or lose controller');
  // The reference controller occasionally rallies forever with one brick left.
  // Select a winning input on the reference alone, before testing any candidate.
  const clearSeeds = [seed, (seed + 1) >>> 0, (seed ^ 0x9e3779b9) >>> 0, 12345];
  for (const variant of clearSeeds) {
    const clear = record(cart, 'clear', variant, inputPolicy);
    if (clear) return clear;
  }
  throw new Error('Reference controller could not produce a winning replay');
}

export function makeSuite(cart, seed, includeStress = false) {
  const cases = [outcomeTrace(cart, 'clear', seed, terminalReleasePolicy), outcomeTrace(cart, 'lose', seed, terminalReleasePolicy),
    record(cart, 'mixed', (seed + 2) >>> 0)];
  cases.push(record(cart, 'paddle', (seed + 4) >>> 0));
  if (includeStress) {
    for (const name of ['stress', 'stress-six']) cases.push(record(cart, name, (seed + 3) >>> 0));
  }
  for (const name of openingInputs.keys()) cases.push(record(cart, name));
  for (const name of corners.keys()) cases.push(record(cart, name));
  cases.push(record(cart, 'extra-buttons', (seed + 5) >>> 0));
  for (const name of paddleContacts.keys()) cases.push(record(cart, name));
  cases.push(record(cart, 'wall-loss'));
  return { version: includeStress ? 2 : 1, seed, ...replayPolicies, hostReset: recordHostReset(cart), cases };
}

// Replay each clean-start recording on the same instance. At a join the previous
// restart held X and the next recording's first frame releases it on the ready screen.
export function makeRoundCycle(cart) {
  const seed = 2731; // Reuse the public development controls across round boundaries.
  const traces = new Map(), tapes = [], rounds = [];
  const continuous = boot(cart);
  let startFrame = 0;
  for (const [index, outcome] of ['clear', 'lose', 'lose', 'clear'].entries()) {
    if (!traces.has(outcome)) {
      const trace = outcomeTrace(cart, outcome, seed, terminalReleasePolicy);
      const pads = Buffer.from(trace.inputs, 'base64'), hashes = Buffer.from(trace.visuals, 'base64');
      const restart = checkHeldRestart(outcome, pads, hashes, trace.sounds, true);
      traces.set(outcome, { pads, hashes, sounds: trace.sounds, restart });
    }
    const { pads, hashes, sounds, restart } = traces.get(outcome);
    const tape = index === 3 ? pads : pads.subarray(0, restart.restartFrame + 1);
    for (const [i, pad] of tape.entries()) {
      const actual = continuous.step(pad);
      if (!isDeepStrictEqual(actual, sounds[i] ?? []) ||
          !continuous.visualHash().equals(hashes.subarray(i * 32, i * 32 + 32)))
        throw new Error('Continuous reference differs from fresh ' + outcome + ' at frame ' + (startFrame + i));
    }
    rounds.push({ outcome, startFrame, terminalFrame: startFrame + restart.terminalFrame,
      restartFrame: startFrame + restart.restartFrame, endFrame: startFrame + tape.length - 1 });
    tapes.push(tape);
    startFrame += tape.length;
  }
  return { inputs: Buffer.concat(tapes).toString('base64'), roundCycle: { version: 1, seed, rounds } };
}

function decodeFrames(text, bytes, label) {
  if (typeof text !== 'string' || text.length !== 4 * Math.ceil(bytes / 3))
    throw new Error(label + ' length disagrees with frame count');
  const data = Buffer.from(text, 'base64');
  if (data.length !== bytes || data.toString('base64') !== text)
    throw new Error(label + ' has invalid base64 data');
  return data;
}

function checkHeldRestart(name, pads, hashes, sounds, extended) {
  const terminalTone = name === 'clear' ? 880 : 80;
  const terminalFrame = Number(Object.keys(sounds).find(key =>
    sounds[key].some(([frequency]) => frequency === terminalTone)));
  const releasedFrames = extended ? terminalButtons.length : 1;
  const restartFrame = terminalFrame + heldAtEnd + releasedFrames + 1;
  const serveFrame = restartFrame + heldAfterRestart + 2;
  const visual = frame => hashes.subarray(frame * 32, (frame + 1) * 32);
  if (!(pads[terminalFrame] & 1) || !pads.subarray(terminalFrame + 1).equals(restartPads(extended)) ||
      visual(terminalFrame).equals(visual(0)))
    throw new Error(name + ' is missing its held-fire restart inputs or terminal screen');
  if (visual(serveFrame).equals(visual(0)))
    throw new Error(name + ' is still on the ready screen after the fresh serve press');
  for (let frame = terminalFrame + 1; frame < serveFrame; ++frame) {
    const expected = frame < restartFrame ? terminalFrame : 0;
    if (sounds[frame]?.length || !visual(frame).equals(visual(expected)))
      throw new Error(name + ' held-fire restart output differs at frame ' + frame);
  }
  return { terminalFrame, heldAtEnd, ...(extended && { releasedFrames }), restartFrame, heldAfterRestart, serveFrame };
}

function checkLifeLossServes(pads, hashes, sounds) {
  const framesWithTone = frequency => Object.entries(sounds)
    .filter(([, calls]) => calls.some(call => call[0] === frequency)).map(([frame]) => Number(frame));
  const losses = framesWithTone(110), serves = framesWithTone(480);
  if (losses.length !== 3 || serves.length !== 4)
    throw new Error('Expected three life losses, three serves and a serve after game over');
  return losses.slice(0, 2).map((lossFrame, i) => {
    const releaseFrame = lossFrame + heldAfterLoss + 1;
    const serveFrame = releaseFrame + 1;
    if (serves[i] >= lossFrame || !pads.subarray(serves[i], lossFrame + 1).every(pad => pad & 1) ||
        serves[i + 1] !== serveFrame || pads[releaseFrame] !== 0 || !(pads[serveFrame] & 1))
      throw new Error('Life-loss trajectory must release X before serving again');
    const docked = hashes.subarray(32 * lossFrame, 32 * (lossFrame + 1));
    for (let frame = lossFrame + 1; frame <= releaseFrame; ++frame) {
      if ((frame < releaseFrame && pads[frame] !== 1) || sounds[frame]?.length ||
          !docked.equals(hashes.subarray(32 * frame, 32 * (frame + 1))))
        throw new Error('Life-loss hold changed the docked screen or emitted a sound at frame ' + frame);
    }
    if (docked.equals(hashes.subarray(32 * serveFrame, 32 * (serveFrame + 1))))
      throw new Error('Life-loss serve did not leave the ready screen');
    return { remainingLives: 2 - i, lossFrame, releaseFrame, serveFrame };
  });
}

// Version 1 archives may predate policySeed. Their recorded inputs remain authoritative.
export function regressionOrigins({ origin, additionalOrigins = [] }) {
  if (!Array.isArray(additionalOrigins) || (additionalOrigins.length &&
      (origin?.kind !== 'external-replay' || additionalOrigins.some(other => other?.kind !== 'external-replay'))))
    throw new Error('Invalid additional regression origins');
  return origin ? [origin, ...additionalOrigins] : [];
}

export function roundCycleSources(trace) {
  return regressionOrigins(trace).filter(origin => origin.roundCycleFailure)
    .map(origin => ({ sourceRun: origin.run, ...origin.roundCycleFailure,
      ...(origin.failure?.roundHistory && { roundHistory: origin.failure.roundHistory }) }));
}

export function checkPaddleGridPolicy(suite) {
  const grid = suite.paddleGrid;
  if (grid !== undefined && (suite.version === 2 || grid?.version !== 1 || !/^[a-f0-9]{64}$/.test(grid.referenceSha256)))
    throw new Error('Invalid development paddle grid policy');
}

export function readReplaySuite(suite) {
  if (suite) {
    checkPaddleGridPolicy(suite);
    validateHostReset(suite);
  }
  if (
    ![1, 2, 3].includes(suite?.version) ||
    (suite.terminalReleasePolicy !== undefined && (suite.terminalReleasePolicy !== terminalReleasePolicy || suite.lifeLossPolicy !== lifeLossPolicy)) ||
    (suite.lifeLossPolicy !== undefined && (suite.lifeLossPolicy !== lifeLossPolicy || suite.restartPolicy !== restartPolicy)) ||
    !Number.isInteger(suite.seed) ||
    suite.seed < 0 ||
    suite.seed > 0xffffffff
  )
    throw new Error('Invalid replay version or seed');
  for (const key of Object.keys(suite)) {
    if (key.endsWith('Policy') && (!Object.hasOwn(replayPolicies, key) || suite[key] !== replayPolicies[key]))
      throw new Error('Unknown replay policy for ' + key);
  }
  const required = new Set(['clear', 'lose', 'mixed']);
  if (suite.wallLossPolicy) required.add('wall-loss');
  if (suite.paddlePolicy === paddlePolicy) required.add('paddle');
  if (suite.extraButtonPolicy === extraButtonPolicy) required.add('extra-buttons');
  if (suite.version === 2) {
    required.add('stress');
    if (suite.stressButtonPolicy) required.add('stress-six');
  }
  if (suite.openingPolicy === openingPolicy) for (const name of openingInputs.keys()) required.add(name);
  if (suite.paddleContactPolicy === paddleContactPolicy) for (const name of paddleContacts.keys()) required.add(name);
  if (suite.cornerPolicy === cornerPolicy) for (const name of corners.keys()) required.add(name);
  if (suite.version === 3) {
    const baseCount = required.size;
    if (suite.seed !== 2731 || !Array.isArray(suite.cases) || suite.cases.length <= baseCount)
      throw new Error('Expected development replay with regression cases');
    for (let i = 1; i <= suite.cases.length - baseCount; i++) required.add('regression-' + i);
  }
  if (!Array.isArray(suite.cases) || suite.cases.length !== required.size)
    throw new Error('Expected replay cases: ' + [...required].join(', '));
  return suite.cases.map(({ name, policySeed, frames, inputs, visuals, sounds, counts, origin, additionalOrigins }) => {
    if (!required.delete(name)) throw new Error('Unexpected or duplicate replay case: ' + name);
    if (!Number.isSafeInteger(frames) || frames < 1)
      throw new Error(name + ' has an invalid frame count');
    const pads = decodeFrames(inputs, frames, name + ' inputs');
    if (pads.some(hasReservedButtons)) throw new Error(name + ' contains reserved gamepad bits');
    const hashes = decodeFrames(visuals, 32 * frames, name + ' visuals');
    const totals = new Map();
    if (!sounds || typeof sounds !== 'object' || Array.isArray(sounds))
      throw new Error(name + ' is missing its sound timeline');
    for (const [key, events] of Object.entries(sounds)) {
      const frame = Number(key);
      if (
        !Number.isSafeInteger(frame) ||
        frame < 0 ||
        frame >= frames ||
        String(frame) !== key ||
        !Array.isArray(events) ||
        events.length > maxToneCallsPerFrame
      )
        throw new Error(name + ' has an invalid sound entry at frame ' + key);
      for (const event of events) {
        if (!validToneCall(event))
          throw new Error(name + ' has an invalid tone at frame ' + key);
        totals.set(event[0], (totals.get(event[0]) || 0) + 1);
      }
    }
    if (
      !counts ||
      Object.keys(counts).length !== totals.size ||
      [...totals].some(([frequency, total]) => counts[frequency] !== total)
    )
      throw new Error(name + ' sound totals disagree with its timeline');
    let restart, paddle, lifeLosses;
    if (name.startsWith('regression-')) {
      const origins = regressionOrigins({ origin, additionalOrigins });
      const inputSha256 = sha256(pads);
      if (!origins.length) throw new Error('Invalid regression origin or input prefix');
      for (const source of origins) {
        if (source.failure?.roundHistory !== undefined && (!source.roundCycleFailure || source.case !== 'minimized'))
          throw new Error('Reduced round history requires its original round-cycle location');
        if (source.roundCycleFailure !== undefined &&
            (source.kind !== 'external-replay' || !['stress', 'minimized'].includes(source.case) || source.seed !== null ||
             !Number.isSafeInteger(source.roundCycleFailure?.sourceFrame) ||
             (source.case === 'stress' ? source.roundCycleFailure.sourceFrame !== frames - 1 : source.roundCycleFailure.sourceFrame < frames - 1)))
          throw new Error('Invalid round-cycle regression origin');
        if (source.brickObservation !== undefined && (source.kind !== 'external-replay' || !['stress', 'minimized'].includes(source.case) ||
            source.seed !== null || source.brickObservation?.frame !== frames - 1 || source.failure?.channel !== 'pixel'))
          throw new Error('Invalid regression brick observation');
        if (source.acceptanceSource !== undefined && (source.kind !== 'external-replay' || source.seed !== null ||
            !['minimized', 'stress'].includes(source.case) ||
            (source.acceptanceSource?.seed >>> 0) !== source.acceptanceSource?.seed))
          throw new Error('Invalid layout acceptance regression origin');
        checkPaddleRegression(source.case, source.paddleTrial, pads);
        const seedValid = Number.isInteger(source.seed) && source.seed >= 0 && source.seed <= 0xffffffff;
        const validSource = source.kind === 'external-replay'
          ? validExternalInput(source.case, source.seed, source.acceptanceCase, pads, source.inputPolicy, source.browser, source.auxiliaryButtons) &&
            /^[0-9a-f]{64}$/.test(source.candidateSha256) && source.failure?.stage === 'replay' &&
            source.failure.frame === frames - 1 && source.failure.pad === pads[frames - 1]
          : source.kind === undefined && source.auxiliaryButtons === undefined && (['clear', 'lose', 'mixed', 'paddle', 'stress', 'stress-six', 'extra-buttons', 'wall-loss'].includes(source.case) || openingInputs.has(source.case) || corners.has(source.case) || paddleContacts.has(source.case)) && seedValid;
        if (!validSource || typeof source.run !== 'string' || !source.run ||
            source.frame !== frames - 1 || source.inputSha256 !== inputSha256)
          throw new Error('Invalid regression origin or input prefix');
      }
    } else if (name === 'extra-buttons') {
      if (policySeed !== ((suite.seed + 5) >>> 0) || !extraButtonInputs(policySeed).equals(pads))
        throw new Error('Six-button trajectory differs from its seeded inputs');
    } else if (name === 'wall-loss') {
      if (!pads.equals(wallLossInputs)) throw new Error('Wall and loss inputs differ from their recorded controls');
      checkWallLossSounds(sounds);
    } else if (paddleContacts.has(name)) {
      const { inputs, crossing } = paddleContacts.get(name);
      if (!pads.equals(inputs)) throw new Error('Paddle contact inputs differ for ' + name);
      for (let frame = crossing.crossingFrame - 2; frame < frames; frame++)
        if (!isDeepStrictEqual(sounds[frame] ?? [], contactTones(crossing, frame)))
          throw new Error('Paddle contact tones differ for ' + name + ' at frame ' + frame);
    } else if (corners.has(name)) {
      const { inputs, impactFrame } = corners.get(name);
      const wall = [160, 2, 20, 2];
      if (!pads.equals(inputs) || !isDeepStrictEqual(sounds[impactFrame], [wall, wall]))
        throw new Error('Corner trajectory differs from its controls or two impact sounds: ' + name);
    } else if (openingInputs.has(name)) {
      const expected = openingInputs.get(name);
      const serveFrame = expected[0] & 1 ? 0 : 3;
      if (!pads.equals(expected) || totals.size !== 1 || totals.get(480) !== 1 || sounds[serveFrame]?.[0]?.[0] !== 480)
        throw new Error('Opening trajectory differs from its held inputs or serve frame: ' + name);
    } else if (name === 'paddle') {
      paddle = paddleTrace((suite.seed + 4) >>> 0);
      if (policySeed !== ((suite.seed + 4) >>> 0) || !paddle.inputs.equals(pads) || totals.size)
        throw new Error('Paddle trajectory differs from its seeded boundary checks');
    } else if (name === 'stress' || name === 'stress-six') {
      if (name === 'stress-six') {
        const plain = suite.cases.find(c => c.name === 'stress');
        if (!plain || visuals !== plain.visuals || !isDeepStrictEqual(sounds, plain.sounds))
          throw new Error('Six-button stress reference differs from its paired three-button output');
      }
      if (frames !== stressFrames || policySeed !== ((suite.seed + 3) >>> 0) ||
          !validExternalInput('acceptance', suite.seed, name, pads))
        throw new Error('Stress trajectory differs from its seeded inputs');
    } else if (name === 'mixed') {
      if (frames !== mixedSteps + 1) throw new Error('Incomplete mixed-input trajectory');
      const policy = suite.version === 2 || suite.restartPolicy || suite.paddlePolicy ? 'mixed-eight' : undefined;
      if (((suite.version === 2 || policySeed !== undefined) && policySeed !== ((suite.seed + 2) >>> 0)) ||
          !validExternalInput('acceptance', suite.seed, name, pads, policy))
        throw new Error('Mixed acceptance trajectory differs from its seeded inputs');
    } else {
      const complete =
        name === 'clear'
          ? totals.get(660) === 18 && totals.get(880) === 1
          : totals.get(110) === 3 && totals.get(80) === 1;
      const readyAgain = frames >= 3 && hashes.subarray(-96, -64).equals(hashes.subarray(0, 32));
      if (!complete || !readyAgain || !sounds[frames - 1]?.some(([frequency]) => frequency === 480))
        throw new Error(name + ' is missing its terminal or restart sequence');
      if (suite.restartPolicy === restartPolicy) restart = checkHeldRestart(name, pads, hashes, sounds, suite.terminalReleasePolicy === terminalReleasePolicy);
      if (name === 'lose' && suite.lifeLossPolicy === lifeLossPolicy) lifeLosses = checkLifeLossServes(pads, hashes, sounds);
    }
    return { name, frames, inputs: pads, hashes, sounds, ...(paddleContacts.has(name) && { paddleContact: paddleContacts.get(name).crossing }),
      ...(restart && { restart }), ...(paddle && { paddle }), ...(lifeLosses && { lifeLosses }) };
  });
}
