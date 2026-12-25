#pragma once

// ─── Modelo de preset, 100 % C++ estándar ───
// EnvelopeData y Preset vivían dentro de PresetManager.h, y esa cabecera
// arrastraba juce_core, juce_events y juce_data_structures (ChangeBroadcaster,
// ReadWriteLock, File, XmlElement). El worklet WASM solo necesita estos dos
// structs, así que se separan aquí: esta cabecera no incluye nada de JUCE y la
// pueden compilar los dos mundos (plugin nativo y worklet).
//
// PresetManager.h incluye esta y añade encima la clase con su cola de cambios y
// su bloqueo.

#include <map>
#include <string>

namespace CZ101
{
namespace State
{

// Values for an 8-stage envelope
struct EnvelopeData
{
    float rates[8];
    float levels[8];
    int sustainPoint;
    int endPoint;

    EnvelopeData()
    {
        // Audit Fix 10.3: Default Gate Shape (Prevent silence)
        for (int i = 0; i < 8; ++i)
        {
            rates[i]  = 50.0f;
            levels[i] = 0.0f;
        }
        levels[0] = 1.0f; // Stage 0 Target = Full Level
        // Stage 1 Target = 0.0f (Release)
        sustainPoint = 0; // Sustain at end of Stage 0
        endPoint     = 1; // End at end of Stage 1
    }
};

struct Preset
{
    std::string name;
    std::string author; // Added author field

    // Parameter map (string ID -> normalized value 0.0-1.0 or specific range)
    std::map<std::string, float> parameters;

    // Envelopes Line 1
    EnvelopeData pitchEnv;
    EnvelopeData dcwEnv;
    EnvelopeData dcaEnv;

    // Envelopes Line 2
    EnvelopeData pitchEnv2;
    EnvelopeData dcwEnv2;
    EnvelopeData dcaEnv2;

    Preset()
        : name("Init"), author("Factory") {}
    Preset(const std::string& n)
        : name(n), author("Factory") {}
};

} // namespace State
} // namespace CZ101
