#include "../json.hpp"
#include <algorithm>
#include <tuple>

Json game(const Json& input) {
    using Timing = std::tuple<Number, int, int>;
    const auto offset = input["offset"].number;
    const auto& notes = input["notes"].list;
    const auto& presses = input["presses"].list;
    std::vector<Timing> order;
    std::vector<int> state(notes.size());  // zero for pending, one for hit, two for missed
    for (size_t i = 0; i < presses.size(); ++i) {
        order.emplace_back(presses[i][0].number + offset, i, presses[i][1].integer());
    }
    std::sort(order.begin(), order.end());
    std::vector<Json> hits, misses, strays;
    int score = 0, combo = 0, best_combo = 0;
    for (const auto [time, index, lane] : order) {
        Timing best{91, 0, -1};
        for (size_t i = 0; i < notes.size(); ++i) {
            if (state[i]) continue;
            const Number timestamp = notes[i][0].number;
            if (timestamp < time - 90) {
                state[i] = 2;
                combo = 0;
                continue;
            }
            const auto error = std::abs(timestamp - time);
            if (notes[i][1].integer() != lane || error > 90) continue;
            best = std::min(best, Timing(error, timestamp, i));
        }
        const auto [error, timestamp, note] = best;
        if (note < 0) {
            strays.push_back(index);
            combo = 0;
            continue;
        }
        state[note] = 1;
        ++combo;
        best_combo = std::max(best_combo, combo);
        score += (error <= 24 ? 100 : 60) + 5 * (combo - 1);
        hits.push_back(array({index, note, error <= 24 ? "perfect" : "good"}));
    }
    for (size_t i = 0; i < notes.size(); ++i) {
        if (state[i] != 1) misses.emplace_back(Number(i));
    }
    return object({{"hits", std::move(hits)}, {"misses", std::move(misses)}, {"strays", std::move(strays)},
                   {"score", score}, {"bestCombo", best_combo}});
}
