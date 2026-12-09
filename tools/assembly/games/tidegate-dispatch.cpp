#include "../json.hpp"
#include <algorithm>
#include <tuple>

Json game(const Json& input) {
    using Priority = std::tuple<Number, int, std::string>;
    struct Vehicle { Priority priority; int load; };
    std::vector<Vehicle> waiting;
    for (const auto& vehicle : input["vehicles"].list) {
        waiting.push_back({{ -vehicle["priority"].number, vehicle["arrival"].integer(),
                             vehicle["id"].text}, vehicle["load"].integer()});
    }
    std::sort(waiting.begin(), waiting.end(), [](const Vehicle& a, const Vehicle& b) {
        return a.priority < b.priority;
    });
    const int period = input["period"].integer(), opening = input["open"].integer();
    const int horizon = input["horizon"].integer();
    std::vector<Json> departures, remaining;
    for (int now = 0; now < horizon;) {
        const int available = std::min(opening - now % period, horizon - now);
        auto next = std::find_if(waiting.begin(), waiting.end(), [&](const Vehicle& vehicle) {
            return std::get<1>(vehicle.priority) <= now && vehicle.load <= available;
        });
        if (next == waiting.end()) {
            ++now;
            continue;
        }
        departures.push_back(array({std::get<2>(next->priority), now, now + next->load}));
        now += next->load;
        waiting.erase(next);
    }
    for (auto& vehicle : waiting) remaining.emplace_back(std::move(std::get<2>(vehicle.priority)));
    std::sort(remaining.begin(), remaining.end(), [](const Json& a, const Json& b) { return a.text < b.text; });
    return object({{"departures", std::move(departures)}, {"waiting", std::move(remaining)}});
}
