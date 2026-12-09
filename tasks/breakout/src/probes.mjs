export const currentProbeVersion = 5;

// Public examples for the proposer and the exhaustive, independent development oracle.
export function* probeInputs(name) {
  if (name === 'brick_color') {
    for (let i = 0; i < 18; ++i)
      yield { args: [i], expected: 1 + ((Math.floor(i / 6) + (i % 6)) % 2) };
  } else if (name === 'spark_radius') {
    for (let t = 0; t <= 6; ++t) yield { args: [t], expected: t ? 8 - t : 0 };
  } else if (name === 'wall_velocity') {
    for (let x = 4; x <= 153; ++x)
      for (const dx of [-1, 1]) {
        yield {
          args: [x, dx],
          expected: (x === 4 && dx === -1) || (x === 153 && dx === 1) ? -dx : dx,
        };
      }
  } else throw new Error('Unknown probe ' + name);
}
export const probes = ['wall_velocity', 'brick_color', 'spark_radius'];
export const probeExports = probes.map((name) => '-Wl,--export=' + name);

