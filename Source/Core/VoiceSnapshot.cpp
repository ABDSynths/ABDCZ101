#include "AudioThreadSnapshot.h"
#include "Voice.h"
#include <cmath>

namespace CZ101
{
namespace Core
{

void Voice::applySnapshot(const ParameterSnapshot* s) noexcept
{
    if (!s) return;

    osc1.setWaveforms(static_cast<DSP::PhaseDistOscillator::CzWaveform>(s->dco1.wave1),
                      static_cast<DSP::PhaseDistOscillator::CzWaveform>(s->dco1.wave2),
                      static_cast<DSP::PhaseDistOscillator::CzWindow>(s->dco1.window));
    osc2.setWaveforms(static_cast<DSP::PhaseDistOscillator::CzWaveform>(s->dco2.wave1),
                      static_cast<DSP::PhaseDistOscillator::CzWaveform>(s->dco2.wave2),
                      static_cast<DSP::PhaseDistOscillator::CzWindow>(s->dco2.window));

    osc1Level.setTargetValue(s->dco1.level);
    osc2Level.setTargetValue(s->dco2.level);
    float totalDetune = s->dco2.legacyDetune + (s->dco2.octave * 12.0f) + s->dco2.coarse + (s->dco2.fine / 100.0f);
    setOsc2Detune(totalDetune);

    setHardSync(s->mod.detune == 1);
    setLineModulation(s->lineMod.mode);
    setModSpecial(s->lineMod.special);

    masterVolume.setTargetValue(s->system.masterVol);
    masterTuneFactor.setCurrentAndTargetValue(std::pow(2.0f, s->system.masterTune / 12.0f));
    pitchBendFactor.setCurrentAndTargetValue(std::pow(2.0f, (s->system.bendRange / 12.0f) * modWheel));

    const bool modMatrixEnabled = (s->system.opMode == 3);
    smoothedMatrix.veloToDcw.setTargetValue(s->mod.veloDcw);
    smoothedMatrix.veloToDca.setTargetValue(modMatrixEnabled ? 0.0f : s->mod.veloAmp);
    smoothedMatrix.wheelToDcw.setTargetValue(modMatrixEnabled ? s->mod.wheelToDcw : 0.0f);
    smoothedMatrix.wheelToLfoRate.setTargetValue(modMatrixEnabled ? s->mod.wheelToLfoRate : 0.0f);
    smoothedMatrix.wheelToVibrato.setTargetValue(s->mod.wheelToVibrato);
    smoothedMatrix.atToDcw.setTargetValue(modMatrixEnabled ? s->mod.atToDcw : 0.0f);
    smoothedMatrix.atToVibrato.setTargetValue(modMatrixEnabled ? s->mod.atToVibrato : 0.0f);

    matrix.kfDcw  = s->mod.keyFollowDcw;
    matrix.kfDca  = s->mod.keyFollowAmp;
    matrix.kfDco  = s->mod.keyFollowDco;
    matrix.opMode = s->system.opMode;

    matrix.line1VeloPitch = s->mod.line1VeloPitch;
    matrix.line1VeloDcw   = s->mod.line1VeloDcw;
    matrix.line1VeloDca   = s->mod.line1VeloDca;
    matrix.line2VeloPitch = s->mod.line2VeloPitch;
    matrix.line2VeloDcw   = s->mod.line2VeloDcw;
    matrix.line2VeloDca   = s->mod.line2VeloDca;

    matrix.line1KfPitch = s->mod.line1KfPitch;
    matrix.line1KfDcw   = s->mod.line1KfDcw;
    matrix.line1KfDca   = s->mod.line1KfDca;
    matrix.line2KfPitch = s->mod.line2KfPitch;
    matrix.line2KfDcw   = s->mod.line2KfDcw;
    matrix.line2KfDca   = s->mod.line2KfDca;

    smoothedMatrix.keyTrackDcw.setTargetValue(matrix.kfDcw > 0 ? 1.0f : 0.0f);
    smoothedMatrix.keyTrackPitch.setTargetValue(matrix.kfDco > 0 ? 1.0f : 0.0f);

    hardwareNoiseEnabled = s->system.hardwareNoise;

    lfoModule.setFrequency(s->lfo.rate);
    lfoModule.setWaveform(static_cast<DSP::LFO::Waveform>(s->lfo.waveform));
    vibratoDepth.setCurrentAndTargetValue(s->lfo.depth);
    lfoModule.setDelay(s->lfo.delay);

    auto applyEnv = [](DSP::MultiStageEnvelope& env, const Core::ParameterSnapshot::EnvParam& src) {
        for (int i = 0; i < 8; ++i) env.setStage(i, src.rates[i], src.levels[i]);
        env.setSustainPoint(src.sustain);
        env.setEndPoint(src.end);
    };

    if (s->envelopes.dca1.sustain != -2)
    {
        applyEnv(dcwEnvelope1, s->envelopes.dcw1);
        applyEnv(dcwEnvelope2, s->envelopes.dcw2);
        applyEnv(dcaEnvelope1, s->envelopes.dca1);
        applyEnv(dcaEnvelope2, s->envelopes.dca2);
        applyEnv(pitchEnvelope1, s->envelopes.pitch1);
        applyEnv(pitchEnvelope2, s->envelopes.pitch2);
    }
}

} // namespace Core
} // namespace CZ101
