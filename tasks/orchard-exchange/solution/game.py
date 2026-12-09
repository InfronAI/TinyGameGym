import json
import sys

def solve(data):
    book = {}
    fills = []
    for index, event in enumerate(data["events"]):
        if "cancel" in event:
            book.pop(event["cancel"], None)
            continue
        side = event["side"]
        sign = 1 if side == "buy" else -1
        quantity = event["quantity"]
        eligible = sorted(
            (entry for entry in book.values()
             if entry["side"] != side and sign * (event["price"] - entry["price"]) >= 0),
            key=lambda entry: (sign * entry["price"], entry["index"]),
        )
        for entry in eligible:
            if quantity == 0:
                break
            traded = min(quantity, entry["quantity"])
            fills.append({"maker": entry["id"], "taker": event["id"],
                          "price": entry["price"], "quantity": traded})
            quantity -= traded
            entry["quantity"] -= traded
            if not entry["quantity"]:
                del book[entry["id"]]
        if quantity:
            book[event["id"]] = {**event, "quantity": quantity, "index": index}

    def remaining(side, direction):
        entries = sorted((entry for entry in book.values() if entry["side"] == side),
                         key=lambda entry: (direction * entry["price"], entry["index"]))
        return [{key: entry[key] for key in ("id", "price", "quantity")} for entry in entries]

    return {"fills": fills, "bids": remaining("buy", -1), "asks": remaining("sell", 1)}

if __name__ == "__main__":
    print(json.dumps(solve(json.load(sys.stdin)), separators=(",", ":")))
