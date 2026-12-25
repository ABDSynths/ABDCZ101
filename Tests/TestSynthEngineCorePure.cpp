// ============================================================================
// ABDCZ101 — Tests/TestSynthEngineCorePure.cpp
// Pure C++20 smoke test for abdcz101_core_pure (0 JUCE dependencies).
// Covers Desktop/Pi (PhaseReal=8, 16 voices) & Embedded (PhaseReal=4, 4 voices).
// ============================================================================

#include "Core/FlatParamStore.h"
#include "Core/SynthEngineCore.h"
#include "State/ParameterRegistry.gen.h"
#include <SynthCore/EngineTypes.h>

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <memory>
#include <vector>

#ifdef ABD_EMBEDDED_FLOAT32
static_assert(sizeof(abd::synth::PhaseReal) == 4, "Embedded build must use 32-bit PhaseReal");
#else
static_assert(sizeof(abd::synth::PhaseReal) == 8, "Desktop/Pi build must preserve 64-bit PhaseReal");
#endif

#ifdef ABD_EMBEDDED_STATIC
static_assert(CZ101::Core::VoiceManager::MAX_VOICES == 4, "Embedded static profile must cap CZ101 voices to 4");
#endif

int main()
{
    using namespace CZ101::Core;

    if (CZ101::ParameterRegistry::getRegistry().size() != FlatParamStore::kNumParams)
    {
        std::fprintf(stderr, "FAIL: registry size (%zu) != FlatParamStore::kNumParams (%zu)\n",
                     CZ101::ParameterRegistry::getRegistry().size(), FlatParamStore::kNumParams);
        return 1;
    }

    auto store = std::make_unique<FlatParamStore>();
    store->setById("OSC1_WAVEFORM", 0.0f); // Sawtooth
    store->setById("OSC1_LEVEL", 1.0f);
    store->setById("LINE_SELECT", 2.0f); // 1+1
    store->setById("MASTER_VOLUME", 0.9f);
    store->setById("CHORUS_MIX", 0.25f);
    store->setById("DCA_ATTACK", 0.0f);
    store->setById("DCA_SUSTAIN", 1.0f);
    store->setById("DCA_RELEASE", 0.05f);
#if ABDCZ101_FX_PROFILE >= 1
    store->setById("OPERATION_MODE", 3.0f); // Modern (Full FX chain)
#else
    store->setById("OPERATION_MODE", 0.0f); // Classic 101
#endif

    auto engine = std::make_unique<SynthEngineCore>();
    engine->bindFlatParamStore(store.get(), true);
    engine->prepare(44100.0, 256);

    constexpr int kBlockSize = 256;
    std::vector<float> left(kBlockSize, 0.0f);
    std::vector<float> right(kBlockSize, 0.0f);

    // 1. Idle block must be finite and silent
    {
        abd::synth::AudioBlockView view(left.data(), right.data(), kBlockSize);
        engine->processBlock(view, nullptr, 0);
        float maxAbs = 0.0f;
        for (int i = 0; i < kBlockSize; ++i)
        {
            if (!std::isfinite(left[i]) || !std::isfinite(right[i]))
            {
                std::fprintf(stderr, "FAIL: non-finite sample in idle block\n");
                return 2;
            }
            maxAbs = std::max(maxAbs, std::max(std::abs(left[i]), std::abs(right[i])));
        }
        if (maxAbs > 1e-5f)
        {
            std::fprintf(stderr, "FAIL: idle block not silent (maxAbs=%.6f)\n", static_cast<double>(maxAbs));
            return 3;
        }
    }

    // 2. Chord NoteOn + ModWheel CC1, render 16 blocks
    double energy      = 0.0;
    size_t sampleCount = 0;
    int totalBlocks    = 0;

    {
        abd::synth::MidiEvent events[3] = {
            abd::synth::MidiEvent::noteOn(1, 60, 0.85f, 0),
            abd::synth::MidiEvent::noteOn(1, 64, 0.80f, 32),
            abd::synth::MidiEvent::controller(1, 1, 64, 0)};
        std::fill(left.begin(), left.end(), 0.0f);
        std::fill(right.begin(), right.end(), 0.0f);
        abd::synth::AudioBlockView view(left.data(), right.data(), kBlockSize);
        engine->processBlock(view, events, 3);
        ++totalBlocks;

        for (int i = 0; i < kBlockSize; ++i)
        {
            if (!std::isfinite(left[i]) || !std::isfinite(right[i]))
            {
                std::fprintf(stderr, "FAIL: non-finite sample in noteOn block\n");
                return 4;
            }
            energy += static_cast<double>(left[i]) * static_cast<double>(left[i]) + static_cast<double>(right[i]) * static_cast<double>(right[i]);
        }
        sampleCount += static_cast<size_t>(kBlockSize) * 2;
    }

    for (int b = 0; b < 15; ++b)
    {
        std::fill(left.begin(), left.end(), 0.0f);
        std::fill(right.begin(), right.end(), 0.0f);
        abd::synth::AudioBlockView view(left.data(), right.data(), kBlockSize);
        engine->processBlock(view, nullptr, 0);
        ++totalBlocks;

        for (int i = 0; i < kBlockSize; ++i)
        {
            if (!std::isfinite(left[i]) || !std::isfinite(right[i]))
            {
                std::fprintf(stderr, "FAIL: non-finite sample in sustain block %d\n", b);
                return 5;
            }
            energy += static_cast<double>(left[i]) * static_cast<double>(left[i]) + static_cast<double>(right[i]) * static_cast<double>(right[i]);
        }
        sampleCount += static_cast<size_t>(kBlockSize) * 2;
    }

    const double rms = std::sqrt(energy / static_cast<double>(sampleCount));
    if (!(rms > 1e-3))
    {
        std::fprintf(stderr, "FAIL: rendered RMS too low (rms=%.8f)\n", rms);
        return 6;
    }

    // 3. NoteOff release blocks
    {
        abd::synth::MidiEvent offEvents[2] = {
            abd::synth::MidiEvent::noteOff(1, 60, 0.0f, 0),
            abd::synth::MidiEvent::noteOff(1, 64, 0.0f, 0)};
        for (int b = 0; b < 8; ++b)
        {
            std::fill(left.begin(), left.end(), 0.0f);
            std::fill(right.begin(), right.end(), 0.0f);
            abd::synth::AudioBlockView view(left.data(), right.data(), kBlockSize);
            engine->processBlock(view, (b == 0) ? offEvents : nullptr, (b == 0) ? 2 : 0);
            ++totalBlocks;
            for (int i = 0; i < kBlockSize; ++i)
            {
                if (!std::isfinite(left[i]) || !std::isfinite(right[i]))
                {
                    std::fprintf(stderr, "FAIL: non-finite sample in release block %d\n", b);
                    return 7;
                }
            }
        }
    }

    std::printf(
        "PASS: fx_profile=%d max_voices=%d sizeof(PhaseReal)=%zu sizeof(SynthEngineCore)=%zu rms=%.6f blocks=%d\n",
        static_cast<int>(ABDCZ101_FX_PROFILE),
        VoiceManager::MAX_VOICES,
        sizeof(abd::synth::PhaseReal),
        sizeof(SynthEngineCore),
        rms,
        totalBlocks);
    return 0;
}
