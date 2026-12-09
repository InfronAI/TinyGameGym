// Each life slot is a solid 5 x 4 rectangle. Read its whole area so a
// partially drawn slot cannot be mistaken for an intact life indicator.
function readSlot(host, left) {
  const color = host.pixel(left, 5);
  if (color !== 1 && color !== 2) return 'unreadable';
  for (let y = 5; y < 9; y++) for (let x = left; x < left + 5; x++) {
    if (host.pixel(x, y) !== color) return 'unreadable';
  }
  return color === 2 ? 'full' : 'empty';
}

export function readLifeDisplay(host) {
  const slots = [132, 139, 146].map(left => readSlot(host, left));
  const count = slots.filter(slot => slot === 'full').length;
  const valid = slots.every((slot, index) => slot === (index < count ? 'full' : 'empty'));
  return { count: valid ? count : null, slots };
}

export function lifeDisplayDifference(reference, candidate) {
  const expected = readLifeDisplay(reference), actual = readLifeDisplay(candidate);
  if (expected.slots.some((slot, i) => slot !== actual.slots[i])) return { expected, actual };
}

export function lifeDifferenceText({ expected, actual }) {
  const labels = { full: '亮', empty: '暗', unreadable: '无法辨认' };
  const describe = display => display.count === null ? '读数异常（' + display.slots.map(s => labels[s]).join('、') + '）' : display.count + ' 条';
  return '生命栏应为 ' + describe(expected) + '，实际为 ' + describe(actual);
}
