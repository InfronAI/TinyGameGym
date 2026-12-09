#include "../json.hpp"
#include <algorithm>
#include <set>

static bool has_items(const std::map<std::string, Number>& inventory, const Json& items) {
    std::map<std::string, Number> demand;
    for (const auto& item : items.list) ++demand[item.text];
    for (const auto& [item, quantity] : demand) {
        auto available = inventory.find(item);
        if (available == inventory.end() || available->second < quantity) return false;
    }
    return true;
}

Json game(const Json& input) {
    const auto& scenes = input["scenes"];
    std::map<std::string, Number> inventory;
    std::set<std::pair<std::string, std::string>> used;
    std::string scene = input["start"].text;
    std::vector<Json> history;
    for (const auto& choice : input["choices"].list) {
        const auto& options = scenes[scene].list;
        auto option = std::find_if(options.begin(), options.end(), [&](const Json& entry) {
            return entry["key"].text == choice.text;
        });
        const auto stamp = std::pair{scene, choice.text};
        const char* status;
        if (option == options.end()) status = "unknown";
        else if ((*option)["once"].number && used.count(stamp)) status = "used";
        else if (!has_items(inventory, (*option)["needs"]) || !has_items(inventory, (*option)["take"])) status = "missing";
        else {
            for (const auto& item : (*option)["take"].list) --inventory[item.text];
            for (const auto& item : (*option)["give"].list) ++inventory[item.text];
            if ((*option)["once"].number) used.insert(stamp);
            scene = (*option)["to"].text;
            status = "ok";
        }
        history.push_back(object({{"choice", choice}, {"status", status}, {"scene", scene}}));
    }
    std::map<std::string, Json> final_inventory;
    for (const auto& [key, quantity] : inventory) {
        if (quantity) final_inventory.emplace(key, quantity);
    }
    return object({{"scene", std::move(scene)}, {"inventory", std::move(final_inventory)}, {"history", std::move(history)}});
}
