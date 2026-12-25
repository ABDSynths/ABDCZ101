#include "VoiceManager.h"

namespace CZ101
{
namespace Core
{

void VoiceManager::setToneRateScale(float scale) noexcept
{
    applyToAllVoices([scale](Voice& v) { v.setToneRateScale(scale); });
}

void VoiceManager::setSampleRate(double sampleRate) noexcept
{
    applyToAllVoices([sampleRate](Voice& v) { v.setSampleRate(sampleRate); });
    referenceVoice.setSampleRate(sampleRate);
}

void VoiceManager::setOsc1Waveforms(int fIdx, int sIdx, int wIdx) noexcept
{
    auto f = static_cast<DSP::PhaseDistOscillator::CzWaveform>(fIdx);
    auto s = static_cast<DSP::PhaseDistOscillator::CzWaveform>(sIdx);
    auto w = static_cast<DSP::PhaseDistOscillator::CzWindow>(wIdx);
    applyToAllVoices([f, s, w](Voice& v) { v.setOsc1Waveforms(f, s, w); });
}

void VoiceManager::setOsc1Level(float level) noexcept
{
    applyToAllVoices([level](Voice& v) { v.setOsc1Level(level); });
}

void VoiceManager::setOsc2Waveforms(int fIdx, int sIdx, int wIdx) noexcept
{
    auto f = static_cast<DSP::PhaseDistOscillator::CzWaveform>(fIdx);
    auto s = static_cast<DSP::PhaseDistOscillator::CzWaveform>(sIdx);
    auto w = static_cast<DSP::PhaseDistOscillator::CzWindow>(wIdx);
    applyToAllVoices([f, s, w](Voice& v) { v.setOsc2Waveforms(f, s, w); });
}

void VoiceManager::setOsc2Level(float level) noexcept
{
    applyToAllVoices([level](Voice& v) { v.setOsc2Level(level); });
}

void VoiceManager::setOsc2Detune(float cents) noexcept
{
    applyToAllVoices([cents](Voice& v) { v.setOsc2Detune(cents); });
}

void VoiceManager::setOsc2DetuneHardware(int oct, int coarse, int fineCents) noexcept
{
    applyToAllVoices([oct, coarse, fineCents](Voice& v) { v.setOsc2DetuneHardware(oct, coarse, fineCents); });
}

void VoiceManager::setDCWAttack(float s) noexcept
{
    applyToAllVoices([s](Voice& v) { v.setDCWAttack(s); });
}
void VoiceManager::setDCWDecay(float s) noexcept
{
    applyToAllVoices([s](Voice& v) { v.setDCWDecay(s); });
}
void VoiceManager::setDCWSustain(float l) noexcept
{
    applyToAllVoices([l](Voice& v) { v.setDCWSustain(l); });
}
void VoiceManager::setDCWRelease(float s) noexcept
{
    applyToAllVoices([s](Voice& v) { v.setDCWRelease(s); });
}

void VoiceManager::setDCAAttack(float s) noexcept
{
    applyToAllVoices([s](Voice& v) { v.setDCAAttack(s); });
}
void VoiceManager::setDCADecay(float s) noexcept
{
    applyToAllVoices([s](Voice& v) { v.setDCADecay(s); });
}
void VoiceManager::setDCASustain(float l) noexcept
{
    applyToAllVoices([l](Voice& v) { v.setDCASustain(l); });
}
void VoiceManager::setDCARelease(float s) noexcept
{
    applyToAllVoices([s](Voice& v) { v.setDCARelease(s); });
}

// 8-Stage Control
void VoiceManager::setDCWStage(int line, int idx, float r, float l) noexcept
{
    applyToAllVoices([=](Voice& v) { v.setDCWStage(line, idx, r, l); });
}
void VoiceManager::setDCWSustainPoint(int line, int idx) noexcept
{
    applyToAllVoices([=](Voice& v) { v.setDCWSustainPoint(line, idx); });
}
void VoiceManager::setDCWEndPoint(int line, int idx) noexcept
{
    applyToAllVoices([=](Voice& v) { v.setDCWEndPoint(line, idx); });
}

void VoiceManager::setDCAStage(int line, int idx, float r, float l) noexcept
{
    applyToAllVoices([=](Voice& v) { v.setDCAStage(line, idx, r, l); });
}
void VoiceManager::setDCASustainPoint(int line, int idx) noexcept
{
    applyToAllVoices([=](Voice& v) { v.setDCASustainPoint(line, idx); });
}
void VoiceManager::setDCAEndPoint(int line, int idx) noexcept
{
    applyToAllVoices([=](Voice& v) { v.setDCAEndPoint(line, idx); });
}

void VoiceManager::setPitchStage(int line, int idx, float r, float l) noexcept
{
    applyToAllVoices([=](Voice& v) { v.setPitchStage(line, idx, r, l); });
}
void VoiceManager::setPitchSustainPoint(int line, int idx) noexcept
{
    applyToAllVoices([=](Voice& v) { v.setPitchSustainPoint(line, idx); });
}
void VoiceManager::setPitchEndPoint(int line, int idx) noexcept
{
    applyToAllVoices([=](Voice& v) { v.setPitchEndPoint(line, idx); });
}

// Getters
void VoiceManager::getDCWStage(int line, int idx, float& r, float& l) const noexcept
{
    referenceVoice.getDCWStage(line, idx, r, l);
}
int VoiceManager::getDCWSustainPoint(int line) const noexcept
{
    return referenceVoice.getDCWSustainPoint(line);
}
int VoiceManager::getDCWEndPoint(int line) const noexcept
{
    return referenceVoice.getDCWEndPoint(line);
}

void VoiceManager::getDCAStage(int line, int idx, float& r, float& l) const noexcept
{
    referenceVoice.getDCAStage(line, idx, r, l);
}
int VoiceManager::getDCASustainPoint(int line) const noexcept
{
    return referenceVoice.getDCASustainPoint(line);
}
int VoiceManager::getDCAEndPoint(int line) const noexcept
{
    return referenceVoice.getDCAEndPoint(line);
}

void VoiceManager::getPitchStage(int line, int idx, float& r, float& l) const noexcept
{
    referenceVoice.getPitchStage(line, idx, r, l);
}
int VoiceManager::getPitchSustainPoint(int line) const noexcept
{
    return referenceVoice.getPitchSustainPoint(line);
}
int VoiceManager::getPitchEndPoint(int line) const noexcept
{
    return referenceVoice.getPitchEndPoint(line);
}

void VoiceManager::setHardSync(bool e) noexcept
{
    applyToAllVoices([e](Voice& v) { v.setHardSync(e); });
}
void VoiceManager::setLineModulation(int m) noexcept
{
    applyToAllVoices([m](Voice& v) { v.setLineModulation(m); });
}
void VoiceManager::setModSpecial(bool e) noexcept
{
    applyToAllVoices([e](Voice& v) { v.setModSpecial(e); });
}
void VoiceManager::setGlideTime(float s) noexcept
{
    applyToAllVoices([s](Voice& v) { v.setGlideTime(s); });
}
void VoiceManager::setMasterTune(float s) noexcept
{
    applyToAllVoices([s](Voice& v) { v.setMasterTune(s); });
}
void VoiceManager::setMasterVolume(float l) noexcept
{
    applyToAllVoices([l](Voice& v) { v.setMasterVolume(l); });
}
void VoiceManager::setPitchBend(float s) noexcept
{
    applyToAllVoices([s](Voice& v) { v.setPitchBend(s); });
}

void VoiceManager::setFilterCutoff(float f) noexcept
{
    applyToAllVoices([f](Voice& v) { v.setFilterCutoff(f); });
}
void VoiceManager::setFilterResonance(float r) noexcept
{
    applyToAllVoices([r](Voice& v) { v.setFilterResonance(r); });
}
void VoiceManager::setHPF(float f) noexcept
{
    applyToAllVoices([f](Voice& v) { v.setHPF(f); });
}

void VoiceManager::setModWheel(float value) noexcept
{
    applyToAllVoices([value](Voice& v) { v.setModWheel(value); });
}
void VoiceManager::setAftertouch(float value) noexcept
{
    applyToAllVoices([value](Voice& v) { v.setAftertouch(value); });
}
void VoiceManager::setModulationMatrix(const Voice::ModulationMatrix& matrix) noexcept
{
    applyToAllVoices([&matrix](Voice& v) { v.setModulationMatrix(matrix); });
}

void VoiceManager::setVibratoDepth(float s) noexcept
{
    applyToAllVoices([s](Voice& v) { v.setVibratoDepth(s); });
}
void VoiceManager::setLFOFrequency(float hz) noexcept
{
    applyToAllVoices([hz](Voice& v) { v.setLFOFrequency(hz); });
}
void VoiceManager::setLFOWaveform(DSP::LFO::Waveform w) noexcept
{
    applyToAllVoices([w](Voice& v) { v.setLFOWaveform(w); });
}
void VoiceManager::setLFODelay(float s) noexcept
{
    applyToAllVoices([s](Voice& v) { v.setLFODelay(s); });
}

void VoiceManager::setOversamplingFactor(int factor) noexcept
{
    applyToAllVoices([factor](Voice& v) { v.setOversamplingFactor(factor); });
}
void VoiceManager::setHardwareNoiseEnabled(bool enabled) noexcept
{
    applyToAllVoices([enabled](Voice& v) { v.setHardwareNoiseEnabled(enabled); });
}

} // namespace Core
} // namespace CZ101
