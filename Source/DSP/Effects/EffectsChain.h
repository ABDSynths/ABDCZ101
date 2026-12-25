#pragma once

#include "Chorus.h"
#include <SynthCore/EngineTypes.h>
#include <SynthCore/LinearSmoother.h>

#ifndef ABDCZ101_FX_PROFILE
#define ABDCZ101_FX_PROFILE 1
#endif

#if ABDCZ101_FX_PROFILE >= 1
#include "DriveEffect.h"
#include "StereoDelay.h"
#include <DspCore/DspFilterTpt.h>
#include <DspCore/DspMoogLadder.h>
#include <DspEffects/DspReverb.h>
#endif

namespace CZ101
{
namespace Core
{
struct ParameterSnapshot;
}
} // namespace CZ101

namespace CZ101
{
namespace DSP
{
namespace Effects
{

class EffectsChain
{
public:
    EffectsChain();
    ~EffectsChain() = default;

    void prepare(double sampleRate, int maxBlockSize = 512, int numChannels = 2);
    void reset();

    void process(float* left, float* right, int numSamples, const CZ101::Core::ParameterSnapshot& snapshot);
    void process(abd::synth::AudioBlockView audio, const CZ101::Core::ParameterSnapshot& snapshot);

private:
#if ABDCZ101_FX_PROFILE >= 1
    // Modern Filters (pure C++20 ZDF/Ladder)
    abd::dsp::MoogLadderVCF modernLpfL;
    abd::dsp::MoogLadderVCF modernLpfR;
    abd::dsp::FilterTpt modernHpfL;
    abd::dsp::FilterTpt modernHpfR;

    // Modern & Post Effects
    DriveEffect driveEffect;
    StereoDelay stereoDelay;
    abd::dsp::Reverb reverb;
    abd::dsp::Reverb::Parameters reverbParams;

    abd::synth::LinearSmoother<float> smoothLpfCutoff{20000.0f};
    abd::synth::LinearSmoother<float> smoothLpfReso{0.0f};
    abd::synth::LinearSmoother<float> smoothHpfCutoff{20.0f};
    abd::synth::LinearSmoother<float> smoothDriveAmount{0.0f};
    abd::synth::LinearSmoother<float> smoothDriveColor{0.5f};
    abd::synth::LinearSmoother<float> smoothDriveMix{0.0f};
    abd::synth::LinearSmoother<float> smoothDelayTime{0.25f};
    abd::synth::LinearSmoother<float> smoothDelayFb{0.0f};
    abd::synth::LinearSmoother<float> smoothDelayMix{0.0f};
    abd::synth::LinearSmoother<float> smoothReverbSize{0.5f};
    abd::synth::LinearSmoother<float> smoothReverbMix{0.0f};
#endif

    Chorus chorus;
    abd::synth::LinearSmoother<float> smoothChorusRate{0.0f};
    abd::synth::LinearSmoother<float> smoothChorusDepth{0.0f};
    abd::synth::LinearSmoother<float> smoothChorusMix{0.0f};

    double sampleRate = 44100.0;
};

} // namespace Effects
} // namespace DSP
} // namespace CZ101
