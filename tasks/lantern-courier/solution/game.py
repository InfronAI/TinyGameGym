import json
import sys

from heapq import heappush, heappop

def solve(data):
    tiles = {(q,r): c for q,r,c in data["tiles"]}
    start, goal = tuple(data["start"]), tuple(data["goal"])
    directions = [(1,0),(1,-1),(0,-1),(-1,0),(-1,1),(0,1)]
    initial = (0, 0, ())
    heap = [(initial, start)]
    best = {start: initial}
    while heap:
        key, pos = heappop(heap)
        if best[pos] != key:
            continue
        cost, moves, route = key
        if pos == goal:
            path = [start]
            for move in route:
                dq, dr = directions[move]
                q, r = path[-1]
                path.append((q+dq,r+dr))
            return {"cost": cost, "path": path}
        for direction, (dq,dr) in enumerate(directions):
            new = (pos[0]+dq,pos[1]+dr)
            if new not in tiles or cost + tiles[new] > data["fuel"]:
                continue
            candidate = cost+tiles[new], moves+1, route+(direction,)
            if new not in best or candidate < best[new]:
                best[new] = candidate
                heappush(heap, (candidate, new))
    return {"cost":None,"path":[]}

if __name__ == "__main__":
    print(json.dumps(solve(json.load(sys.stdin)), separators=(",", ":")))
