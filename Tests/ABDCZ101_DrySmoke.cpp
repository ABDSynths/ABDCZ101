#include "Testing/RtAllocationGuard.h"
#include <PluginWrapper/IPluginEngine.h>

ABD_INSTALL_GLOBAL_RT_NEW_HOOKS()

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <string>

namespace
{
int gPassed = 0;
int gFailed = 0;

void check(bool cond, const char* msg)
{
    if (cond)
    {
        ++gPassed;
        std::printf("  [PASS] %s\n", msg);
    }
    else
    {
        ++gFailed;
        std::printf("  [FAIL] %s\n", msg);
    }
}
} // namespace

int main()
{
    std::printf("=== ABDCZ101 PluginAdapter & DAW Roundtrip Tests ===\n");

    auto engine = abd::plugin::createPluginEngine();
    check(engine != nullptr, "createPluginEngine returns non-null");
    if (!engine) return 1;

    engine->prepare(48000.0, 128);
    check(engine->getParamCount() > 0, "exposes parameters from ParameterRegistry.gen.h");
    check(engine->getLatencySamples() == 0u, "getLatencySamples is 0");

    engine->setParamByIndex(0, 0.75f);
    const std::string savedJson = engine->serializeStateJson();
    check(!savedJson.empty(), "serializeStateJson produces non-empty JSON");

    engine->setParamByIndex(0, 0.25f);
    check(engine->deserializeStateJson(savedJson), "deserializeStateJson succeeds");
    check(std::fabs(engine->getParamByIndex(0) - 0.75f) < 0.01f, "state roundtrip preserves param 0");

    check(!engine->handleCustomBridgeCall("getParameterValue", "[\"OSC1_WAVEFORM\"]").empty(), "RPC getParameterValue works");
    check(engine->handleCustomBridgeCall("unknown_method", "{}") == "{}", "RPC unknown_method returns {}");

    float regVal = 0.0f;
    check(engine->setParamByKey("OSC1_WAVEFORM", 0.0f) && engine->getParamByKey("OSC1_WAVEFORM", regVal), "setParamByKey/getParamByKey available");

    std::array<float, 128> outL{}, outR{};
    engine->noteOn(60, 0.9f, 0.0f);
    engine->renderBlock(outL.data(), outR.data(), 128);
    bool allFinite = true;
    bool nonSilent = false;
    for (int i = 0; i < 128; ++i)
    {
        if (!std::isfinite(outL[i]) || !std::isfinite(outR[i])) allFinite = false;
        if (std::fabs(outL[i]) > 0.001f || std::fabs(outR[i]) > 0.001f) nonSilent = true;
    }
    check(allFinite, "renderBlock produces finite audio");
    check(nonSilent, "renderBlock produces non-silent audio");

    {
        abd::testing::RtAllocationGuard rtGuard;
        engine->renderBlock(outL.data(), outR.data(), 128);
        check(rtGuard.isZeroAlloc(), "0 heap allocations on RT renderBlock");
    }

    engine->noteOff(60);
    engine->allNotesOff();
    check(true, "noteOff and allNotesOff completed");

    std::printf("Passed: %d, Failed: %d\n", gPassed, gFailed);
    return (gFailed == 0) ? 0 : 1;
}
