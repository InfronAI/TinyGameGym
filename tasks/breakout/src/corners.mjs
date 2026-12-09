// These controls start from rest and steer successive paddle returns into a top corner.
// Keep three frames after impact to observe both components of the outgoing velocity.
const release = 0, fire = 1, left = 16, right = 32;
function corner(wallX, inward, holds) {
  const inputs = Buffer.concat(holds.map(([pad, frames]) => Buffer.alloc(frames, pad)));
  return { inputs, impactFrame: inputs.length - 4, wallX, inward };
}

export const corners = new Map([
  ['corner-left', corner(4, 1, [
    [release, 1], [right, 6], [fire, 1], [right, 12], [release, 70],
    [left, 27], [release, 147], [right, 6], [release, 160],
  ])],
  ['corner-right', corner(153, -1, [
    [release, 1], [right, 11], [fire, 1], [left, 2], [release, 90],
    [left, 6], [release, 160],
  ])],
]);

export function checkCornerBall(host, trace, frame) {
  const steps = frame - trace.impactFrame + 1;
  if (steps < 0) return;
  const x = trace.wallX + steps * trace.inward, y = 17 + 2 * steps;
  for (let row = y; row < y + 3; row++)
    for (let col = x; col < x + 3; col++)
      if (host.pixel(col, row) !== 3)
        throw new Error('Reference corner rebound differs at frame ' + frame);
}
