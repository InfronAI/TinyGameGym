#include "../json.hpp"
#include <array>
#include <queue>
#include <tuple>

Json game(const Json& input) {
    using Position = std::pair<Number, Number>;
    using PathKey = std::tuple<int, int, std::vector<int>>;
    using Pending = std::pair<PathKey, Position>;
    const auto position = [](const Json& point) { return Position{point[0].number, point[1].number}; };
    const auto start = position(input["start"]);
    const auto goal = position(input["goal"]);
    const int fuel = input["fuel"].integer();
    constexpr std::array<Position, 6> directions{{{1,0},{1,-1},{0,-1},{-1,0},{-1,1},{0,1}}};
    std::map<Position, int> tiles;
    for (const auto& tile : input["tiles"].list) tiles[position(tile)] = tile[2].integer();
    std::priority_queue<Pending, std::vector<Pending>, std::greater<Pending>> queue;
    std::map<Position, PathKey> best;
    queue.emplace(best[start], start);
    while (!queue.empty()) {
        auto [key, point] = queue.top();
        queue.pop();
        if (key != best.at(point)) continue;
        const auto& [cost, moves, route] = key;
        if (point == goal) {
            auto [q, r] = start;
            std::vector<Json> path{array({q, r})};
            for (int direction : route) {
                q += directions[direction].first;
                r += directions[direction].second;
                path.push_back(array({q, r}));
            }
            return object({{"cost", cost}, {"path", std::move(path)}});
        }
        for (int direction = 0; direction < 6; ++direction) {
            const auto [dq, dr] = directions[direction];
            const Position next{point.first + dq, point.second + dr};
            auto tile = tiles.find(next);
            if (tile == tiles.end() || cost + tile->second > fuel) continue;
            auto candidate = PathKey{cost + tile->second, moves + 1, route};
            std::get<2>(candidate).push_back(direction);
            auto prior = best.find(next);
            if (prior == best.end() || candidate < prior->second) {
                best[next] = candidate;
                queue.emplace(std::move(candidate), next);
            }
        }
    }
    return object({{"cost", {}}, {"path", array()}});
}
