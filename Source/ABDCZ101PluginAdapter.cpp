#include "ABDCZ101PluginEngine.h"
#include "State/ParameterRegistry.gen.h"

#include <SynthCore/MiniJsonParser.h>

#include <algorithm>
#include <cstdio>
#include <cstring>
#include <memory>

namespace abd::plugin::cz101
{

ABDCZ101PluginEngine::ABDCZ101PluginEngine()
{
    initDescriptors();
    store_.resetToDefaults();
    // Audible Init Patch defaults
    store_.setById("OSC1_WAVEFORM", 0.0f);
    store_.setById("OSC1_LEVEL", 1.0f);
    store_.setById("LINE_SELECT", 2.0f);
    store_.setById("MASTER_VOLUME", 0.9f);
    store_.setById("DCA_ATTACK", 0.0f);
    store_.setById("DCA_SUSTAIN", 1.0f);
    store_.setById("DCA_RELEASE", 0.1f);
    store_.setById("OPERATION_MODE", 3.0f);
    engine_.bindFlatParamStore(&store_, true);
}

void ABDCZ101PluginEngine::prepare(double sampleRate, int maxBlockSize) noexcept
{
    sampleRate_   = sampleRate;
    maxBlockSize_ = std::max(maxBlockSize, 64);
    bufL_.assign(static_cast<std::size_t>(maxBlockSize_), 0.0f);
    bufR_.assign(static_cast<std::size_t>(maxBlockSize_), 0.0f);
    engine_.prepare(sampleRate_, maxBlockSize_);
}

void ABDCZ101PluginEngine::reset() noexcept
{
    pendingMidiCount_ = 0;
    engine_.reset();
}

void ABDCZ101PluginEngine::noteOn(int midiNote, float velocity01, float /*accent01*/) noexcept
{
    pushMidi(abd::synth::MidiEvent::noteOn(1, midiNote, velocity01, 0));
}

void ABDCZ101PluginEngine::noteOff(int midiNote) noexcept
{
    pushMidi(abd::synth::MidiEvent::noteOff(1, midiNote, 0));
}

void ABDCZ101PluginEngine::allNotesOff() noexcept
{
    pendingMidiCount_ = 0;
    engine_.reset();
}

void ABDCZ101PluginEngine::setSustainPedal(bool down) noexcept
{
    pushMidi(abd::synth::MidiEvent::controller(1, 64, down ? 127 : 0, 0));
}

void ABDCZ101PluginEngine::handleRawMidi(const std::uint8_t* data, std::size_t size) noexcept
{
    if (!data || size < 1)
        return;
    if (size == 3)
    {
        const std::uint8_t status = data[0] & 0xF0u;
        const int ch              = (data[0] & 0x0Fu) + 1;
        if (status == 0xE0u)
        {
            const int val14 = static_cast<int>(data[1]) | (static_cast<int>(data[2]) << 7);
            pushMidi(abd::synth::MidiEvent::pitchWheel(ch, val14, 0));
        }
        else if (status == 0xB0u)
        {
            pushMidi(abd::synth::MidiEvent::controller(ch, data[1], data[2], 0));
        }
    }
    else if (size >= 264 && data[0] == 0xF0u && data[1] == 0x44u)
    {
        // Casio CZ-101 SysEx dump (0xF0 0x44 0x00 0x00 ...): forward to engine when SysEx hook is wired
    }
}

bool ABDCZ101PluginEngine::renderBlock(float* outL, float* outR, int numSamples) noexcept
{
    if (!outL || !outR || numSamples <= 0)
        return false;

    const int block = std::min(numSamples, maxBlockSize_);
    std::fill_n(bufL_.data(), block, 0.0f);
    std::fill_n(bufR_.data(), block, 0.0f);
    abd::synth::AudioBlockView view(bufL_.data(), bufR_.data(), block);

    engine_.processBlock(view,
                         pendingMidiCount_ > 0 ? pendingMidi_.data() : nullptr,
                         pendingMidiCount_);
    pendingMidiCount_ = 0;

    std::memcpy(outL, bufL_.data(), static_cast<std::size_t>(block) * sizeof(float));
    std::memcpy(outR, bufR_.data(), static_cast<std::size_t>(block) * sizeof(float));
    return true;
}

float ABDCZ101PluginEngine::getParamByIndex(std::uint32_t index) const noexcept
{
    if (index >= descriptors_.size())
        return 0.0f;
    const auto& reg  = CZ101::ParameterRegistry::getRegistry();
    const float span = reg[index].maxValue - reg[index].minValue;
    if (span <= 0.0f)
        return 0.0f;
    return std::clamp((store_.getRaw(index) - reg[index].minValue) / span, 0.0f, 1.0f);
}

void ABDCZ101PluginEngine::setParamByIndex(std::uint32_t index, float norm01) noexcept
{
    if (index >= descriptors_.size())
        return;
    store_.setNormalized(index, norm01);
}

bool ABDCZ101PluginEngine::setParamByKey(std::string_view key, float value) noexcept
{
    return store_.setById(key, value);
}

bool ABDCZ101PluginEngine::getParamByKey(std::string_view key, float& outValue) const noexcept
{
    const int idx = CZ101::Core::FlatParamStore::findIndex(key);
    if (idx < 0)
        return false;
    outValue = store_.getRaw(static_cast<std::size_t>(idx));
    return true;
}

std::string ABDCZ101PluginEngine::serializeStateJson() const
{
    const auto& reg     = CZ101::ParameterRegistry::getRegistry();
    const std::size_t n = descriptors_.size();
    std::string out     = "{\"params\":{";
    for (std::size_t i = 0; i < n; ++i)
    {
        if (i > 0) out += ',';
        out += '"';
        out += reg[i].id;
        out += "\":";
        char buf[32];
        std::snprintf(buf, sizeof(buf), "%.6g", static_cast<double>(store_.getRaw(i)));
        out += buf;
    }
    out += "}}";
    return out;
}

bool ABDCZ101PluginEngine::deserializeStateJson(std::string_view jsonText)
{
    abd::synth::json::JsonValue root;
    if (!abd::synth::json::parseJson(jsonText, root) || !root.isObject())
        return false;
    const auto* paramsObj = root.find("params");
    const auto& obj       = (paramsObj && paramsObj->isObject()) ? *paramsObj : root;
    const auto& reg       = CZ101::ParameterRegistry::getRegistry();
    for (std::size_t i = 0; i < descriptors_.size(); ++i)
    {
        if (const auto* val = obj.find(reg[i].id))
            if (val->isNumber())
                store_.setRaw(i, static_cast<float>(val->numVal));
    }
    return true;
}

std::string ABDCZ101PluginEngine::handleCustomBridgeCall(std::string_view method, std::string_view argsJson)
{
    if (method == "getParameterValue")
    {
        abd::synth::json::JsonValue args;
        if (abd::synth::json::parseJson(argsJson, args) && args.type == abd::synth::json::JsonValue::Type::Array && !args.arrVal.empty())
        {
            const int idx = CZ101::Core::FlatParamStore::findIndex(args.arrVal[0].strVal);
            if (idx >= 0)
                return std::to_string(store_.getRaw(static_cast<std::size_t>(idx)));
        }
        return "0";
    }
    if (method == "setParameterValue")
    {
        abd::synth::json::JsonValue args;
        if (abd::synth::json::parseJson(argsJson, args) && args.type == abd::synth::json::JsonValue::Type::Array && args.arrVal.size() >= 2)
        {
            const int idx = CZ101::Core::FlatParamStore::findIndex(args.arrVal[0].strVal);
            if (idx >= 0)
                store_.setNormalized(static_cast<std::size_t>(idx), static_cast<float>(args.arrVal[1].numVal));
        }
        return "null";
    }
    return "{}";
}

void ABDCZ101PluginEngine::initDescriptors()
{
    const auto& reg         = CZ101::ParameterRegistry::getRegistry();
    const std::size_t count = std::min<std::size_t>(reg.size(), CZ101::Core::FlatParamStore::kNumParams);
    descriptors_.resize(count);
    for (std::size_t i = 0; i < count; ++i)
    {
        const auto& sp   = reg[i];
        auto& d          = descriptors_[i];
        d.id             = static_cast<std::uint32_t>(i);
        d.key            = sp.id;
        d.name           = sp.name ? sp.name : sp.id;
        d.module         = sp.category ? sp.category : "CZ101";
        d.minValue       = 0.0f;
        d.maxValue       = 1.0f;
        const float span = sp.maxValue - sp.minValue;
        d.defaultValue   = (span > 0.0f) ? std::clamp((sp.defaultValue - sp.minValue) / span, 0.0f, 1.0f) : 0.0f;
        d.flags          = abd::plugin::kParamAutomatable;
        if (sp.type == CZ101::ParameterRegistry::ParamType::Bool)
            d.flags |= abd::plugin::kParamBoolean;
        else if (sp.type == CZ101::ParameterRegistry::ParamType::Int || sp.type == CZ101::ParameterRegistry::ParamType::Choice)
            d.flags |= abd::plugin::kParamStepped;
    }
}

void ABDCZ101PluginEngine::pushMidi(const abd::synth::MidiEvent& ev) noexcept
{
    if (pendingMidiCount_ < static_cast<int>(pendingMidi_.size()))
        pendingMidi_[static_cast<std::size_t>(pendingMidiCount_++)] = ev;
}

} // namespace abd::plugin::cz101

namespace abd::plugin
{

const PluginDescriptor& getPluginDescriptor()
{
    static const PluginDescriptor kDesc{
        "com.abdsynths.abdcz101",
        "ABDCZ101",
        "ABD Synths",
        "https://abdsynths.com",
        "1.0.0",
        "ABDCZ101 Phase Distortion Synthesizer",
        'CZ10',
        1200,
        780,
        true,
        true};
    return kDesc;
}

std::unique_ptr<IPluginEngine> createPluginEngine()
{
    return std::make_unique<cz101::ABDCZ101PluginEngine>();
}

} // namespace abd::plugin
