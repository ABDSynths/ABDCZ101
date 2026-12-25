#pragma once

#include <DspEffects/DspReverb.h>
#include <SynthCore/EngineTypes.h>

namespace CZ101
{
namespace DSP
{

class Reverb
{
public:
    Reverb();

    void prepare(double sampleRate, int samplesPerBlock = 512);
    void reset();

    void setParameters(float roomSize, float damping, float wetLevel, float dryLevel, float width);

    void process(float* left, float* right, int numSamples);
    void process(abd::synth::AudioBlockView audio);

private:
    abd::dsp::Reverb reverb;
    abd::dsp::Reverb::Parameters params;

    double currentSampleRate = 44100.0;
};

} // namespace DSP
} // namespace CZ101
