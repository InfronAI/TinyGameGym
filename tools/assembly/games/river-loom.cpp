#include "../json.hpp"
#include <algorithm>
#include <set>
#include <tuple>

Json game(const Json& input) {
    using Edge = std::pair<std::string, Number>;
    std::map<std::string, int> parents;
    std::map<std::string, std::vector<Edge>> outgoing;
    for (const auto& node : input["nodes"].list) parents[node.text] = 0;
    for (const auto& edge : input["edges"].list) {
        outgoing[edge["from"].text].emplace_back(edge["to"].text, edge["capacity"].number);
        ++parents[edge["to"].text];
    }
    for (auto& [source, edges] : outgoing) std::sort(edges.begin(), edges.end());
    std::set<std::string> ready;
    for (const auto& [node, count] : parents) if (!count) ready.insert(node);
    std::vector<std::string> topology;
    while (!ready.empty()) {
        auto node = *ready.begin();
        ready.erase(ready.begin());
        topology.push_back(node);
        for (const auto& [target, capacity] : outgoing[node]) {
            if (--parents[target] == 0) ready.insert(target);
        }
    }
    std::vector<Json> results;
    for (const auto& pulse : input["pulses"].list) {
        std::map<std::string, Number> water;
        for (const auto& [node, volume] : pulse.fields) water[node] = volume.number;
        std::map<std::string, Json> basins, spill;
        std::vector<std::tuple<std::string, std::string, Number>> delivered;
        for (const auto& node : topology) {
            const Number amount = water[node];
            if (!amount) continue;
            const auto& edges = outgoing[node];
            if (edges.empty()) {
                basins.emplace(node, amount);
                continue;
            }
            Number high = 0, low = 0, capacity = 0;
            for (const auto& [target, limit] : edges) {
                high = std::max(high, limit);
                capacity += limit;
            }
            const Number allotted = std::min(amount, capacity);
            if (amount > allotted) spill.emplace(node, amount - allotted);
            const auto sum = [&](Number rounds) {
                Number total = 0;
                for (const auto& [target, limit] : edges) total += std::min(rounds, limit);
                return total;
            };
            while (low < high) {
                const Number middle = (low + high + 1) / 2;
                if (sum(middle) <= allotted) low = middle;
                else high = middle - 1;
            }
            Number remainder = allotted - sum(low);
            for (const auto& [target, limit] : edges) {
                Number units = std::min(low, limit);
                if (remainder && units < limit) { ++units; --remainder; }
                if (!units) continue;
                water[target] += units;
                delivered.emplace_back(node, target, units);
            }
        }
        std::sort(delivered.begin(), delivered.end());
        std::vector<Json> flows;
        for (auto& [from, to, units] : delivered) {
            flows.push_back(object({{"from", std::move(from)}, {"to", std::move(to)}, {"units", units}}));
        }
        results.push_back(object({{"basins", std::move(basins)}, {"spill", std::move(spill)}, {"flows", std::move(flows)}}));
    }
    return object({{"pulses", std::move(results)}});
}
