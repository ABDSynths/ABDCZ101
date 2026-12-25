#include "AuthenticHardware.h"
#include "HardwareConstants.h"
#include "Voice.h"
#include "VoiceMath.h"
#include <algorithm>
#include <cmath>

namespace CZ101
{
namespace Core
{

void Voice::processControlRate() noexcept
{
    calculateEnvelopeValues();
    calculateLFOAndVibrato();
    calculateDCWModulation();
    calculateDCAModulation();
    calculatePitchModulation();
    panValue.setTargetValue(std::clamp(0.5f + getModSlotContribution(7) * 0.5f, 0.0f, 1.0f));
}

void Voice::calculateEnvelopeValues() noexcept
{
    dcwVal1   = dcwEnvelope1.getNextValue();
    dcaVal1   = dcaEnvelope1.getNextValue();
    pitchVal1 = pitchEnvelope1.getNextValue();

    dcwVal2   = dcwEnvelope2.getNextValue();
    dcaVal2   = dcaEnvelope2.getNextValue();
    pitchVal2 = pitchEnvelope2.getNextValue();
}

void Voice::calculateLFOAndVibrato() noexcept
{
    vibratoMod     = 1.0f;
    lastLfoValue   = lfoModule.getNextValue();
    lastNoiseValue = noiseGen.nextFloat() * 2.0f - 1.0f;

    float wheelVib      = smoothedMatrix.wheelToVibrato.getNextValue();
    float atVib         = smoothedMatrix.atToVibrato.getNextValue();
    float freeVib       = getModSlotContribution(4);
    float totalVibDepth = vibratoDepth.getNextValue() + (modWheel * wheelVib) + (aftertouch * atVib) + freeVib;

    float wLfoRate    = smoothedMatrix.wheelToLfoRate.getNextValue();
    float freeLfoRate = getModSlotContribution(5);
    lfoModule.setFrequencyScale(1.0f + modWheel * wLfoRate * 3.0f + freeLfoRate * 3.0f);

    if (totalVibDepth > 0.001f)
    {
        vibratoMod = deterministicExp2((lastLfoValue * totalVibDepth) / 12.0f);
    }
}

void Voice::calculateDCWModulation() noexcept
{
    float ktOffset    = 0.0f;
    const float ktDcw = smoothedMatrix.keyTrackDcw.getNextValue();
    if (matrix.kfDcw != 0)
    {
        const float avgEnv = (dcwVal1 + dcwVal2) * 0.5f;
        ktOffset           = HardwareConstants::getAuthenticDCWKeytrack(currentNote, avgEnv, matrix.kfDcw) * ktDcw;
    }

    float veloDcw  = smoothedMatrix.veloToDcw.getNextValue();
    float wheelDcw = smoothedMatrix.wheelToDcw.getNextValue();
    float atDcw    = smoothedMatrix.atToDcw.getNextValue();

    float modDcw = (currentVelocity * veloDcw) + (modWheel * wheelDcw) + (aftertouch * atDcw);
    modDcw += getModSlotContribution(1);

    dcwVal1 = std::clamp((dcwVal1 * velModDcw) + ktOffset + modDcw, 0.0f, 0.99f);
    dcwVal2 = std::clamp((dcwVal2 * velModDcw) + ktOffset + modDcw, 0.0f, 0.99f);
}

void Voice::calculateDCAModulation() noexcept
{
    float vDca    = smoothedMatrix.veloToDca.getNextValue();
    float veloDca = 1.0f - vDca + (currentVelocity * vDca);
    float freeDca = getModSlotContribution(2);

    dcaVal1 = std::clamp((dcaVal1 * veloDca) + freeDca, 0.0f, 1.0f);
    dcaVal2 = std::clamp((dcaVal2 * veloDca) + freeDca, 0.0f, 1.0f);
}

void Voice::calculatePitchModulation() noexcept
{
    pitchMod1 = deterministicExp2((pitchVal1 - 0.5f) * 2.0f);
    pitchMod2 = deterministicExp2((pitchVal2 - 0.5f) * 2.0f);

    if (lineModulation == 2 || lineModulation == 5)
    {
        if (noiseGen.nextFloat() > 0.5f)
        {
            pitchMod2 *= 6.3496042f;
        }
    }

    float pitchKT = 1.0f;
    float ktPitch = smoothedMatrix.keyTrackPitch.getNextValue();
    if (std::abs(ktPitch - 1.0f) > 0.001f)
    {
        float dist = (currentNote - 60) / 12.0f;
        pitchKT    = std::exp2(dist * (ktPitch - 1.0f));
    }

    float freePitch       = getModSlotContribution(3);
    float freePitchFactor = deterministicExp2(freePitch / 12.0f);
    float freeDetune      = getModSlotContribution(6);

    float globalMod = pitchBendFactor.getNextValue() * masterTuneFactor.getNextValue() * pitchKT * freePitchFactor;

    if (glideTime > 0.001f && currentFrequency != targetFrequency)
    {
        float currentLog = std::log2(currentFrequency);
        float targetLog  = std::log2(targetFrequency);
        float diffLog    = targetLog - currentLog;
        float step       = (8.0f / (float)sampleRate) / (glideTime + 0.001f);

        if (std::abs(diffLog) <= step)
        {
            currentFrequency = targetFrequency;
        }
        else
        {
            currentLog += (diffLog > 0 ? step : -step);
            currentFrequency = std::exp2(currentLog);
        }
    }
    else
    {
        currentFrequency = targetFrequency;
    }

    cachedFreq1 = currentFrequency * pitchMod1 * vibratoMod * globalMod * velModPitch;
    cachedFreq2 = currentFrequency * pitchMod2 * vibratoMod * globalMod * velModPitch * currentDetuneFactor.getNextValue() * deterministicExp2(freeDetune / 12.0f);
}

void Voice::setModulationMatrix(const ModulationMatrix& m) noexcept
{
    matrix = m;
    smoothedMatrix.veloToDcw.setTargetValue(m.veloToDcw);
    smoothedMatrix.veloToDca.setTargetValue(m.veloToDca);
    smoothedMatrix.wheelToDcw.setTargetValue(m.wheelToDcw);
    smoothedMatrix.wheelToLfoRate.setTargetValue(m.wheelToLfoRate);
    smoothedMatrix.wheelToVibrato.setTargetValue(m.wheelToVibrato);
    smoothedMatrix.atToDcw.setTargetValue(m.atToDcw);
    smoothedMatrix.atToVibrato.setTargetValue(m.atToVibrato);
    smoothedMatrix.keyTrackDcw.setTargetValue(m.keyTrackDcw);
    smoothedMatrix.keyTrackPitch.setTargetValue(m.keyTrackPitch);

    matrix.line1VeloPitch = m.line1VeloPitch;
    matrix.line1VeloDcw   = m.line1VeloDcw;
    matrix.line1VeloDca   = m.line1VeloDca;
    matrix.line2VeloPitch = m.line2VeloPitch;
    matrix.line2VeloDcw   = m.line2VeloDcw;
    matrix.line2VeloDca   = m.line2VeloDca;
    matrix.opMode         = m.opMode;
}

float Voice::getModSlotSourceValue(int source) const noexcept
{
    switch (source)
    {
        case 1:
            return currentVelocity;
        case 2:
            return modWheel;
        case 3:
            return aftertouch;
        case 4:
            return currentNote >= 0 ? (currentNote - 60) / 60.0f : 0.0f;
        case 5:
            return lastLfoValue;
        case 6:
            return dcwEnvelope1.getCurrentValue();
        case 7:
            return dcaEnvelope1.getCurrentValue();
        case 8:
            return (pitchEnvelope1.getCurrentValue() - 0.5f) * 2.0f;
        case 9:
            return std::clamp(pitchBendSemitones / 12.0f, -1.0f, 1.0f);
        case 10:
            return lastNoiseValue;
        case 11: {
            const float avgEnv = (dcwVal1 + dcwVal2) * 0.5f;
            return HardwareConstants::getAuthenticDCWKeytrack(currentNote, avgEnv, matrix.kfDcw);
        }
        default:
            return 0.0f;
    }
}

float Voice::getModSlotContribution(int dest) const noexcept
{
    float total = 0.0f;
    for (int i = 0; i < ModulationMatrix::kNumModSlots; ++i)
    {
        const auto& slot = matrix.slots[i];
        if (slot.dest != dest || slot.source == 0 || slot.depth == 0.0f)
            continue;
        total += getModSlotSourceValue(slot.source) * slot.depth;
    }
    return total;
}

} // namespace Core
} // namespace CZ101
