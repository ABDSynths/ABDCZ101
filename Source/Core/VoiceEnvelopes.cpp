#include "../DSP/Envelopes/ADSRtoStage.h"
#include "AudioThreadSnapshot.h"
#include "Voice.h"
#include <array>
#include <cassert>
#include <cmath>

namespace CZ101
{
namespace Core
{

// DCW
void Voice::setDCWStage(int line, int i, float r, float l) noexcept
{
    assert(i >= 0 && i < 8);
    if (line == 1)
        dcwEnvelope1.setStage(i, r, l);
    else
        dcwEnvelope2.setStage(i, r, l);
}
void Voice::setDCWSustainPoint(int line, int i) noexcept
{
    assert(i >= -1 && i < 8);
    if (line == 1)
        dcwEnvelope1.setSustainPoint(i);
    else
        dcwEnvelope2.setSustainPoint(i);
}
void Voice::setDCWEndPoint(int line, int i) noexcept
{
    assert(i >= 0 && i < 8);
    if (line == 1)
        dcwEnvelope1.setEndPoint(i);
    else
        dcwEnvelope2.setEndPoint(i);
}

void Voice::getDCWStage(int line, int i, float& r, float& l) const noexcept
{
    if (line == 1)
    {
        r = dcwEnvelope1.getStageRate(i);
        l = dcwEnvelope1.getStageLevel(i);
    }
    else
    {
        r = dcwEnvelope2.getStageRate(i);
        l = dcwEnvelope2.getStageLevel(i);
    }
}
int Voice::getDCWSustainPoint(int line) const noexcept
{
    return line == 1 ? dcwEnvelope1.getSustainPoint() : dcwEnvelope2.getSustainPoint();
}
int Voice::getDCWEndPoint(int line) const noexcept
{
    return line == 1 ? dcwEnvelope1.getEndPoint() : dcwEnvelope2.getEndPoint();
}

// DCA
void Voice::setDCAStage(int line, int i, float r, float l) noexcept
{
    assert(i >= 0 && i < 8);
    if (line == 1)
        dcaEnvelope1.setStage(i, r, l);
    else
        dcaEnvelope2.setStage(i, r, l);
}
void Voice::setDCASustainPoint(int line, int i) noexcept
{
    assert(i >= -1 && i < 8);
    if (line == 1)
        dcaEnvelope1.setSustainPoint(i);
    else
        dcaEnvelope2.setSustainPoint(i);
}
void Voice::setDCAEndPoint(int line, int i) noexcept
{
    assert(i >= 0 && i < 8);
    if (line == 1)
        dcaEnvelope1.setEndPoint(i);
    else
        dcaEnvelope2.setEndPoint(i);
}

void Voice::getDCAStage(int line, int i, float& r, float& l) const noexcept
{
    if (line == 1)
    {
        r = dcaEnvelope1.getStageRate(i);
        l = dcaEnvelope1.getStageLevel(i);
    }
    else
    {
        r = dcaEnvelope2.getStageRate(i);
        l = dcaEnvelope2.getStageLevel(i);
    }
}
int Voice::getDCASustainPoint(int line) const noexcept
{
    return line == 1 ? dcaEnvelope1.getSustainPoint() : dcaEnvelope2.getSustainPoint();
}
int Voice::getDCAEndPoint(int line) const noexcept
{
    return line == 1 ? dcaEnvelope1.getEndPoint() : dcaEnvelope2.getEndPoint();
}

// Pitch
void Voice::setPitchStage(int line, int i, float r, float l) noexcept
{
    assert(i >= 0 && i < 8);
    if (line == 1)
        pitchEnvelope1.setStage(i, r, l);
    else
        pitchEnvelope2.setStage(i, r, l);
}
void Voice::setPitchSustainPoint(int line, int i) noexcept
{
    assert(i >= -1 && i < 8);
    if (line == 1)
        pitchEnvelope1.setSustainPoint(i);
    else
        pitchEnvelope2.setSustainPoint(i);
}
void Voice::setPitchEndPoint(int line, int i) noexcept
{
    assert(i >= 0 && i < 8);
    if (line == 1)
        pitchEnvelope1.setEndPoint(i);
    else
        pitchEnvelope2.setEndPoint(i);
}

void Voice::getPitchStage(int line, int i, float& r, float& l) const noexcept
{
    if (line == 1)
    {
        r = pitchEnvelope1.getStageRate(i);
        l = pitchEnvelope1.getStageLevel(i);
    }
    else
    {
        r = pitchEnvelope2.getStageRate(i);
        l = pitchEnvelope2.getStageLevel(i);
    }
}
int Voice::getPitchSustainPoint(int line) const noexcept
{
    return line == 1 ? pitchEnvelope1.getSustainPoint() : pitchEnvelope2.getSustainPoint();
}
int Voice::getPitchEndPoint(int line) const noexcept
{
    return line == 1 ? pitchEnvelope1.getEndPoint() : pitchEnvelope2.getEndPoint();
}

// ADSR WRAPPERS (LEGACY SUPPORT)
void Voice::setDCWAttack(float seconds) noexcept
{
    dcwADSR1.attackMs = seconds * 1000.0f;
    dcwADSR2.attackMs = seconds * 1000.0f;
    updateDCWEnvelopeFromADSR(1);
    updateDCWEnvelopeFromADSR(2);
}
void Voice::setDCWDecay(float seconds) noexcept
{
    dcwADSR1.decayMs = seconds * 1000.0f;
    dcwADSR2.decayMs = seconds * 1000.0f;
    updateDCWEnvelopeFromADSR(1);
    updateDCWEnvelopeFromADSR(2);
}
void Voice::setDCWSustain(float level) noexcept
{
    dcwADSR1.sustainLevel = level;
    dcwADSR2.sustainLevel = level;
    updateDCWEnvelopeFromADSR(1);
    updateDCWEnvelopeFromADSR(2);
}
void Voice::setDCWRelease(float seconds) noexcept
{
    dcwADSR1.releaseMs = seconds * 1000.0f;
    dcwADSR2.releaseMs = seconds * 1000.0f;
    updateDCWEnvelopeFromADSR(1);
    updateDCWEnvelopeFromADSR(2);
}

void Voice::setDCAAttack(float seconds) noexcept
{
    dcaADSR1.attackMs = seconds * 1000.0f;
    dcaADSR2.attackMs = seconds * 1000.0f;
    updateDCAEnvelopeFromADSR(1);
    updateDCAEnvelopeFromADSR(2);
}
void Voice::setDCADecay(float seconds) noexcept
{
    dcaADSR1.decayMs = seconds * 1000.0f;
    dcaADSR2.decayMs = seconds * 1000.0f;
    updateDCAEnvelopeFromADSR(1);
    updateDCAEnvelopeFromADSR(2);
}
void Voice::setDCASustain(float level) noexcept
{
    dcaADSR1.sustainLevel = level;
    dcaADSR2.sustainLevel = level;
    updateDCAEnvelopeFromADSR(1);
    updateDCAEnvelopeFromADSR(2);
}
void Voice::setDCARelease(float seconds) noexcept
{
    dcaADSR1.releaseMs = seconds * 1000.0f;
    dcaADSR2.releaseMs = seconds * 1000.0f;
    updateDCAEnvelopeFromADSR(1);
    updateDCAEnvelopeFromADSR(2);
}

void Voice::updateDCWEnvelopeFromADSR(int line) noexcept
{
    std::array<float, 8> rates, levels;
    int sus, end;
    auto& adsr = (line == 1) ? dcwADSR1 : dcwADSR2;
    auto& env  = (line == 1) ? dcwEnvelope1 : dcwEnvelope2;

    DSP::ADSRtoStageConverter::convertADSR(adsr.attackMs, adsr.decayMs, adsr.sustainLevel, adsr.releaseMs, rates, levels, sus, end, sampleRate);

    for (int i = 0; i < 4; ++i) env.setStage(i, rates[i], levels[i]);
    env.setSustainPoint(sus);
    env.setEndPoint(end);
}

void Voice::updateDCAEnvelopeFromADSR(int line) noexcept
{
    std::array<float, 8> rates, levels;
    int sus, end;
    auto& adsr = (line == 1) ? dcaADSR1 : dcaADSR2;
    auto& env  = (line == 1) ? dcaEnvelope1 : dcaEnvelope2;

    DSP::ADSRtoStageConverter::convertADSR(adsr.attackMs, adsr.decayMs, adsr.sustainLevel, adsr.releaseMs, rates, levels, sus, end, sampleRate);

    for (int i = 0; i < 4; ++i) env.setStage(i, rates[i], levels[i]);
    env.setSustainPoint(sus);
    env.setEndPoint(end);
}

void Voice::updatePitchEnvelopeFromADSR(int line) noexcept
{
    std::array<float, 8> rates, levels;
    int sus, end;
    auto& adsr = (line == 1) ? pitchADSR1 : pitchADSR2;
    auto& env  = (line == 1) ? pitchEnvelope1 : pitchEnvelope2;

    DSP::ADSRtoStageConverter::convertADSR(adsr.attackMs, adsr.decayMs, adsr.sustainLevel, adsr.releaseMs, rates, levels, sus, end, sampleRate);

    for (int i = 0; i < 4; ++i) env.setStage(i, rates[i], levels[i]);
    env.setSustainPoint(sus);
    env.setEndPoint(end);
}

} // namespace Core
} // namespace CZ101
