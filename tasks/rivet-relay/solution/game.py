import json
import sys

def simulate(length, starts, commands):
    a,b = starts
    frames = []
    for u,v in commands:
        p,q = min(length-1,max(0,a+u)),min(length-1,max(0,b+v))
        if p != q and (p,q) != (b,a):
            a,b = p,q
        frames.append([a,b])
    return frames

def solve(data):
    commands = [list(pair) for pair in data["inputs"]]
    size = data["length"]
    starts = data["starts"]
    history = simulate(size, starts, commands)
    revisions = []
    for tick, player, command in data["corrections"]:
        commands[tick][player] = command
        current = simulate(size, starts, commands)
        revisions.append(sum(a!=b for a,b in zip(history,current)))
        history = current
    return {"revisions":revisions,"frames":history}

if __name__ == "__main__":
    print(json.dumps(solve(json.load(sys.stdin)), separators=(",", ":")))
