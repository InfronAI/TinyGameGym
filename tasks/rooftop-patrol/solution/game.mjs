import { readFileSync } from 'node:fs';

function solve({grid, guards, turns, penalty}) {
    const agents = [...guards].sort((a, b) => a.id < b.id ? -1 : Number(a.id !== b.id));
    const visits = grid.map(row => Array(row.length).fill(0));
    const key = (x, y) => y * grid[0].length + x;
    const occupied = new Set();
    const history = [];
    for (const guard of agents) {
        visits[guard.y][guard.x]++;
        occupied.add(key(guard.x, guard.y));
    }
    for (let turn = 0; turn < turns; turn++) {
        for (const guard of agents) {
            const {x, y} = guard;
            let best = null;
            if (guard.energy) {
                for (const [nx, ny] of [[x,y-1],[x-1,y],[x+1,y],[x,y+1]]) {
                    const cell = grid[ny]?.[nx];
                    if (cell === undefined || cell === "#" || occupied.has(key(nx,ny))) continue;
                    const score = (cell === "." ? 0 : Number(cell)) - penalty * visits[ny][nx];
                    if (!best || score > best.score) best = {nx,ny,score};
                }
            }
            if (best) {
                occupied.delete(key(x, y));
                occupied.add(key(best.nx, best.ny));
                visits[best.ny][best.nx]++;
                guard.x = best.nx;
                guard.y = best.ny;
                guard.energy--;
            } else {
                guard.energy = Math.min(guard.capacity, guard.energy + 1);
            }
        }
        history.push(agents.map(({id,x,y,energy}) => ({id,x,y,energy})));
    }
    return {turns: history, visits};
}

console.log(JSON.stringify(solve(JSON.parse(readFileSync(0, 'utf8')))));
