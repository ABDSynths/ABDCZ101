#include "WasmParamsInternal.h"
#include "WasmState.h"
#include <cmath>

namespace CZ101::WasmInternal
{

void hModVeloDcw(float rawVal)
{
    gModulationMatrix.veloToDcw = rawVal;
    pushModulationMatrix();
}
void hModVeloDca(float rawVal)
{
    gModulationMatrix.veloToDca = rawVal;
    pushModulationMatrix();
}
void hModWheelVib(float rawVal)
{
    gModulationMatrix.wheelToVibrato = rawVal;
    pushModulationMatrix();
}
void hModWheelDcw(float rawVal)
{
    gModulationMatrix.wheelToDcw = rawVal;
    pushModulationMatrix();
}
void hModWheelLfoRate(float rawVal)
{
    gModulationMatrix.wheelToLfoRate = rawVal;
    pushModulationMatrix();
}
void hModAtDcw(float rawVal)
{
    gModulationMatrix.atToDcw = rawVal;
    pushModulationMatrix();
}
void hModAtVib(float rawVal)
{
    gModulationMatrix.atToVibrato = rawVal;
    pushModulationMatrix();
}
void hKeyTrackPitch(float rawVal)
{
    gModulationMatrix.keyTrackPitch = rawVal;
    pushModulationMatrix();
}
void hKeyTrackDcw(float rawVal)
{
    gModulationMatrix.keyTrackDcw = rawVal;
    pushModulationMatrix();
}
void hKeyFollowDco(float rawVal)
{
    gModulationMatrix.kfDco = (int)std::lround(rawVal);
    pushModulationMatrix();
}
void hKeyFollowDcw(float rawVal)
{
    gModulationMatrix.kfDcw = (int)std::lround(rawVal);
    pushModulationMatrix();
}
void hKeyFollowDca(float rawVal)
{
    gModulationMatrix.kfDca = (int)std::lround(rawVal);
    pushModulationMatrix();
}

void hLine1VeloPitch(float rawVal)
{
    gModulationMatrix.line1VeloPitch = rawVal;
    pushModulationMatrix();
}
void hLine1VeloDcw(float rawVal)
{
    gModulationMatrix.line1VeloDcw = rawVal;
    pushModulationMatrix();
}
void hLine1VeloDca(float rawVal)
{
    gModulationMatrix.line1VeloDca = rawVal;
    pushModulationMatrix();
}
void hLine2VeloPitch(float rawVal)
{
    gModulationMatrix.line2VeloPitch = rawVal;
    pushModulationMatrix();
}
void hLine2VeloDcw(float rawVal)
{
    gModulationMatrix.line2VeloDcw = rawVal;
    pushModulationMatrix();
}
void hLine2VeloDca(float rawVal)
{
    gModulationMatrix.line2VeloDca = rawVal;
    pushModulationMatrix();
}

void hLine1KfPitch(float rawVal)
{
    gModulationMatrix.line1KfPitch = rawVal;
    pushModulationMatrix();
}
void hLine1KfDcw(float rawVal)
{
    gModulationMatrix.line1KfDcw = rawVal;
    pushModulationMatrix();
}
void hLine1KfDca(float rawVal)
{
    gModulationMatrix.line1KfDca = rawVal;
    pushModulationMatrix();
}
void hLine2KfPitch(float rawVal)
{
    gModulationMatrix.line2KfPitch = rawVal;
    pushModulationMatrix();
}
void hLine2KfDcw(float rawVal)
{
    gModulationMatrix.line2KfDcw = rawVal;
    pushModulationMatrix();
}
void hLine2KfDca(float rawVal)
{
    gModulationMatrix.line2KfDca = rawVal;
    pushModulationMatrix();
}

void hModSpecial(float rawVal)
{
    gVoiceManager.setModSpecial(rawVal > 0.5f);
}
void hMacroBrilliance(float rawVal)
{
    gMacroBrilliance = rawVal;
    applyBrilliance();
}
void hMacroTone(float rawVal)
{
    gMacroTone = rawVal;
    applyTone();
}
void hMacroSpace(float rawVal)
{
    gMacroSpace = rawVal;
    applyMacroSpace();
}
void hArpEnabled(float rawVal)
{
    gArpEnabled = rawVal > 0.5f;
    applyArpState();
}
void hArpLatch(float rawVal)
{
    gVoiceManager.getArpeggiator().setLatch(rawVal > 0.5f);
}
void hArpRate(float rawVal)
{
    gVoiceManager.getArpeggiator().setRate(static_cast<CZ101::DSP::Arpeggiator::Rate>((int)std::lround(rawVal)));
}
void hArpBpm(float rawVal)
{
    gVoiceManager.getArpeggiator().setTempo(rawVal);
}
void hArpGate(float rawVal)
{
    gVoiceManager.getArpeggiator().setGateTime(rawVal);
}
void hArpSwing(float rawVal)
{
    gVoiceManager.getArpeggiator().setSwing(rawVal);
}
void hArpSwingMode(float rawVal)
{
    gVoiceManager.getArpeggiator().setSwingMode(static_cast<CZ101::DSP::Arpeggiator::SwingMode>((int)std::lround(rawVal)));
}
void hArpPattern(float rawVal)
{
    gVoiceManager.getArpeggiator().setPattern(static_cast<CZ101::DSP::Arpeggiator::Pattern>((int)std::lround(rawVal)));
}
void hArpOctave(float rawVal)
{
    gVoiceManager.getArpeggiator().setOctaveRange((int)std::lround(rawVal));
}

void hOperationMode(float rawVal)
{
    int mode                    = (int)std::lround(rawVal);
    gWasmSnapshot.system.opMode = mode;
    gVoiceManager.setOperationMode(mode);
    applyArpState();
    pushModulationMatrix();
    applyTone();
    applyBrilliance();
    applyMacroSpace();
}
void hOversampling(float rawVal)
{
    gVoiceManager.setOversamplingFactor(1 << (int)std::lround(rawVal));
}
void hHardwareNoise(float rawVal)
{
    gVoiceManager.setHardwareNoiseEnabled(rawVal > 0.5f);
    gWasmSnapshot.system.hardwareNoise = rawVal > 0.5f;
}
void hMidiCh(float rawVal)
{
    getMidiProcessor().setMidiChannel((int)std::lround(rawVal));
}
void hPitchBendRange(float rawVal)
{
    getMidiProcessor().setPitchBendRange((int)std::lround(rawVal));
}
void hKeyTranspose(float rawVal)
{
    gKeyTranspose = (int)std::lround(rawVal);
    getMidiProcessor().setKeyTranspose(gKeyTranspose);
}

} // namespace CZ101::WasmInternal
