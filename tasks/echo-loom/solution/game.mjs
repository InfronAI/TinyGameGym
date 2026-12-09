import { readFileSync } from 'node:fs';

function solve({samples, voices}) {
    const mixed = new Int32Array(samples);
    for (const {start, length, period, gain, wave} of voices) {
        const end = Math.min(samples, start + length);
        for (let index = start; index < end; index++) {
            const phase = (index - start) % period;
            if (wave === "pulse") {
                mixed[index] += 2 * phase < period ? gain : -gain;
            } else {
                const shape = period - 4 * Math.abs(phase - Math.floor(period / 2));
                mixed[index] += Math.trunc(gain * shape / period);
            }
        }
    }
    const buffer = Buffer.alloc(samples * 2);
    let peak = 0;
    for (let index = 0; index < samples; index++) {
        const sample = Math.max(-32768, Math.min(32767, mixed[index]));
        buffer.writeInt16LE(sample, index * 2);
        peak = Math.max(peak, Math.abs(sample));
    }
    return {pcm: buffer.toString("base64"), peak};
}

console.log(JSON.stringify(solve(JSON.parse(readFileSync(0, 'utf8')))));
