export function readBricks(host) {
  let mask = 0, count = 0;
  for (let i = 0; i < 18; i++) {
    const color = host.pixel(27 + 24 * (i % 6), 35 + 10 * Math.floor(i / 6));
    if (color === 1 || color === 2) {
      mask |= 1 << i;
      count++;
    }
  }
  return { mask, count };
}

export function brickRows(mask) {
  return Array.from({ length: 3 }, (_, row) =>
    Array.from({ length: 6 }, (_, col) => mask & (1 << (6 * row + col)) ? '#' : '.').join(''));
}

// Observe the reference screen and sounds only. A disappearing board sample can also be
// covered by the ball, so require a single removed brick and its exact impact tone together.
export function trackBrickSpark() {
  let previousMask = 0, hit;
  return (host, tones, frame) => {
    const { mask } = readBricks(host);
    const removed = previousMask & ~mask;
    if (tones.some(([f, d, v, flags]) => f === 660 && d === 5 && v === 40 && flags === 1)) {
      hit = undefined;
      if (removed && !(removed & (removed - 1)) && !(mask & ~previousMask)) {
        hit = { frame, brick: 31 - Math.clz32(removed), won: mask === 0 &&
          tones.some(([f, d, v, flags]) => f === 880 && d === 18 && v === 45 && flags === 0) };
      }
    } else if (hit && (hit.won ? mask !== 0 : frame - hit.frame >= 6)) {
      hit = undefined;
    }
    previousMask = mask;
    return hit;
  };
}

export function sparkPixelDifference(reference, candidate, hit, frame) {
  if (!hit) return;
  const x = 19 + 24 * (hit.brick % 6), y = 33 + 10 * Math.floor(hit.brick / 6);
  const radius = hit.won ? 2 : 2 + frame - hit.frame;
  const marks = [[x - radius, y], [x - radius + 1, y], [x + radius, y], [x + radius + 1, y],
    [x, y - radius], [x, y - radius + 1], [x, y + radius], [x, y + radius + 1]];
  if (!marks.every(([col, row]) => reference.pixel(col, row) === 3)) return;
  let changedNearbyPixels = 0;
  for (let row = y - 7; row <= y + 8; ++row) for (let col = x - 7; col <= x + 8; ++col) {
    if (reference.pixel(col, row) !== candidate.pixel(col, row)) ++changedNearbyPixels;
  }
  if (!changedNearbyPixels) return;
  const changedMarkerPixels = marks.filter(([col, row]) => candidate.pixel(col, row) !== 3).length;
  return { hitFrame: hit.frame, framesSinceHit: frame - hit.frame, brick: hit.brick,
    center: { x, y }, radius, changedNearbyPixels, changedMarkerPixels };
}

export function sparkDifferenceText({ hitFrame, framesSinceHit, center, radius, changedNearbyPixels, changedMarkerPixels }) {
  return '参考游戏第 ' + hitFrame + ' 帧击砖，经过 ' + framesSinceHit + ' 帧，火花中心 (' + center.x + ', ' + center.y +
    ')，半径 ' + radius + '，附近变化 ' + changedNearbyPixels + ' 个像素，其中 ' + changedMarkerPixels + ' 个在参考火花笔画上';
}

export function brickObservationOf(result) {
  if (result.stage !== 'replay' || result.channel !== 'pixel' || result.brickMask === undefined) return;
  const { frame, brickMask: mask, x, y, expected, actual, score } = result;
  return { frame, kind: 'brick-layout', mask, rows: brickRows(mask), pixel: { x, y, expected, actual }, ...(score && { score }) };
}
