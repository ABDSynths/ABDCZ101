#include "EffectsChain.h"
#include "../../Core/AudioThreadSnapshot.h"

namespace CZ101
{
namespace DSP
{
namespace Effects
{

EffectsChain::EffectsChain() = default;

void EffectsChain::prepare(double newSampleRate, int maxBlockSize, int numChannels)
{
    sampleRate = newSampleRate > 0.0 ? newSampleRate : 44100.0;

    chorus.prepare(sampleRate);
    smoothChorusRate.reset(sampleRate, 0.016);
    smoothChorusDepth.reset(sampleRate, 0.016);
    smoothChorusMix.reset(sampleRate, 0.016);

#if ABDCZ101_FX_PROFILE >= 1
    modernLpfL.prepare(sampleRate);
    modernLpfR.prepare(sampleRate);
    modernLpfL.setPoleMode(0);
    modernLpfR.setPoleMode(0);
    modernLpfL.setSubMode(0);
    modernLpfR.setSubMode(0);

    modernHpfL.prepare(sampleRate);
    modernHpfR.prepare(sampleRate);
    modernHpfL.setMode(abd::dsp::FilterMode::HighPass);
    modernHpfR.setMode(abd::dsp::FilterMode::HighPass);
    modernHpfL.setResonance(0.0);
    modernHpfR.setResonance(0.0);

    driveEffect.prepare(sampleRate, maxBlockSize, numChannels);
    stereoDelay.prepare(sampleRate);

    reverb.reset();
    reverb.setSampleRate(sampleRate);

    smoothLpfCutoff.reset(sampleRate, 0.016);
    smoothLpfReso.reset(sampleRate, 0.016);
    smoothHpfCutoff.reset(sampleRate, 0.016);
    smoothDriveAmount.reset(sampleRate, 0.016);
    smoothDriveColor.reset(sampleRate, 0.016);
    smoothDriveMix.reset(sampleRate, 0.016);
    smoothDelayTime.reset(sampleRate, 0.016);
    smoothDelayFb.reset(sampleRate, 0.016);
    smoothDelayMix.reset(sampleRate, 0.016);
    smoothReverbSize.reset(sampleRate, 0.016);
    smoothReverbMix.reset(sampleRate, 0.016);
#else
    (void)maxBlockSize;
    (void)numChannels;
#endif
}

void EffectsChain::reset()
{
    chorus.reset();
#if ABDCZ101_FX_PROFILE >= 1
    modernLpfL.reset();
    modernLpfR.reset();
    modernHpfL.reset();
    modernHpfR.reset();
    driveEffect.reset();
    stereoDelay.reset();
    reverb.reset();
#endif
}

void EffectsChain::process(float* left, float* right, int numSamples, const CZ101::Core::ParameterSnapshot& snapshot)
{
    if (left == nullptr || numSamples <= 0)
        return;

    float* rightCh      = (right != nullptr) ? right : left;
    const auto& eff     = snapshot.effects;
    const int opMode    = snapshot.system.opMode;
    const bool isModern = (opMode == 3);

    const float rawChorusMix = (opMode == 0) ? 0.0f : eff.chorusMix;
    smoothChorusRate.setTargetValue(eff.chorusRate);
    smoothChorusDepth.setTargetValue(eff.chorusDepth);
    smoothChorusMix.setTargetValue(rawChorusMix);

#if ABDCZ101_FX_PROFILE >= 1
    smoothLpfCutoff.setTargetValue(eff.lpfCutoff);
    smoothLpfReso.setTargetValue(eff.lpfReso);
    smoothHpfCutoff.setTargetValue(eff.hpfCutoff);
    smoothDriveAmount.setTargetValue(eff.driveAmount);
    smoothDriveColor.setTargetValue(eff.driveColor);
    smoothDriveMix.setTargetValue(eff.driveMix);
    smoothDelayTime.setTargetValue(eff.delayTime);
    smoothDelayFb.setTargetValue(eff.delayFb);
    smoothDelayMix.setTargetValue(eff.delayMix);
    smoothReverbSize.setTargetValue(eff.reverbSize);
    smoothReverbMix.setTargetValue(eff.reverbMix);

    // 1. Modern Pre-Processing (Filters & Drive)
    if (isModern)
    {
        const float lpfCut  = smoothLpfCutoff.getNextValue();
        const float lpfReso = smoothLpfReso.getNextValue();
        const float hpfCut  = smoothHpfCutoff.getNextValue();

        modernLpfL.setCutoff(lpfCut);
        modernLpfR.setCutoff(lpfCut);
        modernLpfL.setResonance(lpfReso);
        modernLpfR.setResonance(lpfReso);

        modernHpfL.setCutoff(static_cast<double>(hpfCut));
        modernHpfR.setCutoff(static_cast<double>(hpfCut));

        for (int i = 0; i < numSamples; ++i)
        {
            const float lFiltered = modernLpfL.process(left[i]);
            left[i]               = static_cast<float>(modernHpfL.processSample(static_cast<double>(lFiltered)));
            if (right != nullptr && right != left)
            {
                const float rFiltered = modernLpfR.process(right[i]);
                right[i]              = static_cast<float>(modernHpfR.processSample(static_cast<double>(rFiltered)));
            }
        }

        driveEffect.setAmount(smoothDriveAmount.getNextValue());
        driveEffect.setColor(smoothDriveColor.getNextValue());
        driveEffect.setMix(smoothDriveMix.getNextValue());
        driveEffect.process(left, rightCh, numSamples);

        (void)smoothLpfCutoff.skip(numSamples - 1);
        (void)smoothLpfReso.skip(numSamples - 1);
        (void)smoothHpfCutoff.skip(numSamples - 1);
        (void)smoothDriveAmount.skip(numSamples - 1);
        (void)smoothDriveColor.skip(numSamples - 1);
        (void)smoothDriveMix.skip(numSamples - 1);
    }
    else
    {
        (void)smoothLpfCutoff.skip(numSamples);
        (void)smoothLpfReso.skip(numSamples);
        (void)smoothHpfCutoff.skip(numSamples);
        (void)smoothDriveAmount.skip(numSamples);
        (void)smoothDriveColor.skip(numSamples);
        (void)smoothDriveMix.skip(numSamples);
    }
#endif

    // 2. Hardware / Legacy Chorus
    chorus.setModernMode(isModern);
    chorus.setRate(smoothChorusRate.getNextValue());
    chorus.setDepth(smoothChorusDepth.getNextValue());
    chorus.setMix(smoothChorusMix.getNextValue());
    chorus.process(left, rightCh, numSamples);

    (void)smoothChorusRate.skip(numSamples - 1);
    (void)smoothChorusDepth.skip(numSamples - 1);
    (void)smoothChorusMix.skip(numSamples - 1);

#if ABDCZ101_FX_PROFILE >= 1
    // 3. Modern Post-Processing (Delay & Reverb)
    if (isModern)
    {
        stereoDelay.setParameters(smoothDelayTime.getNextValue(), smoothDelayFb.getNextValue(),
                                  smoothDelayMix.getNextValue(), false, 0.0f);
        stereoDelay.process(left, rightCh, numSamples);

        reverbParams.roomSize = smoothReverbSize.getNextValue();
        reverbParams.wetLevel = smoothReverbMix.getNextValue();
        reverbParams.dryLevel = 1.0f - (reverbParams.wetLevel * 0.5f);
        reverbParams.damping  = 0.5f;
        reverbParams.width    = 1.0f;
        reverb.setParameters(reverbParams);
        if (right != nullptr && right != left)
            reverb.processStereo(left, right, numSamples);
        else
            reverb.processMono(left, numSamples);

        (void)smoothDelayTime.skip(numSamples - 1);
        (void)smoothDelayFb.skip(numSamples - 1);
        (void)smoothDelayMix.skip(numSamples - 1);
        (void)smoothReverbSize.skip(numSamples - 1);
        (void)smoothReverbMix.skip(numSamples - 1);
    }
    else
    {
        (void)smoothDelayTime.skip(numSamples);
        (void)smoothDelayFb.skip(numSamples);
        (void)smoothDelayMix.skip(numSamples);
        (void)smoothReverbSize.skip(numSamples);
        (void)smoothReverbMix.skip(numSamples);
    }
#endif
}

void EffectsChain::process(abd::synth::AudioBlockView audio, const CZ101::Core::ParameterSnapshot& snapshot)
{
    if (audio.getNumChannels() <= 0 || audio.getNumSamples() <= 0)
        return;
    float* left  = audio.getWritePointer(0);
    float* right = (audio.getNumChannels() > 1) ? audio.getWritePointer(1) : left;
    process(left, right, audio.getNumSamples(), snapshot);
}

} // namespace Effects
} // namespace DSP
} // namespace CZ101
