#include "VoiceManager.h"
#include "AudioThreadSnapshot.h"
#include "CZ5000VoiceStrategy.h"
#include <algorithm>
#include <cmath>

namespace CZ101
{
namespace Core
{

VoiceManager::VoiceManager()
{
    updateStrategy();
}

void VoiceManager::updateStrategy()
{
    strategy = std::make_unique<OldestVoiceStrategy>();
}

void VoiceManager::setSynthModel(DSP::MultiStageEnvelope::Model model) noexcept
{
    applyToAllVoices([model](Voice& v) { v.setModel(model); });

    if (model == DSP::MultiStageEnvelope::Model::CZ5000)
    {
        strategy = std::make_unique<CZ5000VoiceStrategy>();
    }
    else
    {
        strategy = std::make_unique<OldestVoiceStrategy>();
    }

    if (model == DSP::MultiStageEnvelope::Model::CZ101)
        maxActiveVoices = 4;
    else
        maxActiveVoices = 8;
}

void VoiceManager::setVoiceLimit(int limit) noexcept
{
    maxActiveVoices = std::min(limit, (int)MAX_VOICES);
}

void VoiceManager::setOperationMode(int opMode) noexcept
{
    if (opMode == cachedOpMode) return;
    cachedOpMode = opMode;

    if (opMode <= 0)
    {
        setSynthModel(DSP::MultiStageEnvelope::Model::CZ101);
        setVoiceLimit(4); // Classic CZ-101 (4 voice)
    }
    else if (opMode == 1)
    {
        setSynthModel(DSP::MultiStageEnvelope::Model::CZ5000);
        setVoiceLimit(8); // Classic CZ-1 (8 voice, velocity)
    }
    else if (opMode == 2)
    {
        setSynthModel(DSP::MultiStageEnvelope::Model::CZ5000);
        setVoiceLimit(8); // Classic CZ-5000 (8 voice, chorus)
    }
    else
    {
        setSynthModel(DSP::MultiStageEnvelope::Model::CZ5000);
        setVoiceLimit(16); // Modern (16 voice)
    }
}

void VoiceManager::startInternalVoice(int midiNote, float velocity) noexcept
{
    lastMidiNote   = midiNote;
    int voiceIndex = findVoicePlayingNote(midiNote);
    if (voiceIndex < 0) voiceIndex = findFreeVoice();
    if (voiceIndex < 0) voiceIndex = findVoiceToSteal();
    if (voiceIndex >= 0) voices[voiceIndex].noteOn(midiNote, velocity);
}

void VoiceManager::noteOn(int midiNote, float velocity) noexcept
{
    if (arpeggiator.isEnabled())
    {
        arpeggiator.noteOn(midiNote, velocity);
    }
    else
    {
        startInternalVoice(midiNote, velocity);
    }
}

void VoiceManager::stopInternalVoice(int midiNote) noexcept
{
    for (int i = 0; i < maxActiveVoices; ++i)
        if (voices[i].isActive() && voices[i].getCurrentNote() == midiNote)
            voices[i].noteOff();
}

void VoiceManager::noteOff(int midiNote) noexcept
{
    if (arpeggiator.isEnabled())
    {
        arpeggiator.noteOff(midiNote);
    }
    else
    {
        stopInternalVoice(midiNote);
    }
}

void VoiceManager::allNotesOff() noexcept
{
    for (auto& voice : voices) voice.noteOff();
}
void VoiceManager::allSoundOff() noexcept
{
    for (auto& voice : voices) voice.reset();
}

void VoiceManager::renderNextBlock(float* outputL, float* outputR, int numSamples) noexcept
{
    if (arpeggiator.isEnabled())
    {
        static std::vector<DSP::Arpeggiator::ArpEvent> events;
        events.clear();
        arpeggiator.process(numSamples, events);

        for (const auto& evt : events)
        {
            if (evt.isNoteOn)
                startInternalVoice(evt.note, evt.velocity);
            else
                stopInternalVoice(evt.note);
        }
    }

    for (int i = 0; i < numSamples; ++i)
    {
        float l = 0.0f;
        float r = 0.0f;
        for (int v = 0; v < maxActiveVoices; ++v)
        {
            if (!voices[v].isActive()) continue;
            float s         = voices[v].renderNextSample();
            const float pan = voices[v].getPan();
            if (pan <= 0.001f)
            {
                l += s;
            }
            else if (pan >= 0.999f)
            {
                r += s;
            }
            else if (std::abs(pan - 0.5f) < 0.001f)
            {
                l += s;
                r += s;
            }
            else
            {
                const float ang = pan * 1.57079632679489661923f;
                l += s * std::cos(ang);
                r += s * std::sin(ang);
            }
        }

        outputL[i] = l;
        outputR[i] = r;
    }
}

int VoiceManager::getActiveVoiceCount() const noexcept
{
    int count = 0;
    for (int i = 0; i < maxActiveVoices; ++i)
        if (voices[i].isActive()) ++count;
    return count;
}

int VoiceManager::findFreeVoice() const noexcept
{
    for (int i = 0; i < maxActiveVoices; ++i)
        if (!voices[i].isActive()) return i;
    return -1;
}

int VoiceManager::findVoiceToSteal() const noexcept
{
    for (int i = 0; i < maxActiveVoices; ++i)
        if (voices[i].isReleasing()) return i;

    if (strategy)
    {
        return strategy->findVoiceToSteal(voices.data(), (int)voices.size(), maxActiveVoices);
    }

    for (int i = 0; i < maxActiveVoices; ++i)
        if (voices[i].isActive()) return i;

    return 0;
}

int VoiceManager::findVoicePlayingNote(int midiNote) const noexcept
{
    for (int i = 0; i < maxActiveVoices; ++i)
        if (voices[i].getCurrentNote() == midiNote) return i;
    return -1;
}

void VoiceManager::applySnapshot(const ParameterSnapshot* snapshot) noexcept
{
    if (!snapshot) return;

    maxActiveVoices = snapshot->system.voiceLimit;
    setOperationMode(snapshot->system.opMode);

    applyToAllVoices([snapshot](Voice& v) {
        v.applySnapshot(snapshot);
    });

    auto& arp = getArpeggiator();
    arp.setEnabled(snapshot->arp.enabled);
    arp.setLatch(snapshot->arp.latch);
    arp.setRate(static_cast<DSP::Arpeggiator::Rate>(snapshot->arp.rate));
    arp.setPattern(static_cast<DSP::Arpeggiator::Pattern>(snapshot->arp.pattern));
    arp.setOctaveRange(snapshot->arp.octave);
    arp.setGateTime(snapshot->arp.gate);
    arp.setSwing(snapshot->arp.swing);
    arp.setSwingMode(static_cast<DSP::Arpeggiator::SwingMode>(snapshot->arp.swingMode));
}

} // namespace Core
} // namespace CZ101
