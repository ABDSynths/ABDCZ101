#pragma once

#include "../DSP/Envelopes/ADSRtoStage.h"
#include "../State/ParameterRegistry.gen.h"
#include "AudioThreadSnapshot.h"

#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstddef>
#include <string_view>

#ifndef ABDCZ101_MAX_VOICES
#define ABDCZ101_MAX_VOICES 16
#endif

namespace CZ101
{
namespace Core
{

class FlatParamStore
{
public:
    static constexpr size_t kNumParams = 116;

    FlatParamStore() noexcept
    {
        resetToDefaults();
    }

    FlatParamStore(const FlatParamStore&)            = delete;
    FlatParamStore& operator=(const FlatParamStore&) = delete;

    void resetToDefaults() noexcept
    {
        const auto& reg    = ParameterRegistry::getRegistry();
        const size_t count = std::min(kNumParams, reg.size());
        for (size_t i = 0; i < count; ++i)
        {
            const float clamped = std::clamp(reg[i].defaultValue, reg[i].minValue, reg[i].maxValue);
            values_[i].store(clamped, std::memory_order_relaxed);
        }
    }

    [[nodiscard]] static int findIndex(std::string_view id) noexcept
    {
        const auto& reg    = ParameterRegistry::getRegistry();
        const size_t count = std::min(kNumParams, reg.size());
        for (size_t i = 0; i < count; ++i)
        {
            if (id == reg[i].id)
                return static_cast<int>(i);
        }
        return -1;
    }

    void setRaw(size_t index, float raw) noexcept
    {
        const auto& reg = ParameterRegistry::getRegistry();
        if (index >= kNumParams || index >= reg.size())
            return;
        const float clamped = std::clamp(raw, reg[index].minValue, reg[index].maxValue);
        values_[index].store(clamped, std::memory_order_relaxed);
    }

    bool setById(std::string_view id, float raw) noexcept
    {
        const int idx = findIndex(id);
        if (idx < 0)
            return false;
        setRaw(static_cast<size_t>(idx), raw);
        return true;
    }

    void setNormalized(size_t index, float norm01) noexcept
    {
        const auto& reg = ParameterRegistry::getRegistry();
        if (index >= kNumParams || index >= reg.size())
            return;
        const float n   = std::clamp(norm01, 0.0f, 1.0f);
        const float raw = reg[index].minValue + n * (reg[index].maxValue - reg[index].minValue);
        setRaw(index, raw);
    }

    [[nodiscard]] float getRaw(size_t index) const noexcept
    {
        if (index >= kNumParams)
            return 0.0f;
        return values_[index].load(std::memory_order_relaxed);
    }

    [[nodiscard]] float getById(std::string_view id, float fallback = 0.0f) const noexcept
    {
        const int idx = findIndex(id);
        if (idx < 0)
            return fallback;
        return values_[static_cast<size_t>(idx)].load(std::memory_order_relaxed);
    }

    [[nodiscard]] std::atomic<float>* getRawPtr(size_t index) noexcept
    {
        return (index < kNumParams) ? &values_[index] : nullptr;
    }

    [[nodiscard]] const std::atomic<float>* getRawPtr(size_t index) const noexcept
    {
        return (index < kNumParams) ? &values_[index] : nullptr;
    }

