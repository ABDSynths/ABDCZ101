#pragma once

#include <cmath>

namespace CZ101::Core
{

inline float fastTanh(float x) noexcept
{
    if (std::abs(x) < 1e-9f) return x;
    float x2 = x * x;
    float a  = x * (135135.0f + x2 * (17325.0f + x2 * (378.0f + x2)));
    float b  = 135135.0f + x2 * (62370.0f + x2 * (3150.0f + x2 * 28.0f));
    return (b < 1e-20f) ? std::copysign(1.0f, x) : a / b;
}

inline float deterministicExp2(float x) noexcept
{
    return std::exp2(x);
}

} // namespace CZ101::Core
