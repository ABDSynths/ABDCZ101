#include "SynthEngineCore.h"
#include <algorithm>

namespace CZ101
{
namespace Core
{

SynthEngineCore::SynthEngineCore() noexcept
    : midiProcessor_(voiceManager_)
{
    FlatParamStore defaults;
    defaults.buildSnapshot(snapshot_, true, sampleRate_);
}

void SynthEngineCore::prepare(double sampleRate, int maxBlockSize) noexcept
{
    sampleRate_ = (sampleRate > 0.0) ? sampleRate : 44100.0;
    voiceManager_.setSampleRate(sampleRate_);
    effectsChain_.prepare(sampleRate_, maxBlockSize, 2);

    if (boundStore_ != nullptr)
    {
        boundStore_->buildSnapshot(snapshot_, !customEnvelopes_, sampleRate_);
    }
    voiceManager_.applySnapshot(&snapshot_);
}

void SynthEngineCore::reset() noexcept
{
    voiceManager_.allSoundOff();
    effectsChain_.reset();
}

void SynthEngineCore::bindFlatParamStore(FlatParamStore* store, bool syncImmediately) noexcept
{
    boundStore_ = store;
    if (boundStore_ != nullptr && syncImmediately)
    {
        boundStore_->buildSnapshot(snapshot_, !customEnvelopes_, sampleRate_);
        voiceManager_.applySnapshot(&snapshot_);
    }
}

void SynthEngineCore::setSnapshot(const ParameterSnapshot& snapshot) noexcept
{
    snapshot_        = snapshot;
    customEnvelopes_ = true;
    voiceManager_.applySnapshot(&snapshot_);
}

void SynthEngineCore::processBlock(abd::synth::AudioBlockView audio,
                                   const abd::synth::MidiEvent* midiEvents,
                                   int numMidiEvents) noexcept
{
    const int totalSamples = audio.getNumSamples();
    float* left            = audio.getWritePointer(0);
    if (totalSamples <= 0 || left == nullptr)
        return;

    float* right = (audio.getNumChannels() > 1 && audio.getWritePointer(1) != nullptr)
                       ? audio.getWritePointer(1)
                       : left;

    if (boundStore_ != nullptr)
    {
        boundStore_->buildSnapshot(snapshot_, !customEnvelopes_, sampleRate_);
    }

    voiceManager_.applySnapshot(&snapshot_);
    midiProcessor_.setPitchBendRange(static_cast<int>(snapshot_.system.bendRange));
    midiProcessor_.setMidiChannel(snapshot_.system.midiChannel);

    int cursor = 0;
    if (midiEvents != nullptr && numMidiEvents > 0)
    {
        for (int i = 0; i < numMidiEvents; ++i)
        {
            const auto& ev  = midiEvents[i];
            const int evPos = std::clamp(ev.samplePosition, cursor, totalSamples);
            if (evPos > cursor)
            {
                const int sliceLen = evPos - cursor;
                voiceManager_.renderNextBlock(left + cursor, right + cursor, sliceLen);
                cursor = evPos;
            }
            midiProcessor_.processMidiEvent(ev);
        }
    }

    if (cursor < totalSamples)
    {
        voiceManager_.renderNextBlock(left + cursor, right + cursor, totalSamples - cursor);
    }

    effectsChain_.process(left, right, totalSamples, snapshot_);
}

} // namespace Core
} // namespace CZ101
