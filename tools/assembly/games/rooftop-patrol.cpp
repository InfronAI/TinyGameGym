#include "../json.hpp"
#include <algorithm>

struct Guard {
    std::string id;
    int x, y, energy, capacity;
};

Json game(const Json& input) {
    const auto& grid = input["grid"].list;
    const int width = grid.front().text.size(), height = grid.size();
    const int penalty = input["penalty"].integer();
    const int turns = input["turns"].integer();
    std::vector<Guard> guards;
    std::vector<bool> occupied(width * height);
    std::vector<int> visits(width * height);
    for (const auto& item : input["guards"].list) {
        const int x = item["x"].integer(), y = item["y"].integer();
        guards.push_back({item["id"].text, x, y, item["energy"].integer(), item["capacity"].integer()});
        occupied[y * width + x] = true;
        ++visits[y * width + x];
    }
    std::sort(guards.begin(), guards.end(), [](const Guard& a, const Guard& b) { return a.id < b.id; });
    constexpr int dx[] = {0, -1, 1, 0}, dy[] = {-1, 0, 0, 1};
    std::vector<Json> snapshots;
    for (int tick = 0; tick < turns; ++tick) {
        std::vector<Json> snapshot;
        for (auto& guard : guards) {
            int best = -1, best_score = 0;
            for (int d = 0; guard.energy && d < 4; ++d) {
                const int x = guard.x + dx[d], y = guard.y + dy[d], index = y * width + x;
                if (x < 0 || x >= width || y < 0 || y >= height || occupied[index] || grid[y].text[x] == '#') continue;
                const char tile = grid[y].text[x];
                const int score = (tile == '.' ? 0 : tile - '0') - penalty * visits[index];
                if (best < 0 || score > best_score) { best = index; best_score = score; }
            }
            if (best < 0) guard.energy = std::min(guard.capacity, guard.energy + 1);
            else {
                occupied[guard.y * width + guard.x] = false;
                occupied[best] = true;
                ++visits[best];
                guard.x = best % width;
                guard.y = best / width;
                --guard.energy;
            }
            snapshot.push_back(object({{"id", guard.id}, {"x", guard.x}, {"y", guard.y}, {"energy", guard.energy}}));
        }
        snapshots.emplace_back(std::move(snapshot));
    }
    std::vector<Json> counts;
    for (int y = 0; y < height; ++y) {
        counts.emplace_back(std::vector<Json>(visits.begin() + y * width, visits.begin() + (y + 1) * width));
    }
    return object({{"turns", std::move(snapshots)}, {"visits", std::move(counts)}});
}
