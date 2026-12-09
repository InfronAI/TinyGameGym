#include "../json.hpp"
#include <algorithm>
#include <deque>

Json game(const Json& input) {
    const Number max_hp = input["playerHp"].number;
    Number hp = max_hp, enemy = input["enemyHp"].number, charge = 0;
    const auto& cards = input["cards"];
    std::deque<std::string> deck;
    for (const auto& card : input["deck"].list) deck.push_back(card.text);
    std::vector<std::string> hand, discard;
    std::vector<Json> played;
    const auto draw = [&](Number amount) {
        for (Number draw_index = 0; draw_index < amount; ++draw_index) {
            if (deck.empty()) {
                deck.assign(discard.begin(), discard.end());
                discard.clear();
            }
            if (deck.empty()) break;
            hand.push_back(std::move(deck.front()));
            deck.pop_front();
        }
    };
    for (const auto& turn : input["turns"].list) {
        Number energy = 3, shield = 0;
        draw(turn["draw"].number);
        std::vector<Json> actions;
        for (const auto& action : turn["plays"].list) {
            const auto from_hand = std::find(hand.begin(), hand.end(), action.text);
            if (from_hand == hand.end()) continue;
            const auto& card = cards[action.text];
            if (card["cost"].number > energy) continue;
            energy -= card["cost"].number;
            hand.erase(from_hand);
            actions.push_back(action);
            const auto& effect = card["effect"].text;
            const Number amount = card["amount"].number;
            if (effect == "pulse") {
                enemy = std::max<Number>(0, enemy - amount - charge);
                charge = 0;
            } else if (effect == "guard") {
                shield += amount;
            } else if (effect == "charge") {
                charge += amount;
            } else if (effect == "heal") {
                hp = std::min(max_hp, hp + amount);
            } else {
                draw(amount);
            }
            discard.push_back(action.text);
            if (!enemy) break;
        }
        played.emplace_back(std::move(actions));
        if (!enemy) break;
        hp = std::max<Number>(0, hp - std::max<Number>(0, turn["attack"].number - shield));
        if (!hp) break;
    }
    return object({{"playerHp", hp}, {"enemyHp", enemy}, {"charge", charge}, {"played", std::move(played)},
                   {"hand", std::vector<Json>(hand.begin(), hand.end())},
                   {"deck", std::vector<Json>(deck.begin(), deck.end())},
                   {"discard", std::vector<Json>(discard.begin(), discard.end())}});
}
