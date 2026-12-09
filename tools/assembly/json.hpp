#pragma once

#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <initializer_list>
#include <map>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

using Number = int64_t;

struct Json {
    enum Type { Null, Boolean, Integer, String, Array, Object };
    Type type = Null;
    Number number = 0;
    std::string text;
    std::vector<Json> list;
    std::map<std::string, Json> fields;

    Json() = default;
    Json(bool value) : type(Boolean), number(value) {}
    Json(int value) : Json(Number(value)) {}
    Json(Number value) : type(Integer), number(value) {}
    Json(const char* value) : Json(std::string(value)) {}
    Json(std::string value) : type(String), text(std::move(value)) {}
    Json(std::vector<Json> value) : type(Array), list(std::move(value)) {}
    Json(std::map<std::string, Json> value) : type(Object), fields(std::move(value)) {}

    const Json& operator[](size_t index) const { return list[index]; }
    const Json& operator[](int index) const { return list[index]; }
    const Json& operator[](const char* key) const { return fields.at(key); }
    const Json& operator[](const std::string& key) const { return fields.at(key); }
    int integer() const { return static_cast<int>(number); }
};

inline Json array(std::initializer_list<Json> items = {}) {
    return std::vector<Json>(items);
}

inline Json object(std::initializer_list<std::pair<const std::string, Json>> fields = {}) {
    return std::map<std::string, Json>(fields);
}

inline void append_utf8(std::string& out, unsigned cp) {
    if (cp < 128) {
        out += char(cp);
    } else if (cp < 2048) {
        out += char(0xc0 | (cp >> 6));
        out += char(0x80 | (cp & 63));
    } else if (cp < 65536) {
        out += char(0xe0 | (cp >> 12));
        out += char(0x80 | ((cp >> 6) & 63));
        out += char(0x80 | (cp & 63));
    } else {
        out += char(0xf0 | (cp >> 18));
        out += char(0x80 | ((cp >> 12) & 63));
        out += char(0x80 | ((cp >> 6) & 63));
        out += char(0x80 | (cp & 63));
    }
}

struct JsonParser {
    const char* cursor;

    void skip_whitespace() {
        while (*cursor && *cursor <= ' ' && *cursor >= 0) ++cursor;
    }

    bool take(char token) {
        skip_whitespace();
        if (*cursor != token) return false;
        ++cursor;
        return true;
    }

    void expect(char token) {
        if (!take(token)) std::abort();
    }

    unsigned hex4() {
        unsigned value = 0;
        for (int i = 0; i < 4; ++i) {
            const unsigned ch = *cursor++;
            value = value * 16 + (ch <= '9' ? ch - '0' : (ch | 32) - 'a' + 10);
        }
        return value;
    }

    std::string parse_string() {
        expect('"');
        std::string value;
        while (*cursor && *cursor != '"') {
            const char ch = *cursor++;
            if (ch != '\\') {
                value += ch;
                continue;
            }
            switch (*cursor++) {
                case '"': value += '"'; break;
                case '\\': value += '\\'; break;
                case '/': value += '/'; break;
                case 'b': value += '\b'; break;
                case 'f': value += '\f'; break;
                case 'n': value += '\n'; break;
                case 'r': value += '\r'; break;
                case 't': value += '\t'; break;
                case 'u': {
                    unsigned cp = hex4();
                    if (cp >= 0xd800 && cp <= 0xdbff) {
                        expect('\\');
                        expect('u');
                        cp = 0x10000 + ((cp - 0xd800) << 10) + (hex4() - 0xdc00);
                    }
                    append_utf8(value, cp);
                    break;
                }
                default: std::abort();
            }
        }
        expect('"');
        return value;
    }

    Json parse() {
        skip_whitespace();
        if (*cursor == '"') return parse_string();
        if (*cursor == 'n') { cursor += 4; return {}; }
        if (*cursor == 't') { cursor += 4; return true; }
        if (*cursor == 'f') { cursor += 5; return false; }

        if (take('[')) {
            std::vector<Json> items;
            if (!take(']')) {
                do { items.push_back(parse()); } while (take(','));
                expect(']');
            }
            return items;
        }

        if (take('{')) {
            std::map<std::string, Json> fields;
            if (!take('}')) {
                do {
                    std::string key = parse_string();
                    expect(':');
                    fields.insert_or_assign(std::move(key), parse());
                } while (take(','));
                expect('}');
            }
            return fields;
        }

        char* end;
        const Number value = std::strtoll(cursor, &end, 10);
        if (end == cursor) std::abort();
        cursor = end;
        return value;
    }
};

inline void write_string(std::string& out, const std::string& value) {
    static constexpr char hex[] = "0123456789abcdef";
    out += '"';
    for (unsigned char ch : value) {
        if (ch == '"' || ch == '\\') out += '\\';
        if (ch < 32) {
            out += "\\u00";
            out += hex[ch >> 4];
            out += hex[ch & 15];
        } else {
            out += char(ch);
        }
    }
    out += '"';
}

inline void serialize(std::string& out, const Json& value) {
    switch (value.type) {
        case Json::Null: out += "null"; return;
        case Json::Boolean: out += value.number ? "true" : "false"; return;
        case Json::Integer: out += std::to_string(value.number); return;
        case Json::String: write_string(out, value.text); return;
        case Json::Array:
            out += '[';
            for (const auto& element : value.list) {
                if (&element != &value.list.front()) out += ',';
                serialize(out, element);
            }
            out += ']';
            return;
        case Json::Object:
            out += '{';
            for (auto it = value.fields.begin(); it != value.fields.end(); ++it) {
                if (it != value.fields.begin()) out += ',';
                write_string(out, it->first);
                out += ':';
                serialize(out, it->second);
            }
            out += '}';
            return;
    }
}
