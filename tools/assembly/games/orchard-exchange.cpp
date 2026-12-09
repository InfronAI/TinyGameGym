#include "../json.hpp"
#include <algorithm>
#include <tuple>

struct Order {
    std::string id;
    bool buy;
    Number price;
    Number size;
    int index;
};

static bool preferred(const Order& left, const Order& right) {
    if (left.price == right.price) return left.index < right.index;
    return left.buy ? left.price > right.price : left.price < right.price;
}

Json game(const Json& input) {
    std::vector<Order> book;
    std::vector<Json> fills;
    int index = 0;
    for (const auto& event : input["events"].list) {
        auto cancel = event.fields.find("cancel");
        if (cancel != event.fields.end()) {
            book.erase(std::remove_if(book.begin(), book.end(), [&](const Order& order) {
                return order.id == cancel->second.text;
            }), book.end());
            continue;
        }
        Order incoming{event["id"].text, event["side"].text == "buy", event["price"].number,
                       event["quantity"].number, index++};
        std::vector<Order*> candidates;
        for (auto& maker : book) {
            if (incoming.buy == maker.buy) continue;
            if (incoming.buy ? incoming.price < maker.price : incoming.price > maker.price) continue;
            candidates.push_back(&maker);
        }
        std::sort(candidates.begin(), candidates.end(), [](const Order* a, const Order* b) { return preferred(*a, *b); });
        for (auto* maker : candidates) {
            if (!incoming.size) break;
            const Number size = std::min(incoming.size, maker->size);
            fills.push_back(object({{"maker", maker->id}, {"taker", incoming.id},
                                    {"price", maker->price}, {"quantity", size}}));
            incoming.size -= size;
            maker->size -= size;
        }
        book.erase(std::remove_if(book.begin(), book.end(), [](const Order& order) {
            return order.size == 0;
        }), book.end());
        if (incoming.size) book.push_back(std::move(incoming));
    }
    std::vector<Json> bids, asks;
    std::sort(book.begin(), book.end(), [](const Order& a, const Order& b) {
        return a.buy != b.buy ? a.buy : preferred(a, b);
    });
    for (auto& order : book) {
        (order.buy ? bids : asks).push_back(object({{"id", std::move(order.id)}, {"price", order.price},
                                                   {"quantity", order.size}}));
    }
    return object({{"fills", std::move(fills)}, {"bids", std::move(bids)}, {"asks", std::move(asks)}});
}
