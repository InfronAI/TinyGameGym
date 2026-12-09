import json
import sys

from fractions import Fraction

def visible(grid, query):
    x0,y0,z0,x1,y1,z1 = query
    for y in range(min(y0,y1),max(y0,y1)+1):
        for x in range(min(x0,x1),max(x0,x1)+1):
            if (x,y) in ((x0,y0),(x1,y1)):
                continue
            lower, upper = Fraction(0), Fraction(1)
            for origin, target, cell in ((x0,x1,x),(y0,y1,y)):
                delta = target-origin
                if delta:
                    one = Fraction(2*(cell-origin)-1, 2*delta)
                    two = Fraction(2*(cell-origin)+1, 2*delta)
                    lower = max(lower,min(one,two))
                    upper = min(upper,max(one,two))
            if lower <= upper and grid[y][x] >= z0 + (z1-z0)*(lower if z1>=z0 else upper):
                return False
    return True

def solve(data):
    return {"clear":[visible(data["heights"], q) for q in data["queries"]]}

if __name__ == "__main__":
    print(json.dumps(solve(json.load(sys.stdin)), separators=(",", ":")))
