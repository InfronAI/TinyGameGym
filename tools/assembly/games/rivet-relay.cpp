#include "../json.hpp"
#include <algorithm>
#include <array>

using Positions = std::array<int, 2>;

static std::vector<Positions> simulate(int end, Positions start, const std::vector<Positions>& commands) {
    std::vector<Positions> frames;
    auto [a, b] = start;
    for (const auto [left, right] : commands) {
        const int p = std::clamp(a + left, 0, end), q = std::clamp(b + right, 0, end);
        if (p != q && (p != b || q != a)) {
            a = p;
            b = q;
        }
        frames.push_back({a, b});
    }
    return frames;
}

Json game(const Json& input) {
    const int end = input["length"].integer() - 1;
    const Positions start{input["starts"][0].integer(), input["starts"][1].integer()};
    std::vector<Positions> commands;
    for (const auto& pair : input["inputs"].list) commands.push_back({pair[0].integer(), pair[1].integer()});
    auto timeline = simulate(end, start, commands);
    std::vector<Json> revisions, frames;
    for (const auto& correction : input["corrections"].list) {
        commands[correction[0].integer()][correction[1].integer()] = correction[2].integer();
        auto updated = simulate(end, start, commands);
        int changes = 0;
        for (size_t index = 0; index < timeline.size(); ++index) changes += timeline[index] != updated[index];
        revisions.push_back(changes);
        timeline = std::move(updated);
    }
    for (const auto [a, b] : timeline) frames.push_back(array({a, b}));
    return object({{"revisions", std::move(revisions)}, {"frames", std::move(frames)}});
}
