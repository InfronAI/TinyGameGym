import { isDeepStrictEqual } from 'node:util';

// Miss twice on the left, then serve with the paddle at x=54 so the ball
// reaches the right wall at the loss line. Repeat after restarting.
const left = 16, right = 32, fire = 1, idle = 0;
export const wallLossInputs = Buffer.concat([
  [left, 44], [fire, 1], [left, 90], [fire, 1], [left, 100],
  [right, 44], [left, 26], [fire, 1], [idle, 91], [fire, 1],
  [right, 22], [left, 26], [fire, 1], [idle, 92], [fire, 1],
].map(([pad, frames]) => Buffer.alloc(frames, pad)));

const wall = [160, 2, 20, 2], loss = [110, 12, 45, 2], over = [80, 22, 40, 1];
export function checkWallLossSounds(sounds) {
  for (const [frame, expected] of [[396, [wall, loss, over]], [397, []], [398, []],
    [537, [wall, loss]], [538, []], [539, []], [540, [[480, 4, 35, 0]]]]) {
    if (!isDeepStrictEqual(sounds[frame] ?? [], expected))
      throw new Error('Wall and loss sound sequence differs at frame ' + frame);
  }
}

export function checkWallLossApproach(host, frame) {
  if (frame !== 395 && frame !== 536) return;
  for (let y = 155; y < 158; y++) for (let x = 153; x < 156; x++) {
    if (host.pixel(x, y) !== 3) throw new Error('Ball missed the right wall at the loss line');
  }
}
