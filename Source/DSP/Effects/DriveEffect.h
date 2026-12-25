#pragma once

#include <DspEffects/ShelfFilter.h>
#include <SynthCore/EngineTypes.h>

namespace CZ101
{
namespace DSP
{
namespace Effects
{

class DriveEffect
{
public:
    DriveEffect();

    void prepare(double sampleRate, int maxBlockSize = 512, int numChannels = 2);
    void reset();

    // Parameters
    void setAmount(float amount) noexcept; // 0.0 to 1.0 (Saturation)
    void setColor(float color) noexcept;   // 0.0 (Dark) to 1.0 (Bright)
    void setMix(float mix) noexcept;       // 0.0 (Dry) to 1.0 (Wet)

    void process(float* left, float* right, int numSamples);
    void process(abd::synth::AudioBlockView audio);

private:
    float currentAmount = 0.0f;
    float currentColor  = 0.5f;
    float currentMix    = 0.0f;

    abd::dsp::ShelfFilter toneFilter;
    double sampleRate = 44100.0;

    float processSample(float input) const noexcept;
};

} // namespace Effects
} // namespace DSP
} // namespace CZ101
