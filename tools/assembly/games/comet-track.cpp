#include "../json.hpp"
#include <algorithm>

Json game(const Json& input) {
    std::vector<int> walls;
    for (const auto& coordinate : input["walls"].list) walls.push_back(coordinate.integer());
    int position = input["position"].integer(), velocity = input["velocity"].integer();
    std::vector<Json> ticks;
    for (const auto& command : input["commands"].list) {
        velocity += command.integer();
        int remaining = std::abs(velocity);
        std::vector<Json> hits;
        if ((position == walls.front() && velocity < 0) || (position == walls.back() && velocity > 0)) {
            hits.emplace_back(position);
            velocity = -velocity;
        }
        if (remaining) {
            const int next = velocity > 0
                ? std::upper_bound(walls.begin(), walls.end(), position) - walls.begin()
                : std::lower_bound(walls.begin(), walls.end(), position) - walls.begin() - 1;
            int wall = next;
            while (remaining) {
                const int distance = std::abs(position - walls[wall]);
                if (distance > remaining) {
                    position += velocity > 0 ? remaining : -remaining;
                    break;
                }
                position = walls[wall];
                hits.emplace_back(position);
                remaining -= distance;
                velocity = -velocity;
                wall += velocity > 0 ? 1 : -1;
            }
        }
        ticks.push_back(object({{"position", position}, {"velocity", velocity}, {"hits", std::move(hits)}}));
    }
    return object({{"ticks", std::move(ticks)}});
}
