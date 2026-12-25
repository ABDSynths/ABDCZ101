#include "AuthenticHardware.h"
#include "HardwareConstants.h"
#include "Voice.h"
#include <cmath>

namespace CZ101
{
namespace Core
{

float Voice::applyLineModulation(float osc1Sample, float osc2Sample, bool /*osc1Wrapped*/) noexcept
{
    switch (lineModulation)
    {
        case 1:
            return osc1Sample * osc2Sample;
        case 3: {
            const float delayed1 = modDetuneDelay;
            modDetuneDelay       = osc1Sample;
            return 0.5f * (osc1Sample + delayed1) * osc2Sample;
        }
        case 4: {
            const float delayed1 = modDetuneDelay;
            modDetuneDelay       = osc1Sample;
            return (0.75f * osc1Sample + 0.25f * delayed1) * osc2Sample;
        }
        case 2:
        case 5:
        default:
            return osc2Sample;
    }
}

float Voice::renderNextSample() noexcept
{
    if (!dcaEnvelope1.isActive() && !dcaEnvelope2.isActive()) return 0.0f;

    if ((sampleCounter++ & HardwareConstants::CONTROL_RATE_MASK) == 0)
    {
        processControlRate();
    }

    float rawMix = renderOscillators();
    return applyPostProcessing(rawMix);
}

float Voice::renderOscillators() noexcept
{
    if (oversamplingFactor <= 1)
    {
        osc1.setFrequency(cachedFreq1);
        osc2.setFrequency(cachedFreq2);

        bool osc1Wrapped = false;
        float osc1Sample = osc1.renderNextSample(dcwVal1, &osc1Wrapped);
        if (isHardSyncEnabled && osc1Wrapped) osc2.reset();
        float osc2Sample = osc2.renderNextSample(dcwVal2);

        float shaped1 = osc1Sample * osc1Level.getNextValue() * dcaVal1 * velModAmp;
        float shaped2 = osc2Sample * osc2Level.getNextValue() * dcaVal2 * velModAmp;

        shaped2 = applyLineModulation(shaped1, shaped2, osc1Wrapped);

        float out1 = modSpecial ? 0.0f : shaped1;
        float out2 = shaped2;

        return HardwareConstants::mixLines(out1, out2);
    }
    else
    {
        osc1.setFrequency(cachedFreq1);
        osc2.setFrequency(cachedFreq2);

        float accumulator = 0.0f;

        for (int i = 0; i < oversamplingFactor; ++i)
        {
            bool osc1Wrapped = false;
            float osc1Sample = osc1.renderNextSample(dcwVal1, &osc1Wrapped);
            if (isHardSyncEnabled && osc1Wrapped) osc2.reset();
            float osc2Sample = osc2.renderNextSample(dcwVal2);

            osc2Sample = applyLineModulation(osc1Sample, osc2Sample, osc1Wrapped);

            float out1 = modSpecial ? 0.0f : (osc1Sample * osc1Level.getCurrentValue() * dcaVal1 * velModAmp);
            float out2 = osc2Sample * osc2Level.getCurrentValue() * dcaVal2 * velModAmp;

            accumulator += HardwareConstants::mixLines(out1, out2);
        }

        float result = accumulator / (float)oversamplingFactor;

        (void)osc1Level.getNextValue();
        (void)osc2Level.getNextValue();

        return result;
    }
}

float Voice::applyPostProcessing(float rawMix) noexcept
{
    if (hardwareNoiseEnabled)
    {
        float dcwMix = (dcwVal1 + dcwVal2) * 0.5f;
        rawMix += getAuthenticNoise(currentNote, dcwMix);
    }

    float filtered = lpf.processSample(rawMix);
    filtered       = hpf.processSample(filtered);

    float output = filtered * currentVelocity * masterVolume.getNextValue();

    (void)panValue.getNextValue();

    if (hardwareNoiseEnabled)
    {
        float absOut = std::abs(output);
        float sign   = (output >= 0.0f) ? 1.0f : -1.0f;
        output       = sign * HardwareConstants::applyDACCompression(absOut);
    }

    return output * HardwareConstants::MASTER_HEADROOM_GAIN;
}

float Voice::getAuthenticNoise(int note, float dcwLevel) noexcept
{
    float dacNoise = (noiseGen.nextFloat() * 2.0f - 1.0f) * (HardwareConstants::DAC_NOISE_FLOOR + dcwLevel * 0.0003f);

    float keyClick = 0.0f;
    if (dcaEnvelope1.getCurrentStage() == 0)
    {
        float clickEnv = 1.0f - (dcaEnvelope1.getCurrentValue() * 10.0f);
        if (clickEnv > 0.0f) keyClick = HardwareConstants::KEY_CLICK_SPIKE * (note / 127.0f) * clickEnv;
    }

    return dacNoise + keyClick;
}

} // namespace Core
} // namespace CZ101
