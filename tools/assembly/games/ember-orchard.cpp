#include "../json.hpp"

Json game(const Json& input) {
    std::vector<std::string> board;
    for (const auto& row : input["grid"].list) board.push_back(row.text);
    constexpr int dx[] = {0, 1, 0, -1};
    constexpr int dy[] = {-1, 0, 1, 0};
    const int width = board.front().size(), height = board.size();
    std::vector<Json> ignitions;
    for (const auto& turn : input["turns"].list) {
        const auto& wind = turn["wind"].text;
        const auto downwind = std::string_view("NESW").find(wind);
        const int upwind = wind.empty() ? -1 : (downwind + 2) % 4;
        for (const auto& target : turn["water"].list) {
            char& cell = board[target[1].integer()][target[0].integer()];
            if (cell != 'A') cell = 'W';
        }
        auto next = board;
        int ignited = 0;
        for (int y = 0; y < height; ++y) {
            for (int x = 0; x < width; ++x) {
                const char tile = board[y][x];
                if (tile == 'F') next[y][x] = 'A';
                if (tile == 'W') next[y][x] = '.';
                if (tile != 'T') continue;
                int fires = 0;
                bool wind_fire = false;
                for (int direction = 0; direction < 4; ++direction) {
                    const int nx = x + dx[direction], ny = y + dy[direction];
                    if (nx < 0 || nx >= width || ny < 0 || ny >= height || board[ny][nx] != 'F') continue;
                    ++fires;
                    wind_fire |= direction == upwind;
                }
                if (fires >= 2 || wind_fire) {
                    next[y][x] = 'F';
                    ++ignited;
                }
            }
        }
        board = std::move(next);
        ignitions.push_back(ignited);
    }
    std::vector<Json> rows;
    for (auto& row : board) rows.emplace_back(std::move(row));
    return object({{"grid", std::move(rows)}, {"ignitions", std::move(ignitions)}});
}
