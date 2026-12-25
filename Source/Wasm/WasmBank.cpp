// ─── WASM bank + SysEx management ───
// wasm_load_bank / wasm_save_bank (JSON) and wasm_load_sysex /
// wasm_save_sysex (CZ-101 patch dumps), extracted from the old monolithic
// WasmBridge.cpp. Preset CRUD and the WasmPreset helpers live in
// WasmPresets.cpp; this module converts between the core State::Preset shape
// (SysEx path) and the flat WasmPreset shape (bank path).
//
// Sin JUCE: el JSON se lee con abd::synth::json::parseJson (SynthCore de
// ABDShared) y se escribe a mano; el dump SysEx es un std::vector<uint8_t>.

#include "../MIDI/SysExManager.h"
#include "../State/PresetTypes.h"
#include "WasmState.h"

#include <SynthCore/MiniJsonParser.h>

#include <algorithm>
#include <cstring>
#include <string>
#include <string_view>
#include <vector>

namespace
{

CZ101::State::Preset getActivePreset(const char* name)
{
    CZ101::State::Preset p;
    p.name = name ? name : "Active Patch";

    // Write parameters
    for (const auto& pair : gWasmParams)
    {
        const auto* spec         = CZ101::ParameterRegistry::findSpec(pair.first);
        const float rawVal       = rawFromNormalized(spec, pair.second);
        p.parameters[pair.first] = rawVal;
    }

    // Read envelope values from gVoiceManager
    auto readEnv = [](CZ101::State::EnvelopeData& env, int type, int line) {
        for (int i = 0; i < 8; ++i)
        {
            float r = 0.0f, l = 0.0f;
            if (type == 0)
                gVoiceManager.getPitchStage(line, i, r, l);
            else if (type == 1)
                gVoiceManager.getDCWStage(line, i, r, l);
            else if (type == 2)
                gVoiceManager.getDCAStage(line, i, r, l);
            env.rates[i]  = r;
            env.levels[i] = l;
        }
        if (type == 0)
        {
            env.sustainPoint = gVoiceManager.getPitchSustainPoint(line);
            env.endPoint     = gVoiceManager.getPitchEndPoint(line);
        }
        else if (type == 1)
        {
            env.sustainPoint = gVoiceManager.getDCWSustainPoint(line);
            env.endPoint     = gVoiceManager.getDCWEndPoint(line);
        }
        else if (type == 2)
        {
            env.sustainPoint = gVoiceManager.getDCASustainPoint(line);
            env.endPoint     = gVoiceManager.getDCAEndPoint(line);
        }
    };

    readEnv(p.pitchEnv, 0, 1);
    readEnv(p.dcwEnv, 1, 1);
    readEnv(p.dcaEnv, 2, 1);
    readEnv(p.pitchEnv2, 0, 2);
    readEnv(p.dcwEnv2, 1, 2);
    readEnv(p.dcaEnv2, 2, 2);

    return p;
}

// --- Escritura de JSON a mano (antes la hacía juce::JSON::toString) ---
void appendEscaped(std::string& out, std::string_view in)
{
    out.push_back('"');
    for (const char c : in)
    {
        switch (c)
        {
            case '"':
                out += "\\\"";
                break;
            case '\\':
                out += "\\\\";
                break;
            case '\n':
                out += "\\n";
                break;
            case '\r':
                out += "\\r";
                break;
            case '\t':
                out += "\\t";
                break;
            default:
                if (static_cast<unsigned char>(c) < 0x20)
                {
                    char buf[7];
                    std::snprintf(buf, sizeof(buf), "\\u%04x", static_cast<unsigned>(c) & 0xFFu);
                    out += buf;
                }
                else
                {
                    out.push_back(c);
                }
        }
    }
    out.push_back('"');
}

void appendFloat(std::string& out, float value)
{
    char buf[32];
    std::snprintf(buf, sizeof(buf), "%.6g", static_cast<double>(value));
    out += buf;
}

void appendEnv(std::string& out, const WasmEnvelope& env)
{
    out += "{\"rates\":[";
    for (int i = 0; i < 8; ++i)
    {
        if (i > 0) out.push_back(',');
        out += std::to_string(static_cast<int>(env.rates[i] * 10000.0f));
    }
    out += "],\"levels\":[";
    for (int i = 0; i < 8; ++i)
    {
        if (i > 0) out.push_back(',');
        out += std::to_string(static_cast<int>(env.levels[i] * 10000.0f));
    }
    out += "],\"sustainPoint\":";
    out += std::to_string(env.sustainPoint);
    out += ",\"endPoint\":";
    out += std::to_string(env.endPoint);
    out += "}";
}

} // namespace

