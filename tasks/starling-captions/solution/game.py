import json
import sys

import re

def glyph_width(glyph):
    first = ord(glyph[0])
    wide = (0x4E00 <= first <= 0x9FFF or 0x2600 <= first <= 0x27BF
            or 0x1F300 <= first <= 0x1FAFF)
    return 2 if wide else 1

def wrap(paragraph, width):
    lines, current, size = [], "", 0
    for word in filter(None, paragraph.split(" ")):
        glyphs = re.findall(r"[^\u0300-\u036f][\u0300-\u036f]*", word)
        length = sum(map(glyph_width, glyphs))
        if current and size + 1 + length <= width:
            current += " " + word
            size += 1 + length
            continue
        if current:
            lines.append(current)
            current, size = "", 0
        for glyph in glyphs:
            advance = glyph_width(glyph)
            if current and size + advance > width:
                lines.append(current)
                current, size = "", 0
            current += glyph
            size += advance
    return [*lines, current]

def solve(data):
    pages = []
    for cue in data["cues"]:
        wrapped = [line for paragraph in cue["text"].split("\n") for line in wrap(paragraph, data["width"])]
        page_size = data["lines"]
        count = (len(wrapped) + page_size - 1) // page_size
        duration = cue["end"] - cue["start"]
        for index in range(count):
            pages.append({"id": cue["id"], "start": cue["start"] + duration * index // count,
                          "end": cue["start"] + duration * (index + 1) // count,
                          "lines": wrapped[index * page_size:(index + 1) * page_size]})
    return {"pages": pages}

if __name__ == "__main__":
    print(json.dumps(solve(json.load(sys.stdin)), separators=(",", ":")))
