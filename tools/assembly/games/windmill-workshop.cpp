#include "../json.hpp"

using Inventory = std::map<std::string, Number>;

static bool acquire(const Json& recipes, Inventory& stock, Inventory& batches, const std::string& item, Number count) {
    Number amount = stock[item];
    if (amount < count) {
        auto found = recipes.fields.find(item);
        if (found == recipes.fields.end()) return false;
        const auto& recipe = found->second;
        const Number output = recipe["yield"].number;
        const Number required = (count - amount + output - 1) / output;
        for (const auto& [ingredient, quantity] : recipe["ingredients"].fields) {
            if (!acquire(recipes, stock, batches, ingredient, quantity.number * required)) return false;
        }
        amount += output * required;
        batches[item] += required;
    }
    stock[item] = amount - count;
    return true;
}

static Json positive(const Inventory& stock) {
    std::map<std::string, Json> result;
    for (const auto& [item, amount] : stock) {
        if (amount) result.emplace(item, amount);
    }
    return result;
}

Json game(const Json& input) {
    Inventory stock;
    for (const auto& [item, amount] : input["stock"].fields) stock[item] = amount.number;
    std::vector<Json> orders;
    for (const auto& order : input["orders"].list) {
        Inventory working = stock, batches;
        const bool ok = acquire(input["recipes"], working, batches, order["item"].text, order["count"].number);
        if (ok) stock = std::move(working);
        orders.push_back(object({{"ok", ok}, {"batches", ok ? positive(batches) : object()}}));
    }
    return object({{"stock", positive(stock)}, {"orders", std::move(orders)}});
}
