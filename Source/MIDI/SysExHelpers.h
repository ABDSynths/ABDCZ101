#pragma once

#include <algorithm>
#include <cstdint>
#include <vector>

namespace CZ101::MIDI::detail
{

inline std::uint8_t decodeNibblePair(const std::uint8_t* payload, int& offset, int maxSize)
{
    if (offset + 2 > maxSize)
    {
        offset = maxSize;
        return 0;
    }
    std::uint8_t lowNibble  = payload[offset++] & 0x0F;
    std::uint8_t highNibble = payload[offset++] & 0x0F;
    return static_cast<std::uint8_t>((highNibble << 4) | lowNibble);
}

inline void encodeNibblePair(std::uint8_t value, std::vector<std::uint8_t>& data)
{
    data.push_back(value & 0x0F);
    data.push_back((value >> 4) & 0x0F);
}

inline float mapCZRateToNormalized(std::uint8_t rate)
{
    rate = std::min(rate, static_cast<std::uint8_t>(99));
    return static_cast<float>(rate) / 99.0f;
}

inline float mapCZDepth(std::uint8_t depthVal)
{
    depthVal = std::min(depthVal, static_cast<std::uint8_t>(99));
    return static_cast<float>(depthVal) / 99.0f;
}

inline std::uint8_t mapNormalizedToCZRate(float norm)
{
    int rate = static_cast<int>(norm * 99.0f);
    return static_cast<std::uint8_t>(std::clamp(rate, 0, 99));
}

} // namespace CZ101::MIDI::detail
