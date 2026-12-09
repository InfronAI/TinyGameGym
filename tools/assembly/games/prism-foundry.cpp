#include "../json.hpp"
#include <array>

Json game(const Json& input) {
    const auto& grid = input["grid"].list;
    const int width = grid.front().text.size(), height = grid.size();
    struct Ray { int x, y, direction, color; };
    std::vector<Ray> pending;
    for (const auto& source : input["sources"].list) {
        pending.push_back({source[0].integer(), source[1].integer(), source[2].integer(), source[3].integer()});
    }
    constexpr int dx[] = {0, 1, 0, -1};
    constexpr int dy[] = {-1, 0, 1, 0};
    constexpr int slash[] = {1, 0, 3, 2};
    constexpr int backslash[] = {3, 2, 1, 0};
    std::vector<int> lit(width * height);
    std::vector<bool> seen(width * height * 32);
    for (size_t index = 0; index < pending.size(); ++index) {
        auto [x, y, direction, color] = pending[index];
        if (x < 0 || x >= width || y < 0 || y >= height) continue;
        const char tile = grid[y].text[x];
        if (tile == '#') continue;
        const int cell = y * width + x;
        const int state = cell * 32 + direction * 8 + color;
        if (seen[state]) continue;
        seen[state] = true;
        lit[cell] |= color;
        if (tile == '/') direction = slash[direction];
        if (tile == '\\') direction = backslash[direction];
        if (tile == 'r') color &= 1;
        if (tile == 'g') color &= 2;
        if (tile == 'b') color &= 4;
        if (!color) continue;
        if (tile == '+') {
            const int turn = (direction + 1) % 4;
            pending.push_back({x + dx[turn], y + dy[turn], turn, color});
        }
        pending.push_back({x + dx[direction], y + dy[direction], direction, color});
    }
    int count = 0;
    std::vector<Json> sensors;
    for (int y = 0; y < height; ++y) {
        for (int x = 0; x < width; ++x) {
            const int color = lit[y * width + x];
            count += color != 0;
            if (grid[y].text[x] == '@') sensors.push_back(array({x, y, color}));
        }
    }
    return object({{"lit", count}, {"sensors", std::move(sensors)}});
}
