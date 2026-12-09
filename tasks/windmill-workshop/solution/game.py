import json
import sys

def solve(data):
    stock = dict(data["stock"])
    recipes = data["recipes"]
    results = []
    for order in data["orders"]:
        working = dict(stock)
        batches = {}

        def acquire(item, count):
            available = working.get(item, 0)
            if available < count:
                recipe = recipes.get(item)
                if recipe is None:
                    return False
                output = recipe["yield"]
                required = (count - available + output - 1) // output
                for ingredient, quantity in sorted(recipe["ingredients"].items()):
                    if not acquire(ingredient, quantity * required):
                        return False
                available += output * required
                batches[item] = batches.get(item, 0) + required
            working[item] = available - count
            return True

        ok = acquire(order["item"], order["count"])
        if ok:
            stock = working
        results.append({"ok": ok, "batches": batches if ok else {}})
    return {"stock": {item: count for item, count in stock.items() if count}, "orders": results}

if __name__ == "__main__":
    print(json.dumps(solve(json.load(sys.stdin)), separators=(",", ":")))
