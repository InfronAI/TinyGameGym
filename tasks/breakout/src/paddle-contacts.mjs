// Ball and paddle coordinates are the leftmost screen pixels. Each pair uses
// the same serve and moves the paddle by one pixel at the crossing.
const fire = 1, left = 16, right = 32;
export const paddleContactPolicy = 'paddle-contact-v1';
const paddleTone = [320, 4, 40, 0];

function contact(crossingFrame, ballX, paddleX, incomingDx, holds) {
  const inputs = Buffer.alloc(crossingFrame + 4);
  let frame = 0;
  for (const [pad, count] of holds) {
    inputs.fill(pad, frame, frame + count);
    frame += count;
  }
  const offset = ballX - paddleX;
  const hit = offset >= -2 && offset < 24;
  const outgoingDx = hit ? (offset < 11 ? -1 : 1) : incomingDx;
  return { inputs, crossing: { crossingFrame, ballX, paddleX, incomingDx, outgoingDx, hit } };
}

export const paddleContacts = new Map([
  ['paddle-left-miss', contact(88, 128, 131, -1, [[right, 6], [fire, 1], [right, 15]])],
  ['paddle-left-hit', contact(88, 128, 130, -1, [[right, 6], [fire, 1], [left, 28], [right, 42]])],
  ['paddle-center-left', contact(88, 142, 132, 1, [[left, 6], [fire, 1], [right, 28]])],
  ['paddle-center-right', contact(88, 142, 131, 1, [[left, 6], [fire, 1], [right, 27]])],
  ['paddle-right-hit', contact(82, 146, 123, -1, [[fire, 1], [right, 22], [left, 3]])],
  ['paddle-right-miss', contact(82, 146, 122, -1, [[fire, 1], [right, 18]])],
]);

export function contactTones(crossing, frame) {
  return crossing.hit && frame === crossing.crossingFrame ? [paddleTone] : [];
}

export function checkPaddleContact(host, crossing, frame) {
  const { crossingFrame, ballX, paddleX, incomingDx, outgoingDx, hit } = crossing;
  const dt = frame - crossingFrame;
  if (dt < -2) return;
  const x = ballX + dt * (dt < 0 ? incomingDx : outgoingDx);
  const y = dt < 0 || !hit ? 141 + 2 * dt : 137 - 2 * dt;
  // Check the entire lower court strip, including the paddle behind the ball on a miss.
  for (let row = 131; row <= 149; row++) {
    for (let col = 4; col < 156; col++) {
      const onBall = col >= x && col < x + 3 && row >= y && row < y + 3;
      const highlight = row === 142 && col >= paddleX + 2 && col < paddleX + 22;
      const onPaddle = row >= 143 && row <= 145 && col >= paddleX && col < paddleX + 24;
      const color = onBall || highlight ? 3 : onPaddle ? 1 : 0;
      if (host.pixel(col, row) !== color)
        throw new Error('Paddle crossing differs at frame ' + frame + ', pixel (' + col + ', ' + row + ')');
    }
  }
}
