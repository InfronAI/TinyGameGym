#include "../json.hpp"
#include <algorithm>

struct Ratio {
    Number numerator;
    Number denominator;

    Ratio(Number n, Number d) : numerator(d > 0 ? n : -n), denominator(std::abs(d)) {}

    bool operator<(const Ratio& other) const {
        return numerator * other.denominator < other.numerator * denominator;
    }
};

static void clip(Ratio& low, Ratio& high, int origin, int target, int cell) {
    if (origin == target) return;
    const Ratio first(2 * (cell - origin) - 1, 2 * (target - origin));
    const Ratio last(2 * (cell - origin) + 1, 2 * (target - origin));
    low = std::max(low, std::min(first, last));
    high = std::min(high, std::max(first, last));
}

static bool visible(const Json& grid, const Json& query) {
    const int x0 = query[0].integer(), y0 = query[1].integer(), z0 = query[2].integer();
    const int x1 = query[3].integer(), y1 = query[4].integer(), z1 = query[5].integer();
    for (int y = std::min(y0, y1); y <= std::max(y0, y1); ++y) {
        for (int x = std::min(x0, x1); x <= std::max(x0, x1); ++x) {
            if ((x == x0 && y == y0) || (x == x1 && y == y1)) continue;
            Ratio low(0, 1), high(1, 1);
            clip(low, high, x0, x1, x);
            clip(low, high, y0, y1, y);
            if (high < low) continue;
            const Ratio& nearest = z1 >= z0 ? low : high;
            if ((grid[y][x].number - z0) * nearest.denominator >= (z1 - z0) * nearest.numerator) return false;
        }
    }
    return true;
}

Json game(const Json& input) {
    std::vector<Json> clear;
    for (const auto& query : input["queries"].list) clear.push_back(visible(input["heights"], query));
    return object({{"clear", std::move(clear)}});
}
