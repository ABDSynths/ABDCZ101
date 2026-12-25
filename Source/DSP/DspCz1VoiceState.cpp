#include "DspCz1.h"
#include "DspCz1EnvelopeData.h"

namespace abd::dsp
{

float DspCz1VoiceState::process(float /*sampleRate*/, float dt) noexcept
{
    if (!gate_ && !envelope_active_) return 0.0f;

    phase_ += phase_inc_;
    if (phase_ >= 4294967296.0f)
    {
        phase_ -= 4294967296.0f;
    }

    float rawWave   = processWave(phase_);
    float env       = processEnvelope(dt);
    float ampSignal = rawWave * env * 0.5f;

    last_output_ = ampSignal;
    return ampSignal;
}

float DspCz1VoiceState::processEnvelope(float dt, const Envelope8StageData* envData) noexcept
{
    if (!envelope_active_) return 1.0f;

    static const float safe_rates[8]  = {12.0f, 8.0f, 6.0f, 5.0f, 4.0f, 3.5f, 3.0f, 2.5f};
    static const float safe_levels[8] = {1.0f, 0.85f, 0.70f, 0.60f, 0.50f, 0.45f, 0.40f, 0.35f};

    float rates[8];
    float levels[8];
    float sustain = 0.5f;
    float end     = 0.0f;

    if (envData && envData->isValid)
    {
        for (int i = 0; i < 8; ++i)
        {
            rates[i]  = envData->rates[i];
            levels[i] = envData->levels[i];
        }
        sustain = envData->sustain;
        end     = envData->end;
    }
    else
    {
        for (int i = 0; i < 8; ++i)
        {
            rates[i]  = safe_rates[i];
            levels[i] = safe_levels[i];
        }
    }

    (void)end;
    float env_level = 0.0f;
    int env_stage   = 0;

    if (gate_)
    {
        if (env_stage == 0)
        {
            env_level += dt * rates[0] * 0.01f;
            if (env_level >= levels[0])
            {
                env_level = levels[0];
                env_stage = 1;
            }
        }
        else if (env_stage == 1)
        {
            env_level -= dt * rates[1] * 0.01f;
            float target = sustain;
            if (env_level < target)
            {
                env_level = target;
                env_stage = 2;
            }
        }
        else if (env_stage == 2)
        {
            env_level -= dt * rates[2] * 0.01f;
            if (env_level <= levels[3])
            {
                env_level = levels[3];
                env_stage = 3;
            }
        }
        else
        {
            env_level -= dt * rates[3] * 0.01f;
            if (env_level <= 0.0f)
            {
                env_level        = 0.0f;
                envelope_active_ = false;
                env_stage        = 0;
            }
        }
    }
    else
    {
        env_stage = 7;
        env_level -= dt * rates[4] * 0.01f;
        if (env_level <= 0.0f)
        {
            env_level        = 0.0f;
            envelope_active_ = false;
            env_stage        = 0;
        }
    }

    if (env_level > 1.0f) env_level = 1.0f;
    if (env_level < 0.0f) env_level = 0.0f;

    return env_level;
}

} // namespace abd::dsp
