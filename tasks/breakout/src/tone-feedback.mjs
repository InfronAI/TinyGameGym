// Report the first differing call in the ordered WASM-4 tone stream for one frame.
import { isDeepStrictEqual as equal } from 'node:util';

const parameters = ['frequency', 'duration', 'volume', 'flags'];

export function describeToneDifference(example) {
  if (example?.channel !== 'tone') return undefined;
  const { expected, actual } = example;
  let index = 0;
  while (index < expected.length && index < actual.length && equal(expected[index], actual[index])) index++;
  if (index === expected.length && index === actual.length) return undefined;
  let endExpected = expected.length, endActual = actual.length;
  while (endExpected > index && endActual > index && equal(expected[endExpected - 1], actual[endActual - 1])) {
    endExpected--;
    endActual--;
  }
  const before = expected.slice(index, endExpected), after = actual.slice(index, endActual);
  const detail = { index, expectedCount: expected.length, actualCount: actual.length, before, after };
  if (!after.length) return { ...detail, kind: 'missing' };
  if (!before.length) return { ...detail, kind: 'extra' };
  if (before.length === 1 && after.length === 1) {
    const changes = parameters.flatMap((name, i) => before[0][i] === after[0][i] ? [] :
      [{ name, expected: before[0][i], actual: after[0][i] }]);
    return { ...detail, kind: 'parameters', changes };
  }
  const sorted = calls => calls.map(call => call.join(',')).sort();
  return { ...detail, kind: equal(sorted(before), sorted(after)) ? 'reordered' : 'sequence' };
}

export function toneDifferenceText(detail) {
  const position = '第 ' + (detail.index + 1) + ' 条音效指令';
  if (detail.kind === 'parameters')
    return position + '的 ' + detail.changes.map(c => c.name + ' 从 ' + c.expected + ' 变为 ' + c.actual).join('，');
  if (detail.kind === 'missing') return '从' + position + '起缺少 ' + JSON.stringify(detail.before);
  if (detail.kind === 'extra') return '从' + position + '起多出 ' + JSON.stringify(detail.after);
  if (detail.kind === 'reordered') return '从' + position + '起顺序不同 · ' + JSON.stringify(detail.before) + ' → ' + JSON.stringify(detail.after);
  return '从' + position + '起序列不同 · ' + JSON.stringify(detail.before) + ' → ' + JSON.stringify(detail.after);
}
