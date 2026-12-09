import { readFileSync } from 'node:fs';

function solve({width, height, seed, rock, cache}) {
    let state = seed;
    const draw = () => {
        state = (1664525 * state + 1013904223) >>> 0;
        return state;
    };
    const grid = Array.from({length: height}, () => Array(width).fill(null));
    const route = [];
    let x = 0;
    let y = 0;
    while (true) {
        route.push([x, y]);
        grid[y][x] = "o";
        if (x === width - 1 && y === height - 1) break;
        if (y === height - 1 || (x < width - 1 && ((draw() >>> 16) & 1) === 0)) x++;
        else y++;
    }
    for (const row of grid) {
        for (let column = 0; column < width; column++) {
            if (row[column] !== null) continue;
            const roll = draw() % 100;
            row[column] = roll < rock ? "#" : roll < rock + cache ? "c" : ".";
        }
    }
    grid[0][0] = "S";
    grid[height - 1][width - 1] = route.length === 1 ? "X" : "E";
    return {grid: grid.map(row => row.join("")), route};
}

console.log(JSON.stringify(solve(JSON.parse(readFileSync(0, 'utf8')))));
