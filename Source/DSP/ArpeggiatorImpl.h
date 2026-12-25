#pragma once

namespace CZ101
{
namespace DSP
{

inline void Arpeggiator::noteOn(int note, float velocity)
{
    std::lock_guard<std::mutex> sl(lock);
    heldNotes.insert(note);
    lastVelocities[note] = velocity;

    if (heldNotes.size() == 1 && latch && activeNotes.empty())
    {
        activeNotes.clear();
        phase = 1.0f; // Reset phase to trigger immediately
    }

    rebuildActiveBuffer();
}

inline void Arpeggiator::noteOff(int note)
{
    std::lock_guard<std::mutex> sl(lock);
    heldNotes.erase(note);
    if (!latch && heldNotes.empty())
    {
        activeNotes.clear();
    }
    else if (!latch)
    {
        rebuildActiveBuffer();
    }
}

inline void Arpeggiator::process(int numSamples, std::vector<ArpEvent>& outEvents)
{
    if (!enabled) return;

    // Ensure stuck notes are killed if Arp has no active notes
    if (activeNotes.empty() && heldNotes.empty())
    {
        if (currentPlayingNote != -1)
        {
            outEvents.push_back({currentPlayingNote, 0.0f, false});
            currentPlayingNote = -1;
        }
        return;
    }

    float samplesPerBeat = (60.0f / static_cast<float>(currentBpm)) * static_cast<float>(sampleRate);
    float samplesPerStep = samplesPerBeat * getRateMultiplier();

    // Professional Swing Logic
    float swingFactor = 1.0f;
    if (currentSwingMode != SwingMode::Off)
    {
        bool isSwingStep      = false;
        float multiplier      = getRateMultiplier();
        double stepInQuarters = absoluteStepCount * multiplier;

        if (currentSwingMode == SwingMode::_1_8)
        {
            double remainder = fmod(stepInQuarters, 1.0);
            if (std::abs(remainder - 0.5) < 0.01) isSwingStep = true;
        }
        else if (currentSwingMode == SwingMode::_1_16)
        {
            double remainder = fmod(stepInQuarters, 0.5);
            if (std::abs(remainder - 0.25) < 0.01) isSwingStep = true;
        }

        if (isSwingStep) swingFactor = 1.0f + (swingAmount * 0.66f);
    }

    float currentStepDuration = samplesPerStep * swingFactor;

    // Microtiming Jitter (Humanization)
    if (jitterAmount > 0.001f)
    {
        float jitterSamples = (rng.nextFloat() * 2.0f - 1.0f) * (static_cast<float>(sampleRate) * 0.02f) * jitterAmount;
        currentStepDuration += jitterSamples;
        if (currentStepDuration < 100.0f) currentStepDuration = 100.0f;
    }

    // Gate Logic (Note Off)
    if (currentPlayingNote != -1)
    {
        stepsSinceNoteOn += numSamples;
        float gateSamples = currentStepDuration * gateTime;

        if (gateTime < 0.99f && stepsSinceNoteOn >= gateSamples)
        {
            outEvents.push_back({currentPlayingNote, 0.0f, false});
            currentPlayingNote = -1;
        }
    }

    phase += numSamples;

    if (phase >= currentStepDuration)
    {
        phase -= currentStepDuration;
        stepsSinceNoteOn = 0;
        triggerNextStep(outEvents);
    }
}

inline void Arpeggiator::rebuildActiveBuffer()
{
    activeNotes.clear();
    if (heldNotes.empty())
    {
        absoluteStepCount = 0;
        return;
    }

    std::vector<int> baseNotes(heldNotes.begin(), heldNotes.end());

    for (int oct = 0; oct < octaveRange; ++oct)
    {
        for (int note : baseNotes)
        {
            int mapped = note + (oct * 12);
            if (mapped < 128) activeNotes.push_back(mapped);
        }
    }

    reorderBuffer();
}

inline void Arpeggiator::reorderBuffer()
{
    if (activeNotes.empty()) return;

    switch (currentPattern)
    {
        case Pattern::Up:
            std::sort(activeNotes.begin(), activeNotes.end());
            break;
        case Pattern::Down:
            std::sort(activeNotes.begin(), activeNotes.end(), std::greater<int>());
            break;
        case Pattern::UpDown:
            std::sort(activeNotes.begin(), activeNotes.end());
            break;
        case Pattern::Random:
        case Pattern::AsPlayed:
            break;
    }
}

inline void Arpeggiator::triggerNextStep(std::vector<ArpEvent>& events)
{
    if (activeNotes.empty()) return;

    if (currentPlayingNote != -1)
    {
        events.push_back({currentPlayingNote, 0.0f, false});
    }

    int noteIndex = 0;

    if (currentPattern == Pattern::Random)
    {
        noteIndex = rng.nextInt((int)activeNotes.size());
    }
    else if (currentPattern == Pattern::UpDown)
    {
        static bool goingUp = true;
        if (goingUp)
        {
            currentStep++;
            if (currentStep >= (int)activeNotes.size())
            {
                currentStep = (int)activeNotes.size() - 2;
                goingUp     = false;
            }
        }
        else
        {
            currentStep--;
            if (currentStep < 0)
            {
                currentStep = 1;
                goingUp     = true;
            }
        }
        currentStep = std::max(0, std::min(currentStep, (int)activeNotes.size() - 1));
        noteIndex   = currentStep;
    }
    else
    {
        currentStep = (currentStep + 1) % (int)activeNotes.size();
        noteIndex   = currentStep;
    }

    absoluteStepCount++;
    int note       = activeNotes[noteIndex];
    float velocity = 0.8f;

    currentPlayingNote = note;
    events.push_back({note, velocity, true});
}

} // namespace DSP
} // namespace CZ101