    void buildSnapshot(ParameterSnapshot& snap, bool includeAdsrEnvelopes = true, double sampleRate = 44100.0) const noexcept
    {
        auto raw = [this](std::string_view id, float defVal = 0.0f) -> float {
            return getById(id, defVal);
        };
        auto rawInt = [&raw](std::string_view id, int defVal = 0) -> int {
            return static_cast<int>(std::lround(raw(id, static_cast<float>(defVal))));
        };

        // DCO 1
        snap.dco1.wave1  = rawInt("OSC1_WAVEFORM", 0);
        snap.dco1.window = rawInt("OSC1_WINDOW", 0);
        const int w1_2   = rawInt("OSC1_WAVEFORM2", 0);
        snap.dco1.wave2  = (w1_2 == 0) ? 8 : (w1_2 - 1);
        snap.dco1.level  = raw("OSC1_LEVEL", 1.0f);

        // DCO 2
        snap.dco2.wave1        = rawInt("OSC2_WAVEFORM", 0);
        snap.dco2.window       = rawInt("OSC2_WINDOW", 0);
        const int w2_2         = rawInt("OSC2_WAVEFORM2", 0);
        snap.dco2.wave2        = (w2_2 == 0) ? 8 : (w2_2 - 1);
        snap.dco2.level        = raw("OSC2_LEVEL", 0.0f);
        snap.dco2.octave       = rawInt("DETUNE_OCT", 0);
        snap.dco2.coarse       = rawInt("DETUNE_COARSE", 0);
        snap.dco2.fine         = rawInt("DETUNE_FINE", 0);
        snap.dco2.legacyDetune = raw("OSC2_DETUNE", 0.0f);

        // 1+1 Logic
        const int lineSel = rawInt("LINE_SELECT", 2);
        if (lineSel == 2)
        {
            snap.dco2.wave1  = snap.dco1.wave1;
            snap.dco2.window = snap.dco1.window;
            snap.dco2.wave2  = snap.dco1.wave2;
            snap.dco2.level  = snap.dco1.level;
        }
        if (lineSel == 0) snap.dco2.level = 0.0f;
        if (lineSel == 1) snap.dco1.level = 0.0f;

        // Line Mod
        snap.lineMod.mode    = rawInt("LINE_MODULATION", 0);
        snap.lineMod.special = raw("MOD_SPECIAL", 0.0f) >= 0.5f;

        // System
        snap.system.masterVol  = raw("MASTER_VOLUME", 1.0f);
        snap.system.masterTune = raw("MASTER_TUNE", 0.0f) / 100.0f;
        snap.system.bendRange  = static_cast<float>(rawInt("PITCH_BEND_RANGE", 2));
        snap.system.opMode     = rawInt("OPERATION_MODE", 0);

        const bool isDualLine = (lineSel >= 2);
        if (snap.system.opMode == 0)
            snap.system.voiceLimit = isDualLine ? 4 : 8;
        else if (snap.system.opMode == 1 || snap.system.opMode == 2)
            snap.system.voiceLimit = isDualLine ? 8 : 16;
        else
            snap.system.voiceLimit = 16;

        snap.system.voiceLimit    = std::min(snap.system.voiceLimit, static_cast<int>(ABDCZ101_MAX_VOICES));
        snap.system.hardwareNoise = raw("HARDWARE_NOISE", 1.0f) >= 0.5f;
        const int osQ             = rawInt("OVERSAMPLING_QUALITY", 0);
        snap.system.oversampling  = (osQ == 0) ? 1 : (osQ == 1 ? 2 : 4);
        snap.system.midiChannel   = rawInt("MIDI_CH", 1);

        // Mod Matrix
        snap.mod.veloDcw        = raw("MOD_VELO_DCW", 0.0f);
        snap.mod.veloAmp        = raw("MOD_VELO_DCA", 1.0f);
        snap.mod.wheelToDcw     = raw("MOD_WHEEL_DCW", 0.0f);
        snap.mod.wheelToLfoRate = raw("MOD_WHEEL_LFORATE", 0.0f);
        snap.mod.wheelToVibrato = raw("MOD_WHEEL_VIB", 0.0f);
        snap.mod.atToDcw        = raw("MOD_AT_DCW", 0.0f);
        snap.mod.atToVibrato    = raw("MOD_AT_VIB", 0.0f);
        snap.mod.keyFollowDcw   = rawInt("KEY_FOLLOW_DCW", 0);
        snap.mod.keyFollowAmp   = rawInt("KEY_FOLLOW_DCA", 0);
        snap.mod.keyFollowDco   = rawInt("KEY_FOLLOW_DCO", 2);
        snap.mod.detune         = (raw("HARD_SYNC", 0.0f) >= 0.5f) ? 1 : 0;
        snap.mod.glideTime      = raw("GLIDE", 0.0f);
        snap.mod.opMode         = snap.system.opMode;

        snap.mod.line1VeloPitch = raw("LINE1_VELO_PITCH", 0.0f);
        snap.mod.line1VeloDcw   = raw("LINE1_VELO_DCW", 0.0f);
        snap.mod.line1VeloDca   = raw("LINE1_VELO_DCA", 0.0f);
        snap.mod.line2VeloPitch = raw("LINE2_VELO_PITCH", 0.0f);
        snap.mod.line2VeloDcw   = raw("LINE2_VELO_DCW", 0.0f);
        snap.mod.line2VeloDca   = raw("LINE2_VELO_DCA", 0.0f);

        snap.mod.line1KfPitch = raw("LINE1_KF_PITCH", 0.0f);
        snap.mod.line1KfDcw   = raw("LINE1_KF_DCW", 0.0f);
        snap.mod.line1KfDca   = raw("LINE1_KF_DCA", 0.0f);
        snap.mod.line2KfPitch = raw("LINE2_KF_PITCH", 0.0f);
        snap.mod.line2KfDcw   = raw("LINE2_KF_DCW", 0.0f);
        snap.mod.line2KfDca   = raw("LINE2_KF_DCA", 0.0f);

        // LFO
        snap.lfo.rate     = raw("LFO_RATE", 5.0f);
        snap.lfo.waveform = rawInt("LFO_WAVE", 0);
        snap.lfo.depth    = raw("LFO_DEPTH", 0.0f);
        snap.lfo.delay    = raw("LFO_DELAY", 0.0f);

        // Arp
        snap.arp.enabled   = raw("ARP_ENABLED", 0.0f) >= 0.5f;
        snap.arp.latch     = raw("ARP_LATCH", 0.0f) >= 0.5f;
        snap.arp.rate      = rawInt("ARP_RATE", 2);
        snap.arp.pattern   = rawInt("ARP_PATTERN", 0);
        snap.arp.octave    = std::clamp(rawInt("ARP_OCTAVE", 1), 1, 4);
        snap.arp.gate      = raw("ARP_GATE", 0.5f);
        snap.arp.swing     = raw("ARP_SWING", 0.0f);
        snap.arp.swingMode = rawInt("ARP_SWING_MODE", 0);

        // Effects
        snap.effects.chorusOn    = true;
        snap.effects.chorusRate  = raw("CHORUS_RATE", 0.5f);
        snap.effects.chorusDepth = raw("CHORUS_DEPTH", 0.2f);
        snap.effects.chorusMix   = raw("CHORUS_MIX", 0.3f);

        snap.effects.delayTime = raw("DELAY_TIME", 0.5f);
        snap.effects.delayFb   = raw("DELAY_FEEDBACK", 0.3f);
        snap.effects.delayMix  = raw("DELAY_MIX", 0.0f);

        snap.effects.reverbSize       = raw("REVERB_SIZE", 0.5f);
        const float spaceContribution = (snap.system.opMode == 3)
                                            ? (raw("MACRO_SPACE", 0.0f) * 0.5f)
                                            : 0.0f;
        snap.effects.reverbMix        = std::clamp(raw("REVERB_MIX", 0.2f) + spaceContribution, 0.0f, 1.0f);

        snap.effects.driveAmount = raw("DRIVE_AMOUNT", 0.0f);
        snap.effects.driveColor  = raw("DRIVE_COLOR", 0.5f);
        snap.effects.driveMix    = raw("DRIVE_MIX", 0.0f);

        snap.effects.lpfCutoff = raw("MODERN_LPF_CUTOFF", 20000.0f);
        snap.effects.lpfReso   = raw("MODERN_LPF_RESO", 0.0f);
        snap.effects.hpfCutoff = raw("MODERN_HPF_CUTOFF", 20.0f);

        if (includeAdsrEnvelopes)
        {
            std::array<float, 8> rates{};
            std::array<float, 8> levels{};
            int sus = 2;
            int end = 3;

            DSP::ADSRtoStageConverter::convertADSR(
                raw("DCA_ATTACK", 0.0f) * 1000.0f,
                raw("DCA_DECAY", 0.0f) * 1000.0f,
                raw("DCA_SUSTAIN", 1.0f),
                raw("DCA_RELEASE", 0.05f) * 1000.0f,
                rates, levels, sus, end, sampleRate);
            for (int i = 0; i < 8; ++i)
            {
                snap.envelopes.dca1.rates[i]  = rates[i];
                snap.envelopes.dca1.levels[i] = levels[i];
            }
            snap.envelopes.dca1.sustain = sus;
            snap.envelopes.dca1.end     = end;
            snap.envelopes.dca2         = snap.envelopes.dca1;

            DSP::ADSRtoStageConverter::convertADSR(
                raw("DCW_ATTACK", 0.0f) * 1000.0f,
                raw("DCW_DECAY", 0.0f) * 1000.0f,
                raw("DCW_SUSTAIN", 1.0f),
                raw("DCW_RELEASE", 0.05f) * 1000.0f,
                rates, levels, sus, end, sampleRate);
            for (int i = 0; i < 8; ++i)
            {
                snap.envelopes.dcw1.rates[i]  = rates[i];
                snap.envelopes.dcw1.levels[i] = levels[i];
            }
            snap.envelopes.dcw1.sustain = sus;
            snap.envelopes.dcw1.end     = end;
            snap.envelopes.dcw2         = snap.envelopes.dcw1;

            for (int i = 0; i < 8; ++i)
            {
                snap.envelopes.pitch1.rates[i]  = 0.99f;
                snap.envelopes.pitch1.levels[i] = 0.5f;
            }
            snap.envelopes.pitch1.sustain = 0;
            snap.envelopes.pitch1.end     = 0;
            snap.envelopes.pitch2         = snap.envelopes.pitch1;
        }
    }

private:
    std::array<std::atomic<float>, kNumParams> values_{};
};

} // namespace Core
} // namespace CZ101
