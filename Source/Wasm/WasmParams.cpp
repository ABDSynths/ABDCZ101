// ─── WASM parameter dispatch ───
// wasm_set_param / wasm_get_param and the DSP sync helper (updateWasmDSP).

#include "WasmParamsInternal.h"
#include "WasmState.h"
#include <algorithm>
#include <cmath>
#include <cstdlib>

void updateWasmDSP()
{
    float actualLevel1   = gOsc1Level;
    float actualLevel2   = gOsc2Level;
    int actualOsc2Wave   = gOsc2Wave;
    int actualOsc2Wave2  = gOsc2Wave2;
    int actualOsc1Window = gOsc1Window;
    int actualOsc2Window = gOsc2Window;

    if (gLineSelect == 0)
    {
        actualLevel2 = 0.0f;
    }
    else if (gLineSelect == 1)
    {
        actualLevel1 = 0.0f;
    }
    else if (gLineSelect == 2)
    {
        actualLevel2     = actualLevel1;
        actualOsc2Wave   = gOsc1Wave;
        actualOsc2Wave2  = gOsc1Wave2;
        actualOsc2Window = actualOsc1Window;
    }

    if (gLineSelect >= 2 && gLineMix != 0.5f)
    {
        actualLevel1 *= (1.0f - gLineMix) * 2.0f;
        actualLevel2 *= gLineMix * 2.0f;
    }

    gVoiceManager.setOsc1Waveforms(gOsc1Wave, gOsc1Wave2, actualOsc1Window);
    gVoiceManager.setOsc1Level(actualLevel1);
    gVoiceManager.setOsc2Waveforms(actualOsc2Wave, actualOsc2Wave2, actualOsc2Window);
    gVoiceManager.setOsc2Level(actualLevel2);
}

namespace
{

void handleModSlot(const std::string& paramId, float rawVal)
{
    static const std::string kPrefix = "MOD_SLOT_";
    const std::string id             = (paramId.rfind(kPrefix, 0) == 0) ? paramId.substr(kPrefix.size()) : std::string();
    const size_t sep                 = id.find('_');
    if (sep != std::string::npos)
    {
        const int slotIdx       = std::atoi(id.substr(0, sep).c_str()) - 1;
        const std::string field = id.substr(sep + 1);
        if (slotIdx >= 0 && slotIdx < CZ101::Core::Voice::ModulationMatrix::kNumModSlots)
        {
            auto& slot = gModulationMatrix.slots[slotIdx];
            if (field == "SRC")
                slot.source = (int)std::lround(rawVal);
            else if (field == "DEST")
                slot.dest = (int)std::lround(rawVal);
            else if (field == "DEPTH")
                slot.depth = rawVal;
            pushModulationMatrix();
        }
    }
}

} // namespace

EMSCRIPTEN_KEEPALIVE void wasm_set_param(const char* paramIdStr, float normalizedVal)
{
    if (!paramIdStr) return;
    float norm              = std::clamp(normalizedVal, 0.0f, 1.0f);
    gWasmParams[paramIdStr] = norm;

    const std::string paramId(paramIdStr);
    const auto* spec = CZ101::ParameterRegistry::findSpec(paramId);

    float rawVal = rawFromNormalized(spec, norm);

    const auto& handlers = CZ101::WasmInternal::paramHandlers();
    const auto it        = handlers.find(paramIdStr);
    if (it != handlers.end())
    {
        it->second(rawVal);
        return;
    }
    if (paramId.rfind("MOD_SLOT_", 0) == 0)
        handleModSlot(paramId, rawVal);
}

EMSCRIPTEN_KEEPALIVE float wasm_get_param(const char* paramIdStr)
{
    if (!paramIdStr) return 0.0f;
    auto it = gWasmParams.find(paramIdStr);
    if (it != gWasmParams.end()) return it->second;

    const auto* spec = CZ101::ParameterRegistry::findSpec(paramIdStr);
    if (spec)
    {
        if (spec->maxValue > spec->minValue)
        {
            return normalizedFromRaw(spec, spec->defaultValue);
        }
        return spec->defaultValue;
    }
    return 0.0f;
}
