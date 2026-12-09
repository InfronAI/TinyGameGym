import { readFileSync } from 'node:fs';

function solve({walls, position, velocity, commands}) {
    const ticks = [];
    for (const acceleration of commands) {
        velocity += acceleration;
        let remaining = Math.abs(velocity);
        const hits = [];
        let wall = velocity > 0
            ? walls.findIndex(coordinate => coordinate > position)
            : walls.findLastIndex(coordinate => coordinate < position);
        if (remaining && wall < 0) {
            hits.push(position);
            velocity = -velocity;
            wall = velocity > 0 ? 1 : walls.length - 2;
        }
        while (remaining) {
            const distance = Math.abs(position - walls[wall]);
            if (distance > remaining) {
                position += Math.sign(velocity) * remaining;
                break;
            }
            position = walls[wall];
            hits.push(position);
            remaining -= distance;
            velocity = -velocity;
            wall += Math.sign(velocity);
        }
        ticks.push({position, velocity, hits});
    }
    return {ticks};
}

console.log(JSON.stringify(solve(JSON.parse(readFileSync(0, 'utf8')))));
