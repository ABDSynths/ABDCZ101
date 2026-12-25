#pragma once

#include <string>

namespace CZ101
{
namespace ParameterIDs
{

// --- Oscillators ---
inline const std::string lineSelect{"LINE_SELECT"};
inline const std::string osc1Waveform{"OSC1_WAVEFORM"};
inline const std::string osc1Window{"OSC1_WINDOW"};
inline const std::string osc1Waveform2{"OSC1_WAVEFORM2"};
inline const std::string osc1Level{"OSC1_LEVEL"};
inline const std::string osc2Waveform{"OSC2_WAVEFORM"};
inline const std::string osc2Window{"OSC2_WINDOW"};
inline const std::string osc2Waveform2{"OSC2_WAVEFORM2"};
inline const std::string osc2Level{"OSC2_LEVEL"};
inline const std::string osc2Detune{"OSC2_DETUNE"};
inline const std::string octave{"OCTAVE"};
inline const std::string detuneOct{"DETUNE_OCT"};
inline const std::string detuneCoarse{"DETUNE_COARSE"};
inline const std::string detuneFine{"DETUNE_FINE"};
inline const std::string lineMix{"LINE_MIX"};
inline const std::string hardSync{"HARD_SYNC"};
inline const std::string lineMod{"LINE_MODULATION"};
inline const std::string modSpecial{"MOD_SPECIAL"};
inline const std::string glideTime{"GLIDE"};

// --- LFO / Vibrato ---
inline const std::string lfoWaveform{"LFO_WAVE"};
inline const std::string lfoRate{"LFO_RATE"};
inline const std::string lfoDepth{"LFO_DEPTH"};
inline const std::string lfoDelay{"LFO_DELAY"};

// --- Envelopes (DCA/DCW) ---
inline const std::string dcaAttack{"DCA_ATTACK"};
inline const std::string dcaDecay{"DCA_DECAY"};
inline const std::string dcaSustain{"DCA_SUSTAIN"};
inline const std::string dcaRelease{"DCA_RELEASE"};
inline const std::string dcwAttack{"DCW_ATTACK"};
inline const std::string dcwDecay{"DCW_DECAY"};
inline const std::string dcwSustain{"DCW_SUSTAIN"};
inline const std::string dcwRelease{"DCW_RELEASE"};

// --- Modulation Matrix ---
inline const std::string modVeloDcw{"MOD_VELO_DCW"};
inline const std::string modVeloDca{"MOD_VELO_DCA"};
inline const std::string modWheelDcw{"MOD_WHEEL_DCW"};
inline const std::string modWheelLfoRate{"MOD_WHEEL_LFORATE"};
inline const std::string modWheelVib{"MOD_WHEEL_VIB"};
inline const std::string modAtDcw{"MOD_AT_DCW"};
inline const std::string modAtVib{"MOD_AT_VIB"};
inline const std::string keyTrackDcw{"KEY_TRACK_DCW"};
inline const std::string keyTrackPitch{"KEY_TRACK_PITCH"};
inline const std::string keyFollowDco{"KEY_FOLLOW_DCO"};
inline const std::string keyFollowDcw{"KEY_FOLLOW_DCW"};
inline const std::string keyFollowDca{"KEY_FOLLOW_DCA"};

// --- CZ-1 Velocity Sensitivity ---
inline const std::string line1VeloPitch{"LINE1_VELO_PITCH"};
inline const std::string line1VeloDcw{"LINE1_VELO_DCW"};
inline const std::string line1VeloDca{"LINE1_VELO_DCA"};
inline const std::string line2VeloPitch{"LINE2_VELO_PITCH"};
inline const std::string line2VeloDcw{"LINE2_VELO_DCW"};
inline const std::string line2VeloDca{"LINE2_VELO_DCA"};

// --- Key Follow (0-9) per Envelope ---
inline const std::string line1KfPitch{"LINE1_KF_PITCH"};
inline const std::string line1KfDcw{"LINE1_KF_DCW"};
inline const std::string line1KfDca{"LINE1_KF_DCA"};
inline const std::string line2KfPitch{"LINE2_KF_PITCH"};
inline const std::string line2KfDcw{"LINE2_KF_DCW"};
inline const std::string line2KfDca{"LINE2_KF_DCA"};

// --- Modern Filters ---
inline const std::string lpfCutoff{"MODERN_LPF_CUTOFF"};
inline const std::string lpfReso{"MODERN_LPF_RESO"};
inline const std::string hpfCutoff{"MODERN_HPF_CUTOFF"};

// --- Effects ---
inline const std::string driveAmount{"DRIVE_AMOUNT"};
inline const std::string driveColor{"DRIVE_COLOR"};
inline const std::string driveMix{"DRIVE_MIX"};
inline const std::string chorusRate{"CHORUS_RATE"};
inline const std::string chorusDepth{"CHORUS_DEPTH"};
inline const std::string chorusMix{"CHORUS_MIX"};
inline const std::string delayTime{"DELAY_TIME"};
inline const std::string delayFeedback{"DELAY_FEEDBACK"};
inline const std::string delayMix{"DELAY_MIX"};
inline const std::string reverbSize{"REVERB_SIZE"};
inline const std::string reverbMix{"REVERB_MIX"};

// --- System ---
inline const std::string protectSwitch{"PROTECT_SWITCH"};
inline const std::string systemPrg{"SYSTEM_PRG"};
inline const std::string bypass{"BYPASS"};
inline const std::string operationMode{"OPERATION_MODE"};
inline const std::string masterVolume{"MASTER_VOLUME"};
inline const std::string midiChannel{"MIDI_CH"};
inline const std::string masterTune{"MASTER_TUNE"};
inline const std::string benderRange{"PITCH_BEND_RANGE"};
inline const std::string transpose{"KEY_TRANSPOSE"};
inline const std::string oversampling{"OVERSAMPLING_QUALITY"};
inline const std::string hardwareNoise{"HARDWARE_NOISE"};

// --- Arpeggiator ---
inline const std::string arpEnabled{"ARP_ENABLED"};
inline const std::string arpLatch{"ARP_LATCH"};
inline const std::string arpRate{"ARP_RATE"};
inline const std::string arpBpm{"ARP_BPM"};
inline const std::string arpGate{"ARP_GATE"};
inline const std::string arpSwing{"ARP_SWING"};
inline const std::string arpSwingMode{"ARP_SWING_MODE"};
inline const std::string arpPattern{"ARP_PATTERN"};
inline const std::string arpOctave{"ARP_OCTAVE"};

// --- Performance Macros ---
inline const std::string macroBrilliance{"MACRO_BRILLIANCE"};
inline const std::string macroTone{"MACRO_TONE"};
inline const std::string macroSpace{"MACRO_SPACE"};

} // namespace ParameterIDs
} // namespace CZ101
