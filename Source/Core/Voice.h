#pragma once

#include "../DSP/Envelopes/MultiStageEnv.h"
#include "../DSP/Filters/ResonantFilter.h"
#include "../DSP/Modulation/LFO.h"
#include "../DSP/Oscillators/PhaseDistOsc.h"
#include "VoiceTypes.h"
#include <SynthCore/LinearSmoother.h>
#include <SynthCore/VelocitySensitivityCurves.h>
#include <algorithm>
#include <array>
#include <cstdint>

namespace CZ101::DSP
{
using VelocityCurve                = abdsynth::core::VelocityCurve;
using VelocitySensitivityProcessor = abdsynth::core::VelocitySensitivityProcessor;
} // namespace CZ101::DSP

namespace CZ101
{
namespace Core
{

struct ParameterSnapshot;

/**
 * @brief Voice - Complete synthesizer voice
 *
 * Integrates oscillators and envelopes to create the CZ-101 sound.
 * Architecture: DCO (oscillators) -> DCW (timbre envelope) -> DCA (amplitude envelope)
 */
class Voice
{
public:
    using ModulationMatrix         = VoiceModulationMatrix;
    using VoiceNoiseRng            = VoiceNoiseGenerator;
    using ADSRParams               = VoiceADSRParams;
    using SmoothedModulationMatrix = VoiceSmoothedModMatrix;

    Voice();

    void applySnapshot(const ParameterSnapshot* snapshot) noexcept;
    void setSampleRate(double sampleRate) noexcept;
    void setModel(DSP::MultiStageEnvelope::Model newModel) noexcept;
    void setToneRateScale(float scale) noexcept;

    // Note control
    void noteOn(int midiNote, float velocity) noexcept;
    void noteOff() noexcept;
    void reset() noexcept;

    // Oscillator 1 & 2 parameters
    void setOsc1Waveforms(DSP::PhaseDistOscillator::CzWaveform first, DSP::PhaseDistOscillator::CzWaveform second, DSP::PhaseDistOscillator::CzWindow window = DSP::PhaseDistOscillator::WIN_NONE) noexcept;
    void setOsc1Level(float level) noexcept;
    void setOsc2Waveforms(DSP::PhaseDistOscillator::CzWaveform first, DSP::PhaseDistOscillator::CzWaveform second, DSP::PhaseDistOscillator::CzWindow window = DSP::PhaseDistOscillator::WIN_NONE) noexcept;
    void setOsc2Level(float level) noexcept;
    void setOsc2Detune(float semitones) noexcept;
    void setOsc2DetuneHardware(int oct, int coarse, int fineCents) noexcept;

    void setHardSync(bool enabled) noexcept;
    void setLineModulation(int mode) noexcept;
    void setModSpecial(bool enabled) noexcept;
    void setGlideTime(float seconds) noexcept;

    // Modulation (LFO)
    void setVibratoDepth(float semitones) noexcept;
    void setLFOFrequency(float hz) noexcept;
    void setLFOWaveform(DSP::LFO::Waveform waveform) noexcept;
    void setLFODelay(float seconds) noexcept;

    // Global Pitch & Volume
    void setPitchBend(float semitones) noexcept;
    void setMasterTune(float semitones) noexcept;
    void setMasterVolume(float level) noexcept;

    // Modern Filter
    void setFilterCutoff(float frequency) noexcept { lpf.setCutoff(frequency); }
    void setFilterResonance(float reso) noexcept { lpf.setResonance(reso); }
    void setHPF(float frequency) noexcept { hpf.setCutoff(frequency); }

    // Modulation Sources
    void setModWheel(float value) noexcept { modWheel = value; }
    void setAftertouch(float value) noexcept { aftertouch = value; }

    void setModulationMatrix(const ModulationMatrix& m) noexcept;
    float getModSlotSourceValue(int source) const noexcept;
    float getModSlotContribution(int dest) const noexcept;
    float getPan() const noexcept { return panValue.getCurrentValue(); }

    void setOversamplingFactor(int factor) noexcept { oversamplingFactor = std::clamp(factor, 1, 4); }
    void setHardwareNoiseEnabled(bool enabled) noexcept { hardwareNoiseEnabled = enabled; }

    // DCW Envelope
    void setDCWAttack(float seconds) noexcept;
    void setDCWDecay(float seconds) noexcept;
    void setDCWSustain(float level) noexcept;
    void setDCWRelease(float seconds) noexcept;
    void setDCWStage(int line, int index, float rate, float level) noexcept;
    void setDCWSustainPoint(int line, int index) noexcept;
    void setDCWEndPoint(int line, int index) noexcept;
    void getDCWStage(int line, int index, float& rate, float& level) const noexcept;
    int getDCWSustainPoint(int line) const noexcept;
    int getDCWEndPoint(int line) const noexcept;

    // DCA Envelope
    void setDCAStage(int line, int index, float rate, float level) noexcept;
    void setDCASustainPoint(int line, int index) noexcept;
    void setDCAEndPoint(int line, int index) noexcept;
    void getDCAStage(int line, int index, float& rate, float& level) const noexcept;
    int getDCASustainPoint(int line) const noexcept;
    int getDCAEndPoint(int line) const noexcept;
    void setDCAAttack(float seconds) noexcept;
    void setDCADecay(float seconds) noexcept;
    void setDCASustain(float level) noexcept;
    void setDCARelease(float seconds) noexcept;

