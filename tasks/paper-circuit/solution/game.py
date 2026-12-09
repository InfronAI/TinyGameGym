import json
import sys

from collections import deque

def solve(data):
    hp = max_hp = data["playerHp"]
    enemy = data["enemyHp"]
    cards = data["cards"]
    deck, discard, hand = deque(data["deck"]),[],[]
    played = []
    charge = 0
    def draw(n):
        for _ in range(n):
            if not deck:
                deck.extend(discard)
                discard.clear()
            if not deck:
                break
            hand.append(deck.popleft())
    for turn in data["turns"]:
        draw(turn["draw"])
        energy, shield = 3, 0
        actions = []
        played.append(actions)
        for name in turn["plays"]:
            if name not in hand or cards[name]["cost"] > energy:
                continue
            card = cards[name]
            energy -= card["cost"]
            hand.remove(name)
            actions.append(name)
            effect, amount = card["effect"], card["amount"]
            if effect == "pulse":
                enemy = max(0,enemy-amount-charge)
                charge = 0
            elif effect == "guard": shield += amount
            elif effect == "charge": charge += amount
            elif effect == "heal": hp = min(max_hp,hp+amount)
            else: draw(amount)
            discard.append(name)
            if enemy == 0:
                break
        if enemy == 0:
            break
        hp = max(0,hp-max(0,turn["attack"]-shield))
        if hp == 0:
            break
    return {"playerHp":hp,"enemyHp":enemy,"charge":charge,"hand":hand,
            "deck":list(deck),"discard":discard,"played":played}

if __name__ == "__main__":
    print(json.dumps(solve(json.load(sys.stdin)), separators=(",", ":")))
