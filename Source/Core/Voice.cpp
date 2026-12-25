#include "Voice.h"
#include "HardwareConstants.h"
#include <algorithm>
#include <atomic>
#include <cmath>

namespace CZ101
{
namespace Core
{

Voice::Voice()
{
    lpf.setType(DSP::ResonantFilter::LOWPASS);
    lpf.setCutoff(20000.0f);
    hpf.setType(DSP::ResonantFilter::HIGHPASS);
    hpf.setCutoff(20.0f);

    pitchEnvelope1.setInitialValue(0.5f);
    pitchEnvelope2.setInitialValue(0.5f);

    dcaEnvelope1.setType(DSP::MultiStageEnvelope::EnvType::DCA);
    dcaEnvelope2.setType(DSP::MultiStageEnvelope::EnvType::DCA);
    dcwEnvelope1.setType(DSP::MultiStageEnvelope::EnvType::DCW);
    dcwEnvelope2.setType(DSP::MultiStageEnvelope::EnvType::DCW);
    pitchEnvelope1.setType(DSP::MultiStageEnvelope::EnvType::DCO);
    pitchEnvelope2.setType(DSP::MultiStageEnvelope::EnvType::DCO);

    setSampleRate(44100.0);
}

void Voice::setModel(DSP::MultiStageEnvelope::Model newModel) noexcept
{
    dcwEnvelope1.setModel(newModel);
    dcaEnvelope1.setModel(newModel);
    pitchEnvelope1.setModel(newModel);
    dcwEnvelope2.setModel(newModel);
    dcaEnvelope2.setModel(newModel);
    pitchEnvelope2.setModel(newModel);
}

void Voice::setSampleRate(double sr) noexcept
{
    sampleRate = sr;
    osc1.setSampleRate(sr);
    osc2.setSampleRate(sr);
    dcwEnvelope1.setSampleRate(sr);
    dcaEnvelope1.setSampleRate(sr);
    pitchEnvelope1.setSampleRate(sr);
    dcwEnvelope2.setSampleRate(sr);
    dcaEnvelope2.setSampleRate(sr);
    pitchEnvelope2.setSampleRate(sr);
    lpf.setSampleRate(sr);
    hpf.setSampleRate(sr);

    osc1Level.reset(sr, 0.016);
    osc2Level.reset(sr, 0.016);
    masterVolume.reset(sr, 0.016);
    panValue.reset(sr, 0.016);

    double cr = sr / 8.0;
    currentDetuneFactor.reset(cr, 0.016);
    vibratoDepth.reset(cr, 0.016);
    pitchBendFactor.reset(cr, 0.016);
    masterTuneFactor.reset(cr, 0.016);

    lfoModule.setSampleRate(cr);
    smoothedMatrix.veloToDcw.reset(cr, 0.05);
    smoothedMatrix.veloToDca.reset(cr, 0.05);
    smoothedMatrix.wheelToDcw.reset(cr, 0.05);
    smoothedMatrix.wheelToLfoRate.reset(cr, 0.05);
    smoothedMatrix.wheelToVibrato.reset(cr, 0.05);
    smoothedMatrix.atToDcw.reset(cr, 0.05);
    smoothedMatrix.atToVibrato.reset(cr, 0.05);
    smoothedMatrix.keyTrackDcw.reset(cr, 0.05);
    smoothedMatrix.keyTrackPitch.reset(cr, 0.05);
}

void Voice::noteOn(int midiNote, float velocity) noexcept
{
    currentNote     = midiNote;
    currentVelocity = std::floor(velocity * 7.0f + 0.5f) / 7.0f;

    static std::atomic<int64_t> sNoteOnCounter{0};
    lastNoteOnTime = ++sNoteOnCounter;

    float normVel  = velocity;
    velModAmp      = DSP::VelocitySensitivityProcessor::apply(normVel, velocityCurve.amplitudeResponse);
    velModPitch    = DSP::VelocitySensitivityProcessor::applyPitch(normVel, velocityCurve.pitchResponse);
    velModDcw      = DSP::VelocitySensitivityProcessor::apply(normVel, velocityCurve.dcwResponse);
    velModVibDepth = DSP::VelocitySensitivityProcessor::apply(normVel, velocityCurve.vibratoDepthResponse);
    velModAttack   = DSP::VelocitySensitivityProcessor::apply(normVel, velocityCurve.attackResponse);

    float keyDiff       = (midiNote - 60.0f) / 12.0f;
    float kfScalePitch1 = std::pow(2.0f, keyDiff * (matrix.line1KfPitch / 9.0f));
    float kfScaleDcw1   = std::pow(2.0f, keyDiff * (matrix.line1KfDcw / 9.0f));
    float kfScaleDca1   = std::pow(2.0f, keyDiff * (matrix.line1KfDca / 9.0f));
    float kfScalePitch2 = std::pow(2.0f, keyDiff * (matrix.line2KfPitch / 9.0f));
    float kfScaleDcw2   = std::pow(2.0f, keyDiff * (matrix.line2KfDcw / 9.0f));
    float kfScaleDca2   = std::pow(2.0f, keyDiff * (matrix.line2KfDca / 9.0f));

    const float baseRateScale = velModAttack * toneRateScale;

    float legacyDcaKf = 1.0f;
    if (matrix.kfDca > 0)
    {
        legacyDcaKf = std::pow(2.0f, keyDiff * (matrix.kfDca / 9.0f));
    }

    dcaEnvelope1.setRateScaler(baseRateScale * kfScaleDca1 * legacyDcaKf);
    dcaEnvelope2.setRateScaler(baseRateScale * kfScaleDca2 * legacyDcaKf);
    dcwEnvelope1.setRateScaler(baseRateScale * kfScaleDcw1);
    dcwEnvelope2.setRateScaler(baseRateScale * kfScaleDcw2);
    pitchEnvelope1.setRateScaler(baseRateScale * kfScalePitch1);
    pitchEnvelope2.setRateScaler(baseRateScale * kfScalePitch2);

    float dcaScale1 = 1.0f, dcwScale1 = 1.0f, pitchScale1 = 1.0f;
    float dcaScale2 = 1.0f, dcwScale2 = 1.0f, pitchScale2 = 1.0f;

    if (matrix.opMode >= 2)
    {
        float safeVel = std::max(0.0001f, normVel);
        dcaScale1     = std::pow(safeVel, matrix.line1VeloDca / 15.0f);
        dcwScale1     = std::pow(safeVel, matrix.line1VeloDcw / 15.0f);
        pitchScale1   = std::pow(safeVel, matrix.line1VeloPitch / 15.0f);

        dcaScale2   = std::pow(safeVel, matrix.line2VeloDca / 15.0f);
        dcwScale2   = std::pow(safeVel, matrix.line2VeloDcw / 15.0f);
        pitchScale2 = std::pow(safeVel, matrix.line2VeloPitch / 15.0f);
    }

    dcaEnvelope1.setLevelScaler(dcaScale1);
    dcaEnvelope2.setLevelScaler(dcaScale2);
    dcwEnvelope1.setLevelScaler(dcwScale1);
    dcwEnvelope2.setLevelScaler(dcwScale2);
    pitchEnvelope1.setLevelScaler(pitchScale1);
    pitchEnvelope2.setLevelScaler(pitchScale2);

    baseFrequency    = midiNoteToFrequency(midiNote);
    targetFrequency  = baseFrequency;
    currentFrequency = baseFrequency;

    osc1.reset();
    osc2.reset();
    lfoModule.reset();

    dcwEnvelope1.noteOn();
    dcaEnvelope1.noteOn();
    pitchEnvelope1.noteOn();
    dcwEnvelope2.noteOn();
    dcaEnvelope2.noteOn();
    pitchEnvelope2.noteOn();
}

void Voice::noteOff() noexcept
{
    dcwEnvelope1.noteOff();
    dcaEnvelope1.noteOff();
    pitchEnvelope1.noteOff();
    dcwEnvelope2.noteOff();
    dcaEnvelope2.noteOff();
    pitchEnvelope2.noteOff();
}

void Voice::reset() noexcept
{
    dcwEnvelope1.reset();
    dcaEnvelope1.reset();
    pitchEnvelope1.reset();
    pitchEnvelope1.setCurrentValue(0.5f);

    dcwEnvelope2.reset();
    dcaEnvelope2.reset();
    pitchEnvelope2.reset();
    pitchEnvelope2.setCurrentValue(0.5f);

    lfoModule.reset();
    lpf.reset();
    hpf.reset();
}

void Voice::setOsc1Waveforms(DSP::PhaseDistOscillator::CzWaveform f, DSP::PhaseDistOscillator::CzWaveform s, DSP::PhaseDistOscillator::CzWindow w) noexcept
{
    osc1.setWaveforms(f, s, w);
}
void Voice::setOsc1Level(float level) noexcept
{
    osc1Level.setTargetValue(level);
}

void Voice::setOsc2Waveforms(DSP::PhaseDistOscillator::CzWaveform f, DSP::PhaseDistOscillator::CzWaveform s, DSP::PhaseDistOscillator::CzWindow w) noexcept
{
    osc2.setWaveforms(f, s, w);
}
void Voice::setOsc2Level(float level) noexcept
{
    osc2Level.setTargetValue(level);
}

void Voice::setOsc2Detune(float semitones) noexcept
{
    osc2Detune.setTargetValue(semitones);
    currentDetuneFactor.setTargetValue(std::exp2(semitones / 12.0f));
}

void Voice::setOsc2DetuneHardware(int oct, int coarse, int fineCents) noexcept
{
    float totalSemitones = (oct * 12.0f) + coarse + (fineCents / 100.0f);
    osc2Detune.setTargetValue(totalSemitones);
    currentDetuneFactor.setTargetValue(std::exp2(totalSemitones / 12.0f));
}

void Voice::setHardSync(bool enabled) noexcept
{
    isHardSyncEnabled = enabled;
}
void Voice::setLineModulation(int mode) noexcept
{
    lineModulation = mode;
}
void Voice::setModSpecial(bool enabled) noexcept
{
    modSpecial = enabled;
}

void Voice::setToneRateScale(float scale) noexcept
{
    toneRateScale = (scale > 0.0f) ? scale : 1.0f;
}
void Voice::setGlideTime(float seconds) noexcept
{
    glideTime = seconds;
}
void Voice::setVibratoDepth(float semitones) noexcept
{
    vibratoDepth.setTargetValue(semitones);
}
void Voice::setLFOFrequency(float hz) noexcept
{
    lfoModule.setFrequency(hz);
}
void Voice::setLFOWaveform(DSP::LFO::Waveform w) noexcept
{
    lfoModule.setWaveform(w);
}
void Voice::setLFODelay(float s) noexcept
{
    lfoModule.setDelay(s);
}
void Voice::setMasterTune(float semitones) noexcept
{
    masterTuneFactor.setTargetValue(std::exp2(semitones / 12.0f));
}
void Voice::setMasterVolume(float level) noexcept
{
    masterVolume.setTargetValue(level);
}

float Voice::midiNoteToFrequency(int midiNote) const noexcept
{
    midiNote = std::clamp(midiNote, 0, 127);
    return 440.0f * std::exp2((static_cast<float>(midiNote) - 69.0f) * 0.083333333f);
}

void Voice::setPitchBend(float semitones) noexcept
{
    pitchBendSemitones = semitones;
    pitchBendFactor.setTargetValue(std::exp2(semitones / 12.0f));
}

} // namespace Core
} // namespace CZ101
