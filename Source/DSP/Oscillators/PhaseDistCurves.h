#pragma once

#include "PhaseDistOsc.h"
#include <cmath>

namespace cz101_dsp_utils
{
// Mapeo DCW (0..127) al parámetro m (0.5=sine, 0.01=max distortion).
// Curva logarítmica: mayor resolución en bajo rango de distorsión,
// igualando la respuesta real del chip uPD933 del Casio CZ-1.
inline float mapDcwToM(float dcwValue)
{
    float absDcw = std::abs(dcwValue);
    if (absDcw < 0.001f) return 0.5f;
    return 0.5f / (1.0f + 4.9f * absDcw);
}

inline float windowFactor(CZ101::DSP::PhaseDistOscillator::CzWindow window)
{
    switch (window)
    {
        case CZ101::DSP::PhaseDistOscillator::WIN_NONE:
        case CZ101::DSP::PhaseDistOscillator::WIN_SAW:
            return 1.0f;
        case CZ101::DSP::PhaseDistOscillator::WIN_TRIANGLE:
            return 0.85f;
        case CZ101::DSP::PhaseDistOscillator::WIN_TRAPEZOID:
            return 0.75f;
        case CZ101::DSP::PhaseDistOscillator::WIN_PULSE:
            return 1.0f;
        case CZ101::DSP::PhaseDistOscillator::WIN_DOUBLESAW:
            return 0.9f;
        default:
            return 1.0f;
    }
}
} // namespace cz101_dsp_utils

// =============================================================================
// Authentic Casio Phase-Distortion piecewise-linear tables
// =============================================================================
struct PDCurve
{
    float x, m, y;
};

static constexpr PDCurve kSawtoothPD[] = {
    {0.00f, 0.0f, 0.0f},
    {0.00f, 1.0f, 0.5f},
    {1.00f, 0.0f, 1.0f}};

static constexpr PDCurve kSquarePD[] = {
    {0.00f, 0.0f, 0.0f},
    {0.25f, -0.5f, 0.0f},
    {0.25f, 0.5f, 0.5f},
    {0.75f, -0.5f, 0.5f},
    {0.75f, 0.5f, 1.0f},
    {1.00f, 0.0f, 1.0f}};

static constexpr PDCurve kImpulsePD[] = {
    {0.00f, 0.0f, 0.0f},
    {0.50f, -1.0f, 0.0f},
    {0.50f, 1.0f, 1.0f},
    {1.00f, 0.0f, 1.0f}};

static constexpr PDCurve kDoubleSinePD[] = {
    {0.00f, 0.0f, 0.0f},
    {0.00f, 1.0f, 1.0f},
    {1.00f, 0.0f, 2.0f}};

static constexpr PDCurve kSawPulsePD[] = {
    {0.00f, 0.0f, 0.0f},
    {0.50f, 0.0f, 0.5f},
    {0.50f, 1.0f, 1.0f},
    {1.00f, 0.0f, 1.0f}};

static constexpr PDCurve kRes1PD[] = {
    {0.00f, 0.0f, 0.0f},
    {0.00f, 1.0f, 1.0f},
    {1.00f, 0.0f, 16.0f}};

static constexpr PDCurve kRes2PD[] = {
    {0.00f, 0.0f, 0.0f},
    {0.00f, 1.0f, 1.0f},
    {1.00f, 0.0f, 16.0f}};

static constexpr PDCurve kRes3PD[] = {
    {0.00f, 0.0f, 0.0f},
    {0.00f, 1.0f, 1.0f},
    {1.00f, 0.0f, 16.0f}};

/** Piecewise-linear phase mapping: phase [0,1] -> distortedPhase. */
inline float pdPwlin(float phase, float m, const PDCurve* c, int n) noexcept
{
    float x0 = c[0].x + c[0].m * m;
    if (phase < x0) return c[0].y;
    for (int i = 1; i < n; ++i)
    {
        const float x1 = c[i].x + c[i].m * m;
        if (phase < x1)
        {
            const float dx = x1 - x0;
            return (dx < 1e-6f) ? c[i - 1].y
                                : c[i - 1].y + (phase - x0) * (c[i].y - c[i - 1].y) / dx;
        }
        x0 = x1;
    }
    return c[n - 1].y;
}
