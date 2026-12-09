// Read the visible HUD independently of the cartridge's font and state layout.
const digits = [
  '75557',
  '26227',
  '71747',
  '71717',
  '55711',
  '74717',
  '74757',
  '71111',
  '75757',
  '75717',
];
function readDigit(host, x) {
  let glyph = '';
  for (let y = 5; y < 10; ++y) {
    let row = 0;
    for (let i = 0; i < 3; ++i) {
      const color = host.pixel(x + i, y);
      if (color !== 0 && color !== 2) return '?';
      row = 2 * row + Number(color === 2);
    }
    glyph += row;
  }
  const digit = digits.indexOf(glyph);
  return digit < 0 ? '?' : String(digit);
}

export function readScore(host) {
  return readDigit(host, 73) + readDigit(host, 77);
}

export function scoreDifference(reference, candidate) {
  const expected = readScore(reference), actual = readScore(candidate);
  if (expected !== actual) return { expected, actual };
}
