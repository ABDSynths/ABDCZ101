#pragma once

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <map>
#include <mutex>
#include <set>
#include <vector>

namespace CZ101
{
namespace DSP
{

class Arpeggiator
{
public:
    enum class Pattern
    {
        Up,
        Down,
        UpDown,
        Random,
        AsPlayed
    };
    enum class Rate
    {
        _1_4,
        _1_8,
        _1_16,
        _1_32
    };
    enum class SwingMode
    {
        Off,
        _1_8,
        _1_16
    };

    struct ArpEvent
    {
        int note;
        float velocity;
        bool isNoteOn;
    };

    Arpeggiator() {}

    void setSampleRate(double sr) noexcept
    {
        sampleRate = sr;
        updatePhaseIncrement();
    }
    void setTempo(double bpm) noexcept
    {
        currentBpm = bpm;
        updatePhaseIncrement();
    }
    void setEnabled(bool shouldBeEnabled) noexcept
    {
        enabled = shouldBeEnabled;
        if (!enabled) allNotesOff();
    }
    bool isEnabled() const noexcept { return enabled; }

    void setPattern(Pattern p) noexcept
    {
        currentPattern = p;
        reorderBuffer();
    }
    void setRate(Rate r) noexcept
    {
        currentRate = r;
        updatePhaseIncrement();
    }
    void setOctaveRange(int range) noexcept { octaveRange = std::clamp(range, 1, 4); }
    void setLatch(bool shouldLatch) noexcept { latch = shouldLatch; }
    void setGateTime(float g) noexcept { gateTime = std::clamp(g, 0.05f, 1.0f); }
    void setSwing(float s) noexcept { swingAmount = std::clamp(s, 0.0f, 1.0f); }
    void setJitter(float j) noexcept { jitterAmount = std::clamp(j, 0.0f, 1.0f); }
    void setSwingMode(SwingMode m) noexcept { currentSwingMode = m; }

    void noteOn(int note, float velocity);
    void noteOff(int note);
    void process(int numSamples, std::vector<ArpEvent>& outEvents);

    void syncToHost(double /*ppqPosition*/) {}

private:
    double sampleRate = 44100.0;
    double currentBpm = 120.0;
    bool enabled      = false;
    bool latch        = false;

    Pattern currentPattern = Pattern::Up;
    Rate currentRate       = Rate::_1_8;
    int octaveRange        = 1;

    float phase                = 0.0f;
    float gateTime             = 0.5f;
    float swingAmount          = 0.0f;
    SwingMode currentSwingMode = SwingMode::Off;

    std::set<int> heldNotes;
    std::vector<int> activeNotes;
    int currentStep        = 0;
    int absoluteStepCount  = 0;
    int currentPlayingNote = -1;
    int stepsSinceNoteOn   = 0;

    struct FastRandom
    {
        std::uint32_t state = 0x12345678u;
        float nextFloat() noexcept
        {
            std::uint32_t x = state;
            x ^= x << 13;
            x ^= x >> 17;
            x ^= x << 5;
            state = x ? x : 0x12345678u;
            return static_cast<float>(state & 0x00FFFFFFu) / static_cast<float>(0x01000000u);
        }
        int nextInt(int maxExclusive) noexcept
        {
            if (maxExclusive <= 1) return 0;
            nextFloat();
            return static_cast<int>(state % static_cast<std::uint32_t>(maxExclusive));
        }
    };

    float jitterAmount = 0.0f;
    FastRandom rng;

    std::map<int, float> lastVelocities;
    std::mutex lock;

    float getRateMultiplier() const
    {
        switch (currentRate)
        {
            case Rate::_1_4:
                return 1.0f;
            case Rate::_1_8:
                return 0.5f;
            case Rate::_1_16:
                return 0.25f;
            case Rate::_1_32:
                return 0.125f;
            default:
                return 0.5f;
        }
    }

    void updatePhaseIncrement() {}

    void allNotesOff()
    {
        heldNotes.clear();
        activeNotes.clear();
        currentPlayingNote = -1;
        absoluteStepCount  = 0;
    }

    void rebuildActiveBuffer();
    void reorderBuffer();
    void triggerNextStep(std::vector<ArpEvent>& events);
};

} // namespace DSP
} // namespace CZ101

#include "ArpeggiatorImpl.h"
