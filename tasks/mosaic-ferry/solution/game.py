import json
import sys

def solve(data):
    w,h = data["width"], data["height"]
    board = {}
    scores = []
    for move in data["moves"]:
        tile = move["tile"]
        x,y,rotation = move["x"],move["y"],move["rotation"]
        if (x,y) in board or not (0<=x<w and 0<=y<h):
            scores.append(None); continue
        sides = [data["tiles"][tile][(i-rotation)%4] for i in range(4)]
        neighbors = [(i,board.get((x+dx,y+dy))) for i,(dx,dy) in enumerate([(0,-1),(1,0),(0,1),(-1,0)])]
        contacts = [(i, item[1]) for i,item in neighbors if item]
        if (board and not contacts) or any(sides[i]!=edges[(i+2)%4] for i,edges in contacts):
            scores.append(None); continue
        board[x,y] = tile,sides
        squares = sum(all((qx+dx,qy+dy) in board for dx in range(2) for dy in range(2))
                      for qx in (x-1,x) for qy in (y-1,y))
        scores.append(len(contacts)+3*squares)
    return {"scores":scores,"total":sum(i for i in scores if i is not None),
            "board":[[board.get((x,y),(None,))[0] for x in range(w)] for y in range(h)]}

if __name__ == "__main__":
    print(json.dumps(solve(json.load(sys.stdin)), separators=(",", ":")))
