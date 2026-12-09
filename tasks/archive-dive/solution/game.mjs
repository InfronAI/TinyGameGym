import { readFileSync } from 'node:fs';

function counts(items) {
    const result = new Map();
    for (const item of items) result.set(item, (result.get(item) ?? 0) + 1);
    return result;
}
function solve({start, scenes, choices}) {
    const inventory = new Map();
    const used = new Set();
    const history = [];
    let scene = start;
    const hasItems = items => [...counts(items)].every(([item, quantity]) =>
        (inventory.get(item) ?? 0) >= quantity);
    for (const choice of choices) {
        const option = scenes[scene].find(entry => entry.key === choice);
        const stamp = JSON.stringify([scene, choice]);
        let status;
        if (!option) status = "unknown";
        else if (option.once && used.has(stamp)) status = "used";
        else if (!hasItems(option.needs) || !hasItems(option.take)) status = "missing";
        else {
            for (const item of option.take) inventory.set(item, inventory.get(item) - 1);
            for (const item of option.give) inventory.set(item, (inventory.get(item) ?? 0) + 1);
            if (option.once) used.add(stamp);
            scene = option.to;
            status = "ok";
        }
        history.push({choice, status, scene});
    }
    return {scene, inventory: Object.fromEntries([...inventory].filter(([,quantity]) => quantity)), history};
}

console.log(JSON.stringify(solve(JSON.parse(readFileSync(0, 'utf8')))));
