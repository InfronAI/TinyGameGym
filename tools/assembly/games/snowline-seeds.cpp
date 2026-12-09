#include "../json.hpp"

Json game(const Json& input) {
    const int width = input["width"].integer(), height = input["height"].integer();
    const unsigned rock = input["rock"].integer(), cache = input["cache"].integer();
    uint32_t state = static_cast<uint32_t>(input["seed"].number);
    const auto draw = [&] { return state = 1664525u * state + 1013904223u; };
    std::vector<std::string> grid(height, std::string(width, '\0'));
    std::vector<Json> route;
    int x = 0, y = 0;
    for (;;) {
        route.push_back(array({x, y}));
        grid[y][x] = 'o';
        if (x == width - 1 && y == height - 1) break;
        if (y == height - 1 || (x < width - 1 && ((draw() >> 16) & 1) == 0)) ++x;
        else ++y;
    }
    for (auto& row : grid) {
        for (char& cell : row) {
            if (cell) continue;
            const unsigned roll = draw() % 100;
            cell = roll < rock ? '#' : roll < rock + cache ? 'c' : '.';
        }
    }
    grid[0][0] = 'S';
    grid.back().back() = route.size() == 1 ? 'X' : 'E';
    std::vector<Json> rows(grid.begin(), grid.end());
    return object({{"grid", std::move(rows)}, {"route", std::move(route)}});
}
