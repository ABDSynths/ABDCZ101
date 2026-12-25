#pragma once

#include <PluginWrapper/IPluginEngine.h>

#include "Core/FlatParamStore.h"
#include "Core/SynthEngineCore.h"

#include <SynthCore/EngineTypes.h>

#include <array>
#include <cstdint>
#include <string>
#include <string_view>
#include <vector>

namespace abd::plugin::cz101
{

class ABDCZ101PluginEngine final : public abd::plugin::IPluginEngine
{
public:
    ABDCZ101PluginEngine();

    void prepare(double sampleRate, int maxBlockSize) noexcept override;
    void reset() noexcept override;

    const char* getEngineTypeId() const noexcept override { return "abdcz101"; }
    const char* getEngineDisplayName() const noexcept override { return "ABD CZ-101"; }
    bool supportsDrumMode() const noexcept override { return false; }

    const abd::engines::EngineControlInputDescriptor* getControlInputDescriptors(std::size_t& outCount) const noexcept override
    {
        outCount = 0;
        return nullptr;
    }

    void setControlInputs(const float*, std::size_t) noexcept override {}
    void clearControlInputs() noexcept override {}
    void setTransportContext(const abd::engines::EngineTransportContext&) noexcept override {}

    void noteOn(int midiNote, float velocity01, float /*accent01*/) noexcept override;
    void noteOff(int midiNote) noexcept override;
    void allNotesOff() noexcept override;
    void setSustainPedal(bool down) noexcept override;
    void handleRawMidi(const std::uint8_t* data, std::size_t size) noexcept override;
    bool renderBlock(float* outL, float* outR, int numSamples) noexcept override;

    std::size_t getParamCount() const noexcept override { return descriptors_.size(); }
    const abd::plugin::ParamDescriptor* getParamDescriptors() const noexcept override { return descriptors_.data(); }
    float getParamByIndex(std::uint32_t index) const noexcept override;
    void setParamByIndex(std::uint32_t index, float norm01) noexcept override;
    bool setParamByKey(std::string_view key, float value) noexcept override;
    bool getParamByKey(std::string_view key, float& outValue) const noexcept override;

    std::string serializeStateJson() const override;
    bool deserializeStateJson(std::string_view jsonText) override;
    std::string handleCustomBridgeCall(std::string_view method, std::string_view argsJson) override;

private:
    void initDescriptors();
    void pushMidi(const abd::synth::MidiEvent& ev) noexcept;

    CZ101::Core::FlatParamStore store_;
    CZ101::Core::SynthEngineCore engine_;
    std::vector<abd::plugin::ParamDescriptor> descriptors_;
    std::array<abd::synth::MidiEvent, 256> pendingMidi_{};
    int pendingMidiCount_{0};
    std::vector<float> bufL_;
    std::vector<float> bufR_;
    double sampleRate_{44100.0};
    int maxBlockSize_{512};
};

} // namespace abd::plugin::cz101
