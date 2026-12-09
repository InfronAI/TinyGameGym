// WebAssembly.Module.exports provides names and kinds. Native WebAssembly linking also
// checks argument and result types, which JavaScript calls would otherwise coerce.
function signature(parameters, results) {
  const i32 = 0x7f;
  const type = [1, 0x60, parameters, ...Array(parameters).fill(i32), results, ...Array(results).fill(i32)];
  return new WebAssembly.Module(Uint8Array.from([
    0, 97, 115, 109, 1, 0, 0, 0,
    1, type.length, ...type,          // One function type.
    2, 7, 1, 1, 109, 1, 102, 0, 0,   // Import m.f with that type.
    7, 5, 1, 1, 102, 0, 0,          // Export the imported function as f.
  ]));
}

const entry = signature(0, 0), unary = signature(1, 1), binary = signature(2, 1);
const sound = signature(4, 0);
export const maxToneCallsPerFrame = 64;
export const validToneCall = call => Array.isArray(call) && call.length === 4 && call.every(n => n === (n | 0));
const releaseExports = { start: entry, update: entry };
const probeExports = { ...releaseExports, wall_velocity: binary, brick_color: unary, spark_radius: unary };

export function checkExportNames(module, probing) {
  const required = probing ? probeExports : releaseExports;
  const exports = WebAssembly.Module.exports(module);
  const unexpected = exports.find(e => !Object.hasOwn(required, e.name) || e.kind !== 'function');
  if (unexpected) throw new Error('Unexpected cartridge export: ' + unexpected.kind + ' ' + unexpected.name);
  for (const name of Object.keys(required))
    if (!exports.some(e => e.name === name)) throw new Error('Missing cartridge function: ' + name);
}

export function checkExportTypes(exports, probing) {
  for (const [name, type] of Object.entries(probing ? probeExports : releaseExports)) {
    try {
      new WebAssembly.Instance(type, { m: { f: exports[name] } });
    } catch (error) {
      if (!(error instanceof WebAssembly.LinkError)) throw error;
      throw new Error('Wrong WebAssembly function signature: ' + name);
    }
  }
}

export function typedTone(callback) {
  return new WebAssembly.Instance(sound, { m: { f: callback } }).exports.f;
}
