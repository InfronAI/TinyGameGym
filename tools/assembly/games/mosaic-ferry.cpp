#include "../json.hpp"

Json game(const Json& input) {
    using Position = std::pair<int, int>;
    struct Tile { std::string id; int rotation; };
    const int width = input["width"].integer(), height = input["height"].integer();
    const auto& tiles = input["tiles"];
    std::map<Position, Tile> board;
    constexpr int dx[] = {0, 1, 0, -1};
    constexpr int dy[] = {-1, 0, 1, 0};
    std::vector<Json> scores;
    Number total = 0;
    for (const auto& move : input["moves"].list) {
        const int x = move["x"].integer(), y = move["y"].integer();
        const int rotation = move["rotation"].integer();
        const auto& tile = move["tile"].text;
        if (x < 0 || x >= width || y < 0 || y >= height || board.count({x, y})) {
            scores.emplace_back();
            continue;
        }
        int neighbors = 0;
        bool matches = true;
        for (int d = 0; d < 4; ++d) {
            auto adjacent = board.find({x + dx[d], y + dy[d]});
            if (adjacent == board.end()) continue;
            ++neighbors;
            const auto& other = adjacent->second;
            matches &= tiles[tile][(d + 4 - rotation) % 4].text ==
                       tiles[other.id][(d + 6 - other.rotation) % 4].text;
        }
        if (!matches || (!board.empty() && neighbors == 0)) {
            scores.emplace_back();
            continue;
        }
        board.emplace(Position{x, y}, Tile{tile, rotation});
        int points = neighbors;
        for (int top = y - 1; top <= y; ++top) {
            for (int left = x - 1; left <= x; ++left) {
                if (board.count({left, top}) && board.count({left + 1, top}) &&
                    board.count({left, top + 1}) && board.count({left + 1, top + 1})) points += 3;
            }
        }
        scores.emplace_back(points);
        total += points;
    }
    std::vector<Json> rows;
    for (int y = 0; y < height; ++y) {
        std::vector<Json> row;
        for (int x = 0; x < width; ++x) {
            auto tile = board.find({x, y});
            row.push_back(tile == board.end() ? Json() : Json(tile->second.id));
        }
        rows.emplace_back(std::move(row));
    }
    return object({{"scores", std::move(scores)}, {"total", total}, {"board", std::move(rows)}});
}
