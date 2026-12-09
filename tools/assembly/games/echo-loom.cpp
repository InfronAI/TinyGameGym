#include "../json.hpp"
#include <algorithm>

static std::string encode(const std::vector<unsigned char>& bytes) {
    constexpr char alphabet[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    std::string out;
    for (size_t index = 0; index < bytes.size(); index += 3) {
        unsigned bits = unsigned(bytes[index]) << 16;
        if (index + 1 < bytes.size()) bits |= unsigned(bytes[index + 1]) << 8;
        if (index + 2 < bytes.size()) bits |= bytes[index + 2];
        out += alphabet[(bits >> 18) & 63];
        out += alphabet[(bits >> 12) & 63];
        out += index + 1 < bytes.size() ? alphabet[(bits >> 6) & 63] : '=';
        out += index + 2 < bytes.size() ? alphabet[bits & 63] : '=';
    }
    return out;
}

Json game(const Json& input) {
    const int count = input["samples"].integer();
    std::vector<int> mixed(count);
    for (const auto& voice : input["voices"].list) {
        const int start = voice["start"].integer(), length = voice["length"].integer();
        const int period = voice["period"].integer(), gain = voice["gain"].integer();
        const bool pulse = voice["wave"].text == "pulse";
        for (int index = start; index < std::min(count, start + length); ++index) {
            const int phase = (index - start) % period;
            if (pulse) mixed[index] += 2 * phase < period ? gain : -gain;
            else mixed[index] += gain * (period - 4 * std::abs(phase - period / 2)) / period;
        }
    }
    int peak = 0;
    std::vector<unsigned char> bytes;
    for (int sample : mixed) {
        const int clamped = std::clamp(sample, -32768, 32767);
        peak = std::max(peak, std::abs(clamped));
        const uint16_t encoded = clamped;
        bytes.push_back(encoded & 255);
        bytes.push_back(encoded >> 8);
    }
    return object({{"pcm", encode(bytes)}, {"peak", peak}});
}
