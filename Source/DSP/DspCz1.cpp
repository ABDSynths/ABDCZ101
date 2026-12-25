/**
 * @file DspCz1.cpp
 * @brief Casio CZ-1 Phase Distortion engine (shared-library compatible).
 */

#include "DspCz1.h"
#include "DspCz101Filter.h"
#include "DspCz1EnvelopeData.h"
#include "DspEnvelope.h"
#include <algorithm>
#include <cmath>

namespace abd::dsp
{

static Envelope8StageData gEnvelope8StageData;

DspCz1::DspCz1() noexcept = default;

void DspCz1::prepare(double sampleRate) noexcept
{
    sampleRate_ = static_cast<float>(sampleRate);
    voice_.reset();
}

void DspCz1::reset() noexcept
{
    voice_.reset();
}

void DspCz1::setDcw(float dcw) noexcept
{
    voice_.setDcw(dcw);
}
void DspCz1::setWindow(int window) noexcept
{
    voice_.setWindow(window);
}
void DspCz1::setGate(bool gate) noexcept
{
    voice_.setGate(gate);
}
void DspCz1::setNoteFrequency(float freq) noexcept
{
    if (sampleRate_ > 0.0f)
    {
        phase_inc_ = (freq * 4294967296.0f) / sampleRate_;
    }
}

void DspCz1::setEnvelopeData(const Envelope8StageData* envelopeData) noexcept
{
    (void)envelopeData;
}

void DspCz1::setFilterEnabled(bool enabled) noexcept
{
    (void)enabled;
}

void DspCz1::setFilterCutoff(float cutoffHz) noexcept
{
    Cz101FilterVoiceState& filterState = voice_.getFilterState();

    CzFilterExtendedParams extParams;
    extParams.cutoffHz  = std::clamp(cutoffHz, 20.0f, 20000.0f);
    extParams.resonance = 0.7071f;
    extParams.isEnabled = true;
    extParams.model     = CzModelType::CZ_101_1000;

    CzMultiCalcCoeffs(filterState.sampleRate, extParams, filterState.coefficients);
}

void DspCz1::setFilterResonance(float resonance) noexcept
{
    Cz101FilterVoiceState& filterState = voice_.getFilterState();

    CzFilterExtendedParams extParams;
    extParams.cutoffHz  = 2000.0f;
    extParams.resonance = std::clamp(resonance, 0.7071f, 8.0f);
    extParams.isEnabled = true;
    extParams.model     = CzModelType::CZ_101_1000;

    CzMultiCalcCoeffs(filterState.sampleRate, extParams, filterState.coefficients);
}

void DspCz1::setFilterModel(int modelIndex) noexcept
{
    CzModelType selectedModel = CzModelType::CZ_101_1000;
    switch (modelIndex)
    {
        case 1:
            selectedModel = CzModelType::CZ_5000;
            break;
        case 2:
            selectedModel = CzModelType::CZ_3000_2000;
            break;
        case 3:
            selectedModel = CzModelType::CZ_300_100;
            break;
        default:
            selectedModel = CzModelType::CZ_101_1000;
            break;
    }

    Cz101FilterVoiceState& filterState = voice_.getFilterState();

    CzFilterExtendedParams extParams;
    extParams.model     = selectedModel;
    extParams.isEnabled = true;
    extParams.cutoffHz  = 2000.0f;
    extParams.resonance = 0.7071f;

    CzMultiCalcCoeffs(filterState.sampleRate, extParams, filterState.coefficients);
}

float DspCz1::process() noexcept
{
    float drySignal = voice_.process(sampleRate_, 1.0f / (sampleRate_ > 0.0f ? sampleRate_ : 44100.0f));
    const auto& c   = voice_.getFilterState().coefficients;

    CzFilterExtendedParams runtimeParams;
    runtimeParams.isEnabled = c.valid;

    float wetSignal = CzMultiFilterProcess(drySignal, runtimeParams, voice_.getFilterState());
    return wetSignal;
}

} // namespace abd::dsp
