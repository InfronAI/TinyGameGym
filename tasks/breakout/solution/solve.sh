#!/bin/bash
set -euo pipefail
cd "${1:-/app}"
node <<'NODE'
const { readFileSync, writeFileSync } = require('node:fs');
const file = 'game.s';
let source = readFileSync(file, 'utf8');
for (const [low, high, offset] of [[1056297, 4242856, 4], [16754776, 15986395, 12]]) {
  const stores = [low, high].map((value, index) =>
    `\ti32.const\t0\n\ti32.const\t${value}\n\ti32.store\t${offset + 4 * index}`).join('\n');
  const packed = (BigInt(high) << 32n) | BigInt(low);
  if (!source.includes(stores)) throw new Error('Reference palette initialization changed');
  source = source.replace(stores, `\ti32.const\t0\n\ti64.const\t${packed}\n\ti64.store\t${offset}:p2align=2`);
}
writeFileSync(file, source);
NODE