extern "C" {

EMSCRIPTEN_KEEPALIVE int wasm_load_sysex(const uint8_t* data, int length)
{
    if (!gInitialized || !data || length < 264) return 0;

    CZ101::MIDI::SysExManager sysex;
    sysex.setProtectionState(false, true);
    std::vector<CZ101::State::Preset> parsedPresets;

    sysex.onPresetParsed = [&](const CZ101::State::Preset& p) {
        parsedPresets.push_back(p);
    };

    sysex.handleSysEx(data, length, "Imported Preset");

    if (parsedPresets.empty()) return 0;

    if (parsedPresets.size() == 1)
    {
        applyWasmPreset(convertToWasmPreset(parsedPresets[0]));
        return 1;
    }
    else
    {
        int presetsToLoad = std::min((int)parsedPresets.size(), (int)gPresets.size());
        for (int i = 0; i < presetsToLoad; ++i)
        {
            gPresets[i] = convertToWasmPreset(parsedPresets[i]);
        }
        applyWasmPreset(gPresets[0]);
        gCurrentPresetIndex = 0;
        return presetsToLoad;
    }
}

EMSCRIPTEN_KEEPALIVE int wasm_save_sysex(uint8_t* outBuf, int maxLen, const char* patchName)
{
    if (!gInitialized || !outBuf || maxLen < 264) return 0;

    CZ101::State::Preset p = getActivePreset(patchName);
    CZ101::MIDI::SysExManager sysex;
    const std::vector<uint8_t> block = sysex.createPatchDump(p);

    const int bytesToCopy = std::min(maxLen, (int)block.size());
    std::memcpy(outBuf, block.data(), (size_t)bytesToCopy);
    return bytesToCopy;
}

EMSCRIPTEN_KEEPALIVE void wasm_load_bank(const char* jsonStr)
{
    if (!gInitialized || !jsonStr) return;

    abd::synth::json::JsonValue data;
    if (!abd::synth::json::parseJson(jsonStr, data)) return;

    const abd::synth::json::JsonValue* presetsArray = nullptr;
    if (data.isObject())
    {
        presetsArray = data.find("presets");
    }
    else if (data.isArray())
    {
        presetsArray = &data;
    }
    if (presetsArray == nullptr || !presetsArray->isArray()) return;

    std::vector<WasmPreset> newPresets;
    for (size_t i = 0; i < presetsArray->arrVal.size() && i < 64; ++i)
    {
        const auto& presetVar = presetsArray->arrVal[i];
        if (!presetVar.isObject()) continue;

        WasmPreset p;
        p.name = presetVar.getString("name");

        if (const auto* paramsObj = presetVar.find("params"); paramsObj && paramsObj->isObject())
        {
            for (const auto& [id, value] : paramsObj->objVal)
            {
                if (value.isNumber())
                    p.parameters[id] = static_cast<float>(value.numVal);
            }
        }

        auto loadEnv = [](const abd::synth::json::JsonValue* envVar, WasmEnvelope& env) {
            if (envVar == nullptr || !envVar->isObject()) return;

            const auto* rates  = envVar->find("rates");
            const auto* levels = envVar->find("levels");
            if (rates != nullptr && levels != nullptr && rates->isArray() && levels->isArray())
            {
                const size_t count = std::min<size_t>(8, std::min(rates->arrVal.size(), levels->arrVal.size()));
                for (size_t k = 0; k < count; ++k)
                {
                    const auto& r = rates->arrVal[k];
                    const auto& l = levels->arrVal[k];
                    env.rates[k]  = r.isNumber() ? static_cast<float>(r.numVal) / 10000.0f : 0.0f;
                    env.levels[k] = l.isNumber() ? static_cast<float>(l.numVal) / 10000.0f : 0.0f;
                }
            }
            env.sustainPoint = envVar->getInt("sustainPoint");
            env.endPoint     = envVar->getInt("endPoint");
        };

        loadEnv(presetVar.find("dcwEnv"), p.dcwEnv);
        loadEnv(presetVar.find("dcaEnv"), p.dcaEnv);
        loadEnv(presetVar.find("pitchEnv"), p.pitchEnv);
        loadEnv(presetVar.find("dcwEnv2"), p.dcwEnv2);
        loadEnv(presetVar.find("dcaEnv2"), p.dcaEnv2);
        loadEnv(presetVar.find("pitchEnv2"), p.pitchEnv2);

        newPresets.push_back(p);
    }

    while (newPresets.size() < 64)
    {
        WasmPreset initPreset;
        initPreset.name = "Init User " + std::to_string(newPresets.size() + 1);
        initWasmEnvelope(initPreset.dcwEnv);
        initWasmEnvelope(initPreset.dcaEnv);
        initWasmEnvelope(initPreset.pitchEnv);
        initWasmEnvelope(initPreset.dcwEnv2);
        initWasmEnvelope(initPreset.dcaEnv2);
        initWasmEnvelope(initPreset.pitchEnv2);
        newPresets.push_back(initPreset);
    }

    gPresets            = std::move(newPresets);
    gCurrentPresetIndex = 0;
    applyWasmPreset(gPresets[0]);
}

EMSCRIPTEN_KEEPALIVE int wasm_save_bank(char* outJson, int maxLen)
{
    if (!gInitialized || !outJson || maxLen <= 0) return 0;

    std::string json;
    json.reserve(64 * 1024);
    json += "{\"version\":1,\"presets\":[";

    for (size_t i = 0; i < gPresets.size(); ++i)
    {
        const auto& preset = gPresets[i];
        if (i > 0) json.push_back(',');

        json += "{\"name\":";
        appendEscaped(json, preset.name);

        json += ",\"params\":{";
        bool first = true;
        for (const auto& [id, val] : preset.parameters)
        {
            if (!first) json.push_back(',');
            first = false;
            appendEscaped(json, id);
            json.push_back(':');
            appendFloat(json, val);
        }
        json += "}";

        json += ",\"dcwEnv\":";
        appendEnv(json, preset.dcwEnv);
        json += ",\"dcaEnv\":";
        appendEnv(json, preset.dcaEnv);
        json += ",\"pitchEnv\":";
        appendEnv(json, preset.pitchEnv);
        json += ",\"dcwEnv2\":";
        appendEnv(json, preset.dcwEnv2);
        json += ",\"dcaEnv2\":";
        appendEnv(json, preset.dcaEnv2);
        json += ",\"pitchEnv2\":";
        appendEnv(json, preset.pitchEnv2);
        json += "}";
    }

    json += "]}";

    std::strncpy(outJson, json.c_str(), (size_t)maxLen - 1);
    outJson[maxLen - 1] = '\0';
    return (int)json.size();
}

} // extern "C"
