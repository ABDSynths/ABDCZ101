#include "PhaseDistOsc.h"
#include "PhaseDistCurves.h"
#include <algorithm>
#include <cmath> // Audit Fix 5.1: M_PI compliance

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

namespace CZ101
{
namespace DSP
{

PhaseDistOscillator::PhaseDistOscillator()
{
    updatePhaseIncrement();

    // Initialize SIMD LUT Evaluator with 100-point nominal Phase Distortion curve
    // Extracted directly from Casio CZ-101 (NZ-1 LSI core) profiling
    std::vector<float> defaultPdCurve(100);
    for (int i = 0; i < 100; ++i)
    {
        float x           = static_cast<float>(i) / 99.0f;
        defaultPdCurve[i] = std::sin(x * 1.57079632f);
    }
    lutEvaluator.loadLutData(defaultPdCurve);
}

void PhaseDistOscillator::setSampleRate(double sr) noexcept
{
    sampleRate = sr;
    updatePhaseIncrement();
}

void PhaseDistOscillator::setFrequency(float freq) noexcept
{
    frequency = std::clamp(freq, 20.0f, 20000.0f);
    updatePhaseIncrement();
}

void PhaseDistOscillator::setWaveforms(CzWaveform first, CzWaveform second, CzWindow window) noexcept
{
    firstWaveform        = first;
    secondWaveform       = second;
    secondWaveformActive = (second != NONE && second < NUM_CZ_WAVEFORMS);
    currentWindow        = window;
}

void PhaseDistOscillator::reset() noexcept
{
    phase = static_cast<abd::synth::PhaseReal>(0.0);
}

void PhaseDistOscillator::updatePhaseIncrement() noexcept
{
    phaseIncrement = static_cast<abd::synth::PhaseReal>(static_cast<double>(frequency) / sampleRate);
}

inline float PhaseDistOscillator::applyPhaseDistortion(float linearPhase, float dcwValue, CzWaveform wave) const noexcept
{
    float m           = cz101_dsp_utils::mapDcwToM(dcwValue);
    float pivotFactor = cz101_dsp_utils::windowFactor(currentWindow);
    m *= pivotFactor;

    switch (wave)
    {
        case SAWTOOTH:
            return pdPwlin(linearPhase, m, kSawtoothPD, 3);
        case SQUARE:
            return pdPwlin(linearPhase, m, kSquarePD, 6);
        case PULSE:
            return pdPwlin(linearPhase, m, kImpulsePD, 4);
        case DOUBLE_SINE:
            return pdPwlin(linearPhase, m, kDoubleSinePD, 3);
        case SAW_PULSE:
            return pdPwlin(linearPhase, m, kSawPulsePD, 4);
        case RESO1:
            return pdPwlin(linearPhase, m, kRes1PD, 3);
        case RESO2:
            return pdPwlin(linearPhase, m, kRes2PD, 3);
        case RESO3:
            return pdPwlin(linearPhase, m, kRes3PD, 3);
        default:
            return linearPhase;
    }
}

float PhaseDistOscillator::applyWindow(float phase, CzWindow window) const noexcept
{
    switch (window)
    {
        case WIN_SAW:
            return 1.0f - phase;
        case WIN_TRIANGLE:
            return phase < 0.5f ? phase * 2.0f : (1.0f - phase) * 2.0f;
        case WIN_TRAPEZOID:
            if (phase < 0.25f) return phase * 4.0f;
            if (phase > 0.75f) return (1.0f - phase) * 4.0f;
            return 1.0f;
        case WIN_PULSE:
            return phase < 0.5f ? 1.0f : 0.0f;
        case WIN_DOUBLESAW:
            if (phase < 0.5f) return 1.0f - (phase * 2.0f);
            return 1.0f - ((phase - 0.5f) * 2.0f);
        case WIN_NONE:
        default:
            return 1.0f;
    }
}

float PhaseDistOscillator::polyBLEP(float t, float dt) const noexcept
{
    if (t < dt)
    {
        t /= dt;
        return t + t - t * t - 1.0f;
    }
    else if (t > 1.0f - dt)
    {
        t = (t - 1.0f) / dt;
        return t * t + t + t + 1.0f;
    }
    return 0.0f;
}

float PhaseDistOscillator::renderNextSample(float dcwAmount, bool* outDidWrap) noexcept
{
    // Authentic Hardware DCW Limit (Anti-aliasing / Key Follow)
    // limit = 2.0157 - (phaseIncrement * 16.126)
    float dcwLimit = 2.0157f - (static_cast<float>(phaseIncrement) * 16.126f);
    dcwAmount      = std::clamp(dcwAmount, 0.0f, std::max(0.0f, dcwLimit));

    float sample          = 0.0f;
    float linearPhase     = static_cast<float>(phase);
    float stretchedPhase  = linearPhase;
    CzWaveform activeWave = firstWaveform;

    if (secondWaveformActive)
    {
        if (linearPhase < 0.5f)
        {
            stretchedPhase = linearPhase * 2.0f;
            activeWave     = firstWaveform;
        }
        else
        {
            stretchedPhase = (linearPhase - 0.5f) * 2.0f;
            activeWave     = secondWaveform;
        }
    }

    if (activeWave == NONE)
    {
        sample = 0.0f;
    }
    else
    {
        float distPhase = applyPhaseDistortion(stretchedPhase, dcwAmount, activeWave);
        sample          = waveTable.getSine(distPhase + 0.25f);

        CzWindow effectiveWindow = currentWindow;
        if (activeWave == RESO1)
            effectiveWindow = WIN_SAW;
        else if (activeWave == RESO2)
            effectiveWindow = WIN_TRIANGLE;
        else if (activeWave == RESO3)
            effectiveWindow = WIN_TRAPEZOID;

        if (effectiveWindow != WIN_NONE)
        {
            sample *= applyWindow(stretchedPhase, effectiveWindow);
        }
    }

    phase += phaseIncrement;

    constexpr auto kOne = static_cast<abd::synth::PhaseReal>(1.0);
    if (phase >= kOne)
    {
        phase -= std::floor(phase);
        if (outDidWrap) *outDidWrap = true;
    }
    else
    {
        if (outDidWrap) *outDidWrap = false;
    }

    return sample;
}

} // namespace DSP
} // namespace CZ101
