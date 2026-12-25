#pragma once

#include <SynthCore/LinearSmoother.h>
#include <cstdint>

namespace CZ101::Core
{

struct VoiceModulationMatrix
{
    float veloToDcw      = 0.0f;
    float veloToDca      = 1.0f;
    float wheelToDcw     = 0.0f;
    float wheelToLfoRate = 0.0f;
    float wheelToVibrato = 0.0f;
    float atToDcw        = 0.0f;
    float atToVibrato    = 0.0f;
    float keyTrackDcw    = 0.0f;
    float keyTrackPitch  = 1.0f;
    int kfDco            = 0; // 0:OFF, 1:FIX, 2:VAR
    int kfDcw            = 0;
    int kfDca            = 0;

    int opMode           = 0; // 0:101, 1:5000, 2:CZ-1, 3:Modern
    float line1VeloPitch = 0.0f, line1VeloDcw = 0.0f, line1VeloDca = 0.0f;
    float line2VeloPitch = 0.0f, line2VeloDcw = 0.0f, line2VeloDca = 0.0f;

    float line1KfPitch = 0.0f, line1KfDcw = 0.0f, line1KfDca = 0.0f;
    float line2KfPitch = 0.0f, line2KfDcw = 0.0f, line2KfDca = 0.0f;

    // Free matrix (ABDEEP-style): 8 slots, Source -> Dest -> Depth
    // Sources: 0=None 1=Velocity 2=ModWheel 3=Aftertouch 4=KeyTrack
    //          5=LFO 6=EnvDCW 7=EnvDCA 8=EnvPitch(bipolar)
    //          9=PitchBend 10=Noise 11=AuthKeyTrack (hardware curve)
    // Dests:   0=None 1=DCW 2=DCA 3=Pitch 4=VibratoDepth 5=LFORate
    //          6=Osc2Detune(semitones) 7=Pan
    struct ModSlot
    {
        int source  = 0;
        int dest    = 0;
        float depth = 0.0f; // bipolar -1..1
    };
    static constexpr int kNumModSlots = 8;
    ModSlot slots[kNumModSlots];
};

struct VoiceNoiseGenerator
{
    std::uint32_t state = 0x6D2B79F5u;
    float nextFloat() noexcept
    {
        std::uint32_t x = state;
        x ^= x << 13;
        x ^= x >> 17;
        x ^= x << 5;
        state = x ? x : 0x6D2B79F5u;
        return static_cast<float>(state & 0x00FFFFFFu) / static_cast<float>(0x01000000u);
    }
};

struct VoiceADSRParams
{
    float attackMs     = 10.0f;
    float decayMs      = 200.0f;
    float sustainLevel = 0.5f;
    float releaseMs    = 100.0f;
};

struct VoiceSmoothedModMatrix
{
    abd::synth::LinearSmoother<float> veloToDcw{0.0f};
    abd::synth::LinearSmoother<float> veloToDca{1.0f};
    abd::synth::LinearSmoother<float> wheelToDcw{0.0f};
    abd::synth::LinearSmoother<float> wheelToLfoRate{0.0f};
    abd::synth::LinearSmoother<float> wheelToVibrato{0.0f};
    abd::synth::LinearSmoother<float> atToDcw{0.0f};
    abd::synth::LinearSmoother<float> atToVibrato{0.0f};
    abd::synth::LinearSmoother<float> keyTrackDcw{0.0f};
    abd::synth::LinearSmoother<float> keyTrackPitch{1.0f};
};

} // namespace CZ101::Core
