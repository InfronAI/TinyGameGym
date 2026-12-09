import json
import sys

from heapq import heapify, heappop, heappush

def solve(data):
    parents = {node: 0 for node in data["nodes"]}
    outgoing = {node: [] for node in parents}
    for edge in data["edges"]:
        outgoing[edge["from"]].append((edge["to"], edge["capacity"]))
        parents[edge["to"]] += 1
    for edges in outgoing.values():
        edges.sort()

    ready = [node for node, count in parents.items() if count == 0]
    heapify(ready)
    ordered = []
    while ready:
        node = heappop(ready)
        ordered.append(node)
        for child, _ in outgoing[node]:
            parents[child] -= 1
            if parents[child] == 0:
                heappush(ready, child)

    results = []
    for pulse in data["pulses"]:
        volume = {node: pulse.get(node, 0) for node in ordered}
        basins, spill, flows = {}, {}, []
        for node in ordered:
            amount = volume[node]
            if not amount:
                continue
            edges = outgoing[node]
            if not edges:
                basins[node] = amount
                continue
            capacity = sum(limit for _, limit in edges)
            allocated = min(amount, capacity)
            if amount > allocated:
                spill[node] = amount - allocated
            low, high = 0, max(limit for _, limit in edges)
            while low < high:
                middle = (low + high + 1) // 2
                if sum(min(middle, limit) for _, limit in edges) <= allocated:
                    low = middle
                else:
                    high = middle - 1
            remainder = allocated - sum(min(low, limit) for _, limit in edges)
            for target, limit in edges:
                units = min(low, limit)
                if remainder and units < limit:
                    units += 1
                    remainder -= 1
                if units:
                    volume[target] += units
                    flows.append({"from": node, "to": target, "units": units})
        flows.sort(key=lambda edge: (edge["from"], edge["to"]))
        results.append({"basins": basins, "spill": spill, "flows": flows})
    return {"pulses": results}

if __name__ == "__main__":
    print(json.dumps(solve(json.load(sys.stdin)), separators=(",", ":")))
