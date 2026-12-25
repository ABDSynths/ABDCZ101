#include "WasmParamsInternal.h"
#include "WasmState.h"
#include <cmath>

namespace CZ101::WasmInternal
{
namespace
{

void hLineSelect(float rawVal)
{
    gLineSelect = (int)std::lround(rawVal);
    updateWasmDSP();
}
void hOsc1Waveform(float rawVal)
{
    gOsc1Wave = (int)std::lround(rawVal);
    updateWasmDSP();
}
void hOsc1Waveform2(float rawVal)
{
    int idx    = (int)std::lround(rawVal);
    gOsc1Wave2 = (idx == 0) ? 8 : idx - 1;
    updateWasmDSP();
}
void hOsc1Window(float rawVal)
{
    gOsc1Window = (int)std::lround(rawVal);
    updateWasmDSP();
}
void hOsc1Level(float rawVal)
{
    gOsc1Level = rawVal;
    updateWasmDSP();
}
void hOsc2Waveform(float rawVal)
{
    gOsc2Wave = (int)std::lround(rawVal);
    updateWasmDSP();
}
void hOsc2Waveform2(float rawVal)
{
    int idx    = (int)std::lround(rawVal);
    gOsc2Wave2 = (idx == 0) ? 8 : idx - 1;
    updateWasmDSP();
}
void hOsc2Window(float rawVal)
{
    gOsc2Window = (int)std::lround(rawVal);
    updateWasmDSP();
}
void hOsc2Level(float rawVal)
{
    gOsc2Level = rawVal;
    updateWasmDSP();
}
void hLineMix(float rawVal)
{
    gLineMix = rawVal;
    updateWasmDSP();
}
void hOsc2Detune(float rawVal)
{
    gVoiceManager.setOsc2Detune(rawVal);
}
void hLFOWave(float rawVal)
{
    gVoiceManager.setLFOWaveform(static_cast<CZ101::DSP::LFO::Waveform>((int)std::lround(rawVal)));
}
void hDetuneOct(float rawVal)
{
    gWasmSnapshot.dco2.octave = (int)std::lround(rawVal);
    gVoiceManager.setOsc2DetuneHardware(gWasmSnapshot.dco2.octave, gWasmSnapshot.dco2.coarse, gWasmSnapshot.dco2.fine);
}
void hDetuneCoarse(float rawVal)
{
    gWasmSnapshot.dco2.coarse = (int)std::lround(rawVal);
    gVoiceManager.setOsc2DetuneHardware(gWasmSnapshot.dco2.octave, gWasmSnapshot.dco2.coarse, gWasmSnapshot.dco2.fine);
}
void hDetuneFine(float rawVal)
{
    gWasmSnapshot.dco2.fine = (int)std::lround(rawVal);
    gVoiceManager.setOsc2DetuneHardware(gWasmSnapshot.dco2.octave, gWasmSnapshot.dco2.coarse, gWasmSnapshot.dco2.fine);
}
void hHardSync(float rawVal)
{
    gVoiceManager.setHardSync(rawVal > 0.5f);
}
void hLineModulation(float rawVal)
{
    gVoiceManager.setLineModulation((int)std::lround(rawVal));
}
void hGlide(float rawVal)
{
    gVoiceManager.setGlideTime(rawVal);
}
void hLFORate(float rawVal)
{
    gVoiceManager.setLFOFrequency(rawVal);
}
void hLFODepth(float rawVal)
{
    gVoiceManager.setVibratoDepth(rawVal * 4.0f);
}
void hLFODelay(float rawVal)
{
    gVoiceManager.setLFODelay(rawVal);
}
void hDCAAttack(float /*rawVal*/) {}
void hDCADecay(float /*rawVal*/) {}
void hDCASustain(float /*rawVal*/) {}
void hDCARelease(float /*rawVal*/) {}
void hDCWAttack(float /*rawVal*/) {}
void hDCWDecay(float /*rawVal*/) {}
void hDCWSustain(float /*rawVal*/) {}
void hDCWRelease(float /*rawVal*/) {}
void hModernLpfCutoff(float rawVal)
{
    gWasmSnapshot.effects.lpfCutoff = rawVal;
    applyBrilliance();
}
void hModernLpfReso(float rawVal)
{
    gWasmSnapshot.effects.lpfReso = rawVal;
    applyBrilliance();
}
void hModernHpfCutoff(float rawVal)
{
    gWasmSnapshot.effects.hpfCutoff = rawVal;
    applyBrilliance();
}
void hDriveMix(float rawVal)
{
    gWasmSnapshot.effects.driveMix = rawVal;
}
void hDriveAmount(float rawVal)
{
    gWasmSnapshot.effects.driveAmount = rawVal;
}
void hDriveColor(float rawVal)
{
    gWasmSnapshot.effects.driveColor = rawVal;
}
void hChorusMix(float rawVal)
{
    gWasmSnapshot.effects.chorusMix = rawVal;
}
void hChorusRate(float rawVal)
{
    gWasmSnapshot.effects.chorusRate = rawVal;
}
void hChorusDepth(float rawVal)
{
    gWasmSnapshot.effects.chorusDepth = rawVal;
}
void hDelayMix(float rawVal)
{
    gWasmSnapshot.effects.delayMix = rawVal;
}
void hDelayTime(float rawVal)
{
    gWasmSnapshot.effects.delayTime = rawVal;
}
void hDelayFeedback(float rawVal)
{
    gWasmSnapshot.effects.delayFb = rawVal;
}
void hReverbMix(float rawVal)
{
    gBaseReverbMix = rawVal;
    applyMacroSpace();
}
void hReverbSize(float rawVal)
{
    gWasmSnapshot.effects.reverbSize = rawVal;
}
void hMasterTune(float rawVal)
{
    gVoiceManager.setMasterTune(rawVal / 100.0f);
}
void hMasterVolume(float rawVal)
{
    gVoiceManager.setMasterVolume(rawVal);
}

} // namespace

const std::unordered_map<std::string, ParamHandler>& paramHandlers()
{
    static const std::unordered_map<std::string, ParamHandler> handlers = {
        {"LINE_SELECT", hLineSelect},
        {"OSC1_WAVEFORM", hOsc1Waveform},
        {"OSC1_WAVEFORM2", hOsc1Waveform2},
        {"OSC1_WINDOW", hOsc1Window},
        {"OSC1_LEVEL", hOsc1Level},
        {"OSC2_WAVEFORM", hOsc2Waveform},
        {"OSC2_WAVEFORM2", hOsc2Waveform2},
        {"OSC2_WINDOW", hOsc2Window},
        {"OSC2_LEVEL", hOsc2Level},
        {"LINE_MIX", hLineMix},
        {"OSC2_DETUNE", hOsc2Detune},
        {"LFO_WAVE", hLFOWave},
        {"DETUNE_OCT", hDetuneOct},
        {"DETUNE_COARSE", hDetuneCoarse},
        {"DETUNE_FINE", hDetuneFine},
        {"HARD_SYNC", hHardSync},
        {"LINE_MODULATION", hLineModulation},
        {"GLIDE", hGlide},
        {"LFO_RATE", hLFORate},
        {"LFO_DEPTH", hLFODepth},
        {"LFO_DELAY", hLFODelay},
        {"DCA_ATTACK", hDCAAttack},
        {"DCA_DECAY", hDCADecay},
        {"DCA_SUSTAIN", hDCASustain},
        {"DCA_RELEASE", hDCARelease},
        {"DCW_ATTACK", hDCWAttack},
        {"DCW_DECAY", hDCWDecay},
        {"DCW_SUSTAIN", hDCWSustain},
        {"DCW_RELEASE", hDCWRelease},
        {"MODERN_LPF_CUTOFF", hModernLpfCutoff},
        {"MODERN_LPF_RESO", hModernLpfReso},
        {"MODERN_HPF_CUTOFF", hModernHpfCutoff},
        {"DRIVE_MIX", hDriveMix},
        {"DRIVE_AMOUNT", hDriveAmount},
        {"DRIVE_COLOR", hDriveColor},
        {"CHORUS_MIX", hChorusMix},
        {"CHORUS_RATE", hChorusRate},
        {"CHORUS_DEPTH", hChorusDepth},
        {"DELAY_MIX", hDelayMix},
        {"DELAY_TIME", hDelayTime},
        {"DELAY_FEEDBACK", hDelayFeedback},
        {"REVERB_MIX", hReverbMix},
        {"REVERB_SIZE", hReverbSize},
        {"MASTER_TUNE", hMasterTune},
        {"MASTER_VOLUME", hMasterVolume},
        {"MOD_VELO_DCW", hModVeloDcw},
        {"MOD_VELO_DCA", hModVeloDca},
        {"MOD_WHEEL_VIB", hModWheelVib},
        {"MOD_WHEEL_DCW", hModWheelDcw},
        {"MOD_WHEEL_LFORATE", hModWheelLfoRate},
        {"MOD_AT_DCW", hModAtDcw},
        {"MOD_AT_VIB", hModAtVib},
        {"KEY_TRACK_PITCH", hKeyTrackPitch},
        {"KEY_TRACK_DCW", hKeyTrackDcw},
        {"KEY_FOLLOW_DCO", hKeyFollowDco},
        {"KEY_FOLLOW_DCW", hKeyFollowDcw},
        {"KEY_FOLLOW_DCA", hKeyFollowDca},
        {"LINE1_VELO_PITCH", hLine1VeloPitch},
        {"LINE1_VELO_DCW", hLine1VeloDcw},
        {"LINE1_VELO_DCA", hLine1VeloDca},
        {"LINE2_VELO_PITCH", hLine2VeloPitch},
        {"LINE2_VELO_DCW", hLine2VeloDcw},
        {"LINE2_VELO_DCA", hLine2VeloDca},
        {"LINE1_KF_PITCH", hLine1KfPitch},
        {"LINE1_KF_DCW", hLine1KfDcw},
        {"LINE1_KF_DCA", hLine1KfDca},
        {"LINE2_KF_PITCH", hLine2KfPitch},
        {"LINE2_KF_DCW", hLine2KfDcw},
        {"LINE2_KF_DCA", hLine2KfDca},
        {"MOD_SPECIAL", hModSpecial},
        {"MACRO_BRILLIANCE", hMacroBrilliance},
        {"MACRO_TONE", hMacroTone},
        {"MACRO_SPACE", hMacroSpace},
        {"ARP_ENABLED", hArpEnabled},
        {"ARP_LATCH", hArpLatch},
        {"ARP_RATE", hArpRate},
        {"ARP_BPM", hArpBpm},
        {"ARP_GATE", hArpGate},
        {"ARP_SWING", hArpSwing},
        {"ARP_SWING_MODE", hArpSwingMode},
        {"ARP_PATTERN", hArpPattern},
        {"ARP_OCTAVE", hArpOctave},
        {"OPERATION_MODE", hOperationMode},
        {"OVERSAMPLING_QUALITY", hOversampling},
        {"HARDWARE_NOISE", hHardwareNoise},
        {"MIDI_CH", hMidiCh},
        {"PITCH_BEND_RANGE", hPitchBendRange},
        {"KEY_TRANSPOSE", hKeyTranspose},
        {"OCTAVE", [](float rawVal) {
             gOctave = (int)std::lround(rawVal);
             getMidiProcessor().setOctaveShift(gOctave);
         }},
        {"BYPASS", [](float) {
         }},
        {"SYSTEM_PRG", [](float) {
         }}};
    return handlers;
}

} // namespace CZ101::WasmInternal
