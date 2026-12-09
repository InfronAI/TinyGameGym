#include "../json.hpp"
#include <algorithm>
#include <optional>

struct Sprite { std::string id; int width, height; bool rotatable; };

static std::optional<Json> place(std::vector<uint64_t>& rows, int width, int padding, const Sprite& sprite) {
    const int height = rows.size();
    for (int y = 0; y < height; ++y) {
        for (int x = 0; x < width; ++x) {
            for (int orientation = 0; orientation <= int(sprite.rotatable); ++orientation) {
                const int w = orientation ? sprite.height : sprite.width;
                const int h = orientation ? sprite.width : sprite.height;
                const int end = y + h + 2 * padding, padded = w + 2 * padding;
                if (x + padded > width || end > height) continue;
                const uint64_t mask = ((uint64_t(1) << padded) - 1) << x;
                if (std::any_of(rows.begin() + y, rows.begin() + end, [&](uint64_t row) { return (row & mask) != 0; })) {
                    continue;
                }
                for (int row = y; row < end; ++row) rows[row] |= mask;
                return object({{"id", sprite.id}, {"x", x + padding}, {"y", y + padding},
                               {"w", w}, {"h", h}, {"rotated", orientation != 0}});
            }
        }
    }
    return {};
}

Json game(const Json& input) {
    const int width = input["width"].integer(), height = input["height"].integer();
    const int padding = input["padding"].integer();
    std::vector<Sprite> sprites;
    for (const auto& item : input["sprites"].list) {
        sprites.push_back({item["id"].text, item["w"].integer(), item["h"].integer(), item["rotate"].number != 0});
    }
    std::sort(sprites.begin(), sprites.end(), [](const Sprite& a, const Sprite& b) {
        const int area_a = a.width * a.height, area_b = b.width * b.height;
        return area_a == area_b ? a.id < b.id : area_a > area_b;
    });
    std::vector<Json> placed, omitted;
    std::vector<uint64_t> rows(height);
    for (const auto& sprite : sprites) {
        auto location = place(rows, width, padding, sprite);
        if (location) placed.push_back(std::move(*location));
        else omitted.emplace_back(sprite.id);
    }
    return object({{"placed", std::move(placed)}, {"omitted", std::move(omitted)}});
}
