#pragma once

#include <cstdint>

namespace abd::dsp
{

/** @brief Datos de envelope de 8 etapas estandarizados. */
struct Envelope8StageData
{
    float rates[8]  = {12.0f, 8.0f, 6.0f, 5.0f, 4.0f, 3.5f, 3.0f, 2.5f};
    float levels[8] = {1.0f, 0.85f, 0.70f, 0.60f, 0.50f, 0.45f, 0.40f, 0.35f};
    float sustain   = 0.5f;
    float end       = 0.0f;
    bool isValid    = false;
};

/** @brief Datos de envelope de 8 stages auténticos de CZ-101. */
struct AuthenticCZ1Envelope
{
    float rates[8]        = {15.0f, 10.0f, 7.0f, 5.0f, 4.0f, 3.5f, 3.0f, 2.5f};
    float levels[8]       = {1.0f, 0.90f, 0.75f, 0.65f, 0.55f, 0.50f, 0.45f, 0.40f};
    float sustain         = 0.45f;
    float end             = 0.05f;
    bool isAuthentic      = true;
    uint8_t kfMode[8]     = {1, 1, 1, 1, 1, 1, 1, 1};
    uint8_t linkSplitMode = 0;
};

} // namespace abd::dsp
