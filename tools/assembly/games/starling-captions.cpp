#include "../json.hpp"

static unsigned next_codepoint(std::string_view text, size_t& offset) {
    const unsigned first = static_cast<unsigned char>(text[offset++]);
    if (first < 128) return first;
    const int tail = first < 0xe0 ? 1 : first < 0xf0 ? 2 : 3;
    unsigned cp = first & (127 >> (tail + 1));
    for (int i = 0; i < tail; ++i) cp = (cp << 6) | (static_cast<unsigned char>(text[offset++]) & 63);
    return cp;
}

static int glyph_width(unsigned cp) {
    return (0x4e00 <= cp && cp <= 0x9fff) || (0x2600 <= cp && cp <= 0x27bf) ||
           (0x1f300 <= cp && cp <= 0x1faff) ? 2 : 1;
}

static std::vector<std::pair<std::string_view, int>> split_glyphs(std::string_view word) {
    std::vector<std::pair<std::string_view, int>> glyphs;
    for (size_t offset = 0; offset < word.size();) {
        const size_t start = offset;
        const auto cp = next_codepoint(word, offset);
        while (offset < word.size()) {
            size_t peek = offset;
            const unsigned follower = next_codepoint(word, peek);
            if (follower < 0x0300 || follower > 0x036f) break;
            offset = peek;
        }
        glyphs.emplace_back(word.substr(start, offset - start), glyph_width(cp));
    }
    return glyphs;
}

static void wrap(std::string_view paragraph, int width, std::vector<Json>& lines) {
    std::string line;
    int columns = 0;
    for (size_t start = 0; start < paragraph.size();) {
        size_t end = paragraph.find(' ', start);
        if (end == std::string_view::npos) end = paragraph.size();
        const auto word = paragraph.substr(start, end - start);
        start = end + 1;
        if (word.empty()) continue;
        const auto glyphs = split_glyphs(word);
        int count = 0;
        for (const auto& [glyph, advance] : glyphs) count += advance;
        if (!line.empty() && columns + 1 + count <= width) {
            line += ' ';
            line += word;
            columns += 1 + count;
            continue;
        }
        if (!line.empty()) {
            lines.emplace_back(std::move(line));
            line.clear(); columns = 0;
        }
        for (const auto& [glyph, advance] : glyphs) {
            if (!line.empty() && columns + advance > width) {
                lines.emplace_back(std::move(line));
                line.clear(); columns = 0;
            }
            line += glyph;
            columns += advance;
        }
    }
    lines.emplace_back(std::move(line));
}

Json game(const Json& input) {
    const int width = input["width"].integer(), limit = input["lines"].integer();
    std::vector<Json> pages;
    for (const auto& cue : input["cues"].list) {
        const std::string_view text = cue["text"].text;
        std::vector<Json> lines;
        for (size_t start = 0; start <= text.size();) {
            size_t end = text.find('\n', start);
            if (end == std::string_view::npos) end = text.size();
            wrap(text.substr(start, end - start), width, lines);
            start = end + 1;
        }
        const Number time = cue["start"].number, duration = cue["end"].number - time;
        const auto count = (lines.size() + limit - 1) / limit;
        for (size_t index = 0; index < count; ++index) {
            const auto end = std::min(lines.size(), (index + 1) * limit);
            pages.push_back(object({{"id", cue["id"]}, {"start", time + duration * Number(index) / Number(count)},
                {"end", time + duration * Number(index + 1) / Number(count)},
                {"lines", std::vector<Json>(lines.begin() + index * limit, lines.begin() + end)}}));
        }
    }
    return object({{"pages", std::move(pages)}});
}
