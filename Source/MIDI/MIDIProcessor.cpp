#include "MIDIProcessor.h"
#include <algorithm>

namespace CZ101
{
namespace MIDI
{

MIDIProcessor::MIDIProcessor(Core::VoiceManager& vm)
    : voiceManager(vm)
{
    // Audit Fix [B]: Pre-allocate sustained notes vector to avoid reallocation in audio thread
    sustainedNotes.reserve(128);
}

// Helper to get raw string from std::string
// (Since map uses std::string but JUCE uses String, we convert)
void MIDIProcessor::learnNextCC(const std::string& paramId)
{
    isLearning      = true;
    learningParamId = paramId;
}

void MIDIProcessor::unmapCC(int cc)
{
    ccMapping.erase(cc);
}

int MIDIProcessor::getCCForParam(const std::string& paramId) const
{
    for (const auto& pair : ccMapping)
    {
        if (pair.second == paramId) return pair.first;
    }
    return -1;
}

void MIDIProcessor::processMidiEvent(const abd::synth::MidiEvent& ev) noexcept
{
    if (listenChannel > 0 && ev.getChannel() != listenChannel)
        return;

    activityFlag = true;

    if (ev.isNoteOn())
        handleNoteOn(ev.getNoteNumber(), ev.getFloatVelocity());
    else if (ev.isNoteOff())
        handleNoteOff(ev.getNoteNumber());
    else if (ev.isPitchWheel())
        handlePitchBend(ev.getPitchWheelValue());
    else if (ev.isController())
        handleControlChange(ev.getControllerNumber(), ev.getControllerValue());
    else if (ev.isChannelPressure())
        handleAftertouch(static_cast<float>(ev.getChannelPressureValue()) / 127.0f);
}

void MIDIProcessor::processMidiEvents(const abd::synth::MidiEvent* events, int numEvents) noexcept
{
    if (events == nullptr || numEvents <= 0)
        return;
    for (int i = 0; i < numEvents; ++i)
        processMidiEvent(events[i]);
}

void MIDIProcessor::handleNoteOn(int note, float velocity) noexcept
{
    // KEY_TRANSPOSE + OCTAVE shift the note before it reaches the voice manager
    const int shifted = note + keyTranspose + octaveShift * 12;
    if (shifted < 0 || shifted > 127) return; // out of MIDI range: drop

    // If note is already in sustained list, remove it (retrigger)
    auto it = std::find(sustainedNotes.begin(), sustainedNotes.end(), note);
    if (it != sustainedNotes.end()) sustainedNotes.erase(it);

    voiceManager.noteOn(shifted, velocity);
}

void MIDIProcessor::handleNoteOff(int note) noexcept
{
    const int shifted = note + keyTranspose + octaveShift * 12;
    if (shifted < 0 || shifted > 127) return; // out of MIDI range: drop

    if (sustainPedalActive)
    {
        // Add to sustained notes if not already there
        if (std::find(sustainedNotes.begin(), sustainedNotes.end(), note) == sustainedNotes.end())
            sustainedNotes.push_back(note);
    }
    else
    {
        voiceManager.noteOff(shifted);
    }
}

void MIDIProcessor::handlePitchBend(int value) noexcept
{
    float normalized = (value - 8192) / 8192.0f;
    currentPitchBend = normalized * (float)pitchBendRange;
    voiceManager.setPitchBend(currentPitchBend);
}

void MIDIProcessor::handleControlChange(int cc, int value) noexcept
{
    float normValue = value / 127.0f;

    // 1. MIDI Learn Logic
    if (isLearning)
    {
        if (!learningParamId.empty())
        {
            ccMapping[cc] = learningParamId;
            isLearning    = false;
            learningParamId.clear();
        }
        return; // Don't process the CC that was just learned
    }

    // 2. Mapped Parameter Control
    if (ccMapping.count(cc))
    {
        auto paramId = ccMapping[cc];
        if (onMidiParamChange)
        {
            // Audit Fix 10.1: Routing via Lock-Free FIFO
            onMidiParamChange(paramId.c_str(), normValue);
        }
        return; // Override default behavior if mapped
    }

    // 3. Default Hardcoded Behavior (Legacy)
    switch (cc)
    {
        case 1: // Vibrato Depth / Mod Wheel
            if (onMidiParamChange) onMidiParamChange("LFO_DEPTH", normValue);
            voiceManager.setModWheel(normValue);
            break;

        case 5: // Portamento Time
            if (onMidiParamChange) onMidiParamChange("GLIDE", normValue);
            break;

        case 6: // Master Tune (Data Entry)
            voiceManager.setMasterTune((value - 64) / 64.0f);
            break;

        case 7: // Volume
            if (onMidiParamChange) onMidiParamChange("MASTER_VOLUME", normValue);
            break;

        case 10: // Pan
            // Not mapped to APVTS yet
            break;

        case 16: // Drive Amount (Phase 12)
            if (onMidiParamChange) onMidiParamChange("DRIVE_AMOUNT", normValue);
            break;

        case 17: // Drive Color (Phase 12)
            if (onMidiParamChange) onMidiParamChange("DRIVE_COLOR", normValue);
            break;

        case 18: // Drive Mix (Phase 12)
            if (onMidiParamChange) onMidiParamChange("DRIVE_MIX", normValue);
            break;

        case 64: // Sustain Pedal
        {
            bool active = (value >= 64);
            if (sustainPedalActive && !active) // Pedal released
            {
                for (int note : sustainedNotes)
                    voiceManager.noteOff(note);
                sustainedNotes.clear();
            }
            sustainPedalActive = active;
            break;
        }

        case 65: // Portamento On/Off
            // For Portamento, we don't have a bool parameter in APVTS for ON/OFF,
            // but we can set the time to 0 if off.
            // Better: just let the user use CC 5.
            break;

        case 71: // "Resonance" -> Modern LPF Reso
            if (onMidiParamChange) onMidiParamChange("MODERN_LPF_RESO", normValue);
            break;

        case 74: // "Cutoff" -> Modern LPF Cutoff
            if (onMidiParamChange) onMidiParamChange("MODERN_LPF_CUTOFF", normValue);
            break;

        case 120: // All Sound Off
        case 123: // All Notes Off
            voiceManager.allSoundOff();
            sustainedNotes.clear();
            break;

        default:
            break;
    }
}

void MIDIProcessor::handleAftertouch(float value) noexcept
{
    voiceManager.setAftertouch(value);
}

} // namespace MIDI
} // namespace CZ101
