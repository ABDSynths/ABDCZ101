#include "DriveEffect.h"
#include <algorithm>
#include <cmath>

namespace CZ101
{
namespace DSP
{
namespace Effects
{

DriveEffect::DriveEffect()
{
    toneFilter.setMode(abd::dsp::ShelfMode::High);
    toneFilter.setFrequencyHz(2000.0f);
    toneFilter.setGainDB(0.0f);
    toneFilter.prepare(44100.0);
}

void DriveEffect::prepare(double newSampleRate, int /*maxBlockSize*/, int /*numChannels*/)
{
    sampleRate = newSampleRate > 0.0 ? newSampleRate : 44100.0;
    toneFilter.setMode(abd::dsp::ShelfMode::High);
    toneFilter.setFrequencyHz(2000.0f);
    toneFilter.prepare(sampleRate);
    setColor(currentColor);
    reset();
}

void DriveEffect::reset()
{
    toneFilter.reset();
}

void DriveEffect::setAmount(float amount) noexcept
{
    currentAmount = std::clamp(amount, 0.0f, 1.0f);
}

void DriveEffect::setColor(float color) noexcept
{
    currentColor       = std::clamp(color, 0.0f, 1.0f);
    const float gainDb = (currentColor - 0.5f) * 24.0f; // -12 to +12 dB @ 2 kHz
    toneFilter.setGainDB(gainDb);
}

void DriveEffect::setMix(float mix) noexcept
{
    currentMix = std::clamp(mix, 0.0f, 1.0f);
}

float DriveEffect::processSample(float input) const noexcept
{
    const float drive     = 1.0f + (currentAmount * 24.0f); // Up to 25x gain
    const float saturated = std::tanh(input * drive);
    return saturated * 0.8f;
}

void DriveEffect::process(float* left, float* right, int numSamples)
{
    if (left == nullptr || numSamples <= 0 || currentMix < 0.001f)
        return;

    const float wetGain = currentMix;
    const float dryGain = 1.0f - currentMix;
    const bool stereo   = (right != nullptr && right != left);

    for (int i = 0; i < numSamples; ++i)
    {
        const float dryL = left[i];
        const float dryR = stereo ? right[i] : dryL;

        float wetL = dryL;
        float wetR = dryR;
        toneFilter.processFrame(wetL, wetR);

        wetL = processSample(wetL);
        if (stereo)
            wetR = processSample(wetR);

        if (currentMix >= 0.999f)
        {
            left[i] = wetL;
            if (stereo)
                right[i] = wetR;
        }
        else
        {
            left[i] = dryL * dryGain + wetL * wetGain;
            if (stereo)
                right[i] = dryR * dryGain + wetR * wetGain;
        }
    }
}

void DriveEffect::process(abd::synth::AudioBlockView audio)
{
    if (audio.getNumChannels() <= 0 || audio.getNumSamples() <= 0)
        return;
    float* left  = audio.getWritePointer(0);
    float* right = (audio.getNumChannels() > 1) ? audio.getWritePointer(1) : nullptr;
    process(left, right, audio.getNumSamples());
}

} // namespace Effects
} // namespace DSP
} // namespace CZ101
