#include "json.hpp"

Json game(const Json& input);

int main() {
    std::string input;
    char buffer[8192];
    while (const size_t count = std::fread(buffer, 1, sizeof(buffer), stdin)) {
        input.append(buffer, count);
    }
    JsonParser parser{input.c_str()};
    std::string output;
    serialize(output, game(parser.parse()));
    output += '\n';
    return std::fwrite(output.data(), 1, output.size(), stdout) != output.size();
}
