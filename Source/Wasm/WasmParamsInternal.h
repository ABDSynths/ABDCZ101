#pragma once

#include <string>
#include <unordered_map>

namespace CZ101::WasmInternal
{

using ParamHandler = void (*)(float rawVal);
const std::unordered_map<std::string, ParamHandler>& paramHandlers();

void hModVeloDcw(float rawVal);
void hModVeloDca(float rawVal);
void hModWheelVib(float rawVal);
void hModWheelDcw(float rawVal);
void hModWheelLfoRate(float rawVal);
void hModAtDcw(float rawVal);
void hModAtVib(float rawVal);
void hKeyTrackPitch(float rawVal);
void hKeyTrackDcw(float rawVal);
void hKeyFollowDco(float rawVal);
void hKeyFollowDcw(float rawVal);
void hKeyFollowDca(float rawVal);
void hLine1VeloPitch(float rawVal);
void hLine1VeloDcw(float rawVal);
void hLine1VeloDca(float rawVal);
void hLine2VeloPitch(float rawVal);
void hLine2VeloDcw(float rawVal);
void hLine2VeloDca(float rawVal);
void hLine1KfPitch(float rawVal);
void hLine1KfDcw(float rawVal);
void hLine1KfDca(float rawVal);
void hLine2KfPitch(float rawVal);
void hLine2KfDcw(float rawVal);
void hLine2KfDca(float rawVal);
void hModSpecial(float rawVal);
void hMacroBrilliance(float rawVal);
void hMacroTone(float rawVal);
void hMacroSpace(float rawVal);
void hArpEnabled(float rawVal);
void hArpLatch(float rawVal);
void hArpRate(float rawVal);
void hArpBpm(float rawVal);
void hArpGate(float rawVal);
void hArpSwing(float rawVal);
void hArpSwingMode(float rawVal);
void hArpPattern(float rawVal);
void hArpOctave(float rawVal);
void hOperationMode(float rawVal);
void hOversampling(float rawVal);
void hHardwareNoise(float rawVal);
void hMidiCh(float rawVal);
void hPitchBendRange(float rawVal);
void hKeyTranspose(float rawVal);

} // namespace CZ101::WasmInternal
