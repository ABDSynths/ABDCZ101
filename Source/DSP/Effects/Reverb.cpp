#include "Reverb.h"

namespace CZ101
{
namespace DSP
{

Reverb::Reverb()
{
    params.roomSize   = 0.5f;
    params.damping    = 0.5f;
    params.wetLevel   = 0.33f;
    params.dryLevel   = 1.0f;
    params.width      = 1.0f;
    params.freezeMode = 0.0f;

    reverb.setParameters(params);
}

void Reverb::prepare(double sampleRate, int samplesPerBlock)
{
    currentSampleRate = sampleRate > 0.0 ? sampleRate : 44100.0;
    reverb.setSampleRate(currentSampleRate);
    reverb.reset();
    (void)samplesPerBlock;
}

void Reverb::reset()
{
    reverb.reset();
}

void Reverb::setParameters(float roomSize, float damping, float wetLevel, float dryLevel, float width)
{
    params.roomSize = roomSize;
    params.damping  = damping;
    params.wetLevel = wetLevel;
    params.dryLevel = dryLevel;
    params.width    = width;

    reverb.setParameters(params);
}

void Reverb::process(float* left, float* right, int numSamples)
{
    if (left == nullptr || numSamples <= 0)
        return;

    if (right != nullptr && right != left)
        reverb.processStereo(left, right, numSamples);
    else
        reverb.processMono(left, numSamples);
}

void Reverb::process(abd::synth::AudioBlockView audio)
{
    if (audio.getNumChannels() == 2)
        reverb.processStereo(audio.getWritePointer(0), audio.getWritePointer(1), audio.getNumSamples());
    else if (audio.getNumChannels() == 1)
        reverb.processMono(audio.getWritePointer(0), audio.getNumSamples());
}

} // namespace DSP
} // namespace CZ101
