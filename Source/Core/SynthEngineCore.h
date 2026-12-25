#pragma once

#include "../DSP/Effects/EffectsChain.h"
#include "../MIDI/MIDIProcessor.h"
#include "AudioThreadSnapshot.h"
#include "FlatParamStore.h"
#include "VoiceManager.h"
#include <SynthCore/EngineTypes.h>

namespace CZ101
{
namespace Core
{

/**
 * Pure C++20 headless engine facade for ABDCZ101 (0 JUCE dependencies).
 * Coordinates VoiceManager, MIDIProcessor, EffectsChain, and FlatParamStore.
 */
class SynthEngineCore
{
public:
    SynthEngineCore() noexcept;

    SynthEngineCore(const SynthEngineCore&)            = delete;
    SynthEngineCore& operator=(const SynthEngineCore&) = delete;

    void prepare(double sampleRate, int maxBlockSize) noexcept;
    void reset() noexcept;

    void bindFlatParamStore(FlatParamStore* store, bool syncImmediately = true) noexcept;
    void setSnapshot(const ParameterSnapshot& snapshot) noexcept;

    void processBlock(abd::synth::AudioBlockView audio,
                      const abd::synth::MidiEvent* midiEvents,
                      int numMidiEvents) noexcept;

    [[nodiscard]] VoiceManager& getVoiceManager() noexcept { return voiceManager_; }
    [[nodiscard]] const VoiceManager& getVoiceManager() const noexcept { return voiceManager_; }

    [[nodiscard]] MIDI::MIDIProcessor& getMidiProcessor() noexcept { return midiProcessor_; }
    [[nodiscard]] const MIDI::MIDIProcessor& getMidiProcessor() const noexcept { return midiProcessor_; }

    [[nodiscard]] DSP::Effects::EffectsChain& getEffectsChain() noexcept { return effectsChain_; }
    [[nodiscard]] const DSP::Effects::EffectsChain& getEffectsChain() const noexcept { return effectsChain_; }

    [[nodiscard]] const ParameterSnapshot& getSnapshot() const noexcept { return snapshot_; }
    [[nodiscard]] int getActiveVoiceCount() const noexcept { return voiceManager_.getActiveVoiceCount(); }

private:
    double sampleRate_ = 44100.0;
    VoiceManager voiceManager_;
    MIDI::MIDIProcessor midiProcessor_;
    DSP::Effects::EffectsChain effectsChain_;
    ParameterSnapshot snapshot_{};
    FlatParamStore* boundStore_ = nullptr;
    bool customEnvelopes_       = false;
};

} // namespace Core
} // namespace CZ101
