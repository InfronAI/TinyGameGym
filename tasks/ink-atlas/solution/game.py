import json
import sys

def solve(data):
    width, height, padding = data["width"], data["height"], data["padding"]
    occupied = [0] * height
    placed = []
    omitted = []

    def find(sprite):
        variants = [(sprite["w"], sprite["h"], False)]
        if sprite["rotate"] and sprite["w"] != sprite["h"]:
            variants.append((sprite["h"], sprite["w"], True))
        for y in range(height):
            for x in range(width):
                for w, h, rotated in variants:
                    end_y = y + h + 2 * padding
                    padded_w = w + 2 * padding
                    if x + padded_w > width or end_y > height:
                        continue
                    mask = ((1 << padded_w) - 1) << x
                    if any(occupied[row] & mask for row in range(y, end_y)):
                        continue
                    for row in range(y, end_y):
                        occupied[row] |= mask
                    return {"id": sprite["id"], "x": x + padding, "y": y + padding,
                            "w": w, "h": h, "rotated": rotated}

    for sprite in sorted(data["sprites"], key=lambda item: (-item["w"] * item["h"], item["id"])):
        location = find(sprite)
        if location is None:
            omitted.append(sprite["id"])
        else:
            placed.append(location)
    return {"placed": placed, "omitted": omitted}

if __name__ == "__main__":
    print(json.dumps(solve(json.load(sys.stdin)), separators=(",", ":")))