    // Pitch Envelope (DCO)
    void setPitchStage(int line, int index, float rate, float level) noexcept;
    void setPitchSustainPoint(int line, int index) noexcept;
    void setPitchEndPoint(int line, int index) noexcept;
    void getPitchStage(int line, int index, float& rate, float& level) const noexcept;
    int getPitchSustainPoint(int line) const noexcept;
    int getPitchEndPoint(int line) const noexcept;

    // Rendering
    float renderNextSample() noexcept;

    bool isActive() const noexcept { return dcaEnvelope1.isActive() || dcaEnvelope2.isActive(); }
    bool isReleasing() const noexcept { return dcaEnvelope1.isReleased() || dcaEnvelope2.isReleased(); }
    int getCurrentNote() const noexcept { return currentNote; }
    int64_t getLastNoteOnTime() const noexcept { return lastNoteOnTime; }

private:
    float applyLineModulation(float osc1Sample, float osc2Sample, bool osc1Wrapped) noexcept;

    DSP::PhaseDistOscillator osc1;
    DSP::PhaseDistOscillator osc2;
    DSP::ResonantFilter lpf;
    DSP::ResonantFilter hpf;

    DSP::MultiStageEnvelope dcwEnvelope1;
    DSP::MultiStageEnvelope dcaEnvelope1;
    DSP::MultiStageEnvelope pitchEnvelope1;
    DSP::MultiStageEnvelope dcwEnvelope2;
    DSP::MultiStageEnvelope dcaEnvelope2;
    DSP::MultiStageEnvelope pitchEnvelope2;

    int currentNote       = -1;
    float currentVelocity = 1.0f;

    abd::synth::LinearSmoother<float> osc1Level{0.5f};
    abd::synth::LinearSmoother<float> osc2Level{0.5f};
    abd::synth::LinearSmoother<float> osc2Detune{0.0f};
    float baseFrequency = 440.0f;
    abd::synth::LinearSmoother<float> currentDetuneFactor{1.0f};

    bool isHardSyncEnabled = false;
    int lineModulation     = 0;
    bool modSpecial        = false;
    float currentNoiseVal  = 0.0f;
    float modDetuneDelay   = 0.0f;

    float glideTime        = 0.0f;
    float currentFrequency = 440.0f;
    float targetFrequency  = 440.0f;

    DSP::LFO lfoModule;
    abd::synth::LinearSmoother<float> vibratoDepth{0.0f};
    float lastLfoValue = 0.0f;

    abd::synth::LinearSmoother<float> pitchBendFactor{1.0f};
    float pitchBendSemitones = 0.0f;
    abd::synth::LinearSmoother<float> masterTuneFactor{1.0f};
    abd::synth::LinearSmoother<float> panValue{0.5f};
    float lastNoiseValue = 0.0f;

    CZ101::DSP::VelocityCurve velocityCurve;
    float velModAmp      = 1.0f;
    float velModPitch    = 1.0f;
    float velModAttack   = 1.0f;
    float velModDcw      = 1.0f;
    float velModVibDepth = 1.0f;

    float modWheel   = 0.0f;
    float aftertouch = 0.0f;
    ModulationMatrix matrix;

    bool hardwareNoiseEnabled = false;
    float getAuthenticNoise(int note, float dcwLevel) noexcept;
    VoiceNoiseRng noiseGen;

    void setMasterBend(float semitones) noexcept { pitchBendFactor.setTargetValue(std::exp2(semitones / 12.0f)); }
    int64_t lastNoteOnTime = 0;
    float toneRateScale    = 1.0f;

    void processControlRate() noexcept;
    void calculateEnvelopeValues() noexcept;
    void calculateLFOAndVibrato() noexcept;
    void calculateDCWModulation() noexcept;
    void calculateDCAModulation() noexcept;
    void calculatePitchModulation() noexcept;
    float renderOscillators() noexcept;
    float applyPostProcessing(float rawMix) noexcept;
    float midiNoteToFrequency(int midiNote) const noexcept;

    abd::synth::LinearSmoother<float> masterVolume{1.0f};
    int oversamplingFactor = 1;

    ADSRParams dcwADSR1, dcwADSR2;
    ADSRParams dcaADSR1, dcaADSR2;
    ADSRParams pitchADSR1, pitchADSR2;

    void updateDCWEnvelopeFromADSR(int line) noexcept;
    void updateDCAEnvelopeFromADSR(int line) noexcept;
    void updatePitchEnvelopeFromADSR(int line) noexcept;

    double sampleRate      = 44100.0;
    uint32_t sampleCounter = 0;
    float cachedFreq1      = 440.0f;
    float cachedFreq2      = 440.0f;
    float dcwVal1 = 0.0f, dcaVal1 = 0.0f, pitchVal1 = 0.5f;
    float dcwVal2 = 0.0f, dcaVal2 = 0.0f, pitchVal2 = 0.5f;
    float pitchMod1 = 1.0f, pitchMod2 = 1.0f;
    float vibratoMod = 1.0f;

    SmoothedModulationMatrix smoothedMatrix;
};

} // namespace Core
} // namespace CZ101
