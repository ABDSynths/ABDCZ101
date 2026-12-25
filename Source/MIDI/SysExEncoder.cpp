#include "../State/EnvelopeSerializer.h"
#include "../State/ParameterIDs.h"
#include "SysExHelpers.h"
#include "SysExManager.h"
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>

using std::uint8_t;

namespace CZ101
{
namespace MIDI
{

using detail::encodeNibblePair;
using detail::mapNormalizedToCZRate;

std::vector<uint8_t> SysExManager::createPatchDump(const CZ101::State::Preset& preset, int opMode)
{
    std::vector<uint8_t> data;

    auto getParam = [&](const std::string& key, float def = 0.0f) {
        auto it = preset.parameters.find(key);
        if (it != preset.parameters.end()) return it->second;
        return def;
    };

    const uint8_t header[] = {0xF0, MANUF_ID_1, MANUF_ID_2, MANUF_ID_3, DEVICE_ID_BASE, FUNC_RECV, PROG_EDIT};
    data.insert(data.end(), header, header + sizeof(header));

    // Data Body PFLAG
    uint8_t pflag   = (uint8_t)getParam(ParameterIDs::lineSelect, 2.0f) & 0x03;
    float octaveVal = getParam(ParameterIDs::octave, 0.0f);
    if (octaveVal > 0.0f)
        pflag |= (1 << 2);
    else if (octaveVal < 0.0f)
        pflag |= (2 << 2);
    encodeNibblePair(pflag, data);

    float detune         = getParam(ParameterIDs::osc2Detune, 0.0f);
    uint8_t sign         = (detune < 0) ? 1 : 0;
    float absDetune      = std::abs(detune);
    int semitones        = (int)absDetune;
    float remainderCents = std::fmod(absDetune, 1.0f) * 100.0f;
    int fineUnits        = std::clamp((int)std::round((remainderCents / 100.0f) * 60.0f), 0, 60);

    uint8_t pdl = (uint8_t)(fineUnits + (fineUnits >= 16) + (fineUnits >= 31) + (fineUnits >= 46));
    uint8_t pdh = (uint8_t)std::clamp(semitones, 0, 48);

    encodeNibblePair(sign, data);
    encodeNibblePair(pdl, data);
    encodeNibblePair(pdh, data);

    // Vibrato
    uint8_t waveRaw = (uint8_t)getParam(ParameterIDs::lfoWaveform, 0.0f);
    uint8_t wave    = 0x08;
    if (waveRaw == 1)
        wave = 0x04;
    else if (waveRaw == 2)
        wave = 0x20;
    else if (waveRaw == 3)
        wave = 0x02;
    encodeNibblePair(wave, data);

    float delayRaw = getParam(ParameterIDs::lfoDelay, 0.0f);
    int delayVal   = std::clamp((int)(delayRaw / 2.0f * 99.0f), 0, 99);
    encodeNibblePair(delayVal, data);
    encodeNibblePair(0, data);
    encodeNibblePair(0, data);

    float normRate = getParam(ParameterIDs::lfoRate, 1.0f) / 20.0f;
    int rateVal    = mapNormalizedToCZRate(normRate);
    encodeNibblePair(rateVal, data);
    encodeNibblePair(0, data);
    encodeNibblePair(0, data);

    float depth  = getParam(ParameterIDs::lfoDepth, 0.0f);
    int depthVal = std::clamp((int)(depth * 99.0f), 0, 99);
    encodeNibblePair(depthVal, data);
    encodeNibblePair(0, data);
    encodeNibblePair(0, data);

    // Waveforms Line 1
    uint8_t wave1Raw = (uint8_t)getParam(ParameterIDs::osc1Waveform, 0.0f);
    uint8_t wave2Raw = (uint8_t)getParam(ParameterIDs::osc1Waveform2, 0.0f);
    uint8_t window1  = (uint8_t)getParam(ParameterIDs::osc1Window, 0.0f);

    uint8_t m1_main = wave1Raw & 0x07;
    uint8_t m2_main = wave2Raw > 0 ? ((wave2Raw - 1) & 0x07) : 0;
    bool wave2En    = (wave2Raw > 0);

    float lineModVal = getParam(ParameterIDs::lineMod, 0.0f);
    uint8_t mod      = 0;
    if (lineModVal == 1.0f)
        mod = 4;
    else if (lineModVal == 2.0f)
        mod = 3;
    else if (lineModVal == 3.0f)
        mod = 2;
    else if (lineModVal == 4.0f)
        mod = 6;
    else if (lineModVal == 5.0f)
        mod = 7;

    bool modSpecial = getParam(ParameterIDs::modSpecial, 0.0f) > 0.5f;

    uint8_t mfw1   = (m1_main << 5) | (wave2En ? 0x10 : 0x00) | (m2_main << 1) | ((window1 >> 2) & 0x01);
    uint8_t mfw1_2 = ((window1 & 0x03) << 6) | (mod << 3) | (modSpecial ? 0x04 : 0x00);

    encodeNibblePair(mfw1, data);
    encodeNibblePair(mfw1_2, data);

    // Key Follow Line 1
    static constexpr uint8_t kDcaKfValue[10] = {0x00, 0x08, 0x11, 0x1A, 0x24, 0x2F, 0x3A, 0x45, 0x52, 0x5F};
    static constexpr uint8_t kDcwKfValue[10] = {0x00, 0x1F, 0x2C, 0x39, 0x46, 0x53, 0x60, 0x6E, 0x92, 0xFF};
    uint8_t dcaKf1                           = std::min((uint8_t)getParam(ParameterIDs::line1KfDca, 0.0f), (uint8_t)9);
    uint8_t dcwKf1                           = std::min((uint8_t)getParam(ParameterIDs::line1KfDcw, 0.0f), (uint8_t)9);
    encodeNibblePair(dcaKf1, data);
    encodeNibblePair(kDcaKfValue[dcaKf1], data);
    encodeNibblePair(dcwKf1, data);
    encodeNibblePair(kDcwKfValue[dcwKf1], data);

    // Envelopes Line 1
    float vDca1   = getParam(ParameterIDs::line1VeloDca, 0.0f);
    float vDcw1   = getParam(ParameterIDs::line1VeloDcw, 0.0f);
    float vPitch1 = getParam(ParameterIDs::line1VeloPitch, 0.0f);
    State::EnvelopeSerializer::encodeToSysEx(preset.dcaEnv, data, State::EnvelopeSerializer::DCA, vDca1);
    State::EnvelopeSerializer::encodeToSysEx(preset.dcwEnv, data, State::EnvelopeSerializer::DCW, vDcw1);
    State::EnvelopeSerializer::encodeToSysEx(preset.pitchEnv, data, State::EnvelopeSerializer::PITCH, vPitch1);

    // Waveforms Line 2
    uint8_t o2w1Raw = (uint8_t)getParam(ParameterIDs::osc2Waveform, 0.0f);
    uint8_t o2w2Raw = (uint8_t)getParam(ParameterIDs::osc2Waveform2, 0.0f);
    uint8_t window2 = (uint8_t)getParam(ParameterIDs::osc2Window, 0.0f);

    uint8_t o2_m1_main = o2w1Raw & 0x07;
    uint8_t o2_m2_main = o2w2Raw > 0 ? ((o2w2Raw - 1) & 0x07) : 0;
    bool o2_wave2En    = (o2w2Raw > 0);

    uint8_t mfw2   = (o2_m1_main << 5) | (o2_wave2En ? 0x10 : 0x00) | (o2_m2_main << 1) | ((window2 >> 2) & 0x01);
    uint8_t mfw2_2 = ((window2 & 0x03) << 6);

    encodeNibblePair(mfw2, data);
    encodeNibblePair(mfw2_2, data);

    // Key Follow Line 2
    uint8_t dcaKf2 = std::min((uint8_t)getParam(ParameterIDs::line2KfDca, 0.0f), (uint8_t)9);
    uint8_t dcwKf2 = std::min((uint8_t)getParam(ParameterIDs::line2KfDcw, 0.0f), (uint8_t)9);
    encodeNibblePair(dcaKf2, data);
    encodeNibblePair(kDcaKfValue[dcaKf2], data);
    encodeNibblePair(dcwKf2, data);
    encodeNibblePair(kDcwKfValue[dcwKf2], data);

    // Envelopes Line 2
    float vDca2   = getParam(ParameterIDs::line2VeloDca, 0.0f);
    float vDcw2   = getParam(ParameterIDs::line2VeloDcw, 0.0f);
    float vPitch2 = getParam(ParameterIDs::line2VeloPitch, 0.0f);
    State::EnvelopeSerializer::encodeToSysEx(preset.dcaEnv2, data, State::EnvelopeSerializer::DCA, vDca2);
    State::EnvelopeSerializer::encodeToSysEx(preset.dcwEnv2, data, State::EnvelopeSerializer::DCW, vDcw2);
    State::EnvelopeSerializer::encodeToSysEx(preset.pitchEnv2, data, State::EnvelopeSerializer::PITCH, vPitch2);

    // CZ-1 / CZ-5000 Name Appending
    if (opMode >= 2)
    {
        std::string nameToEncode = preset.name;
        if (nameToEncode.length() > 16) nameToEncode = nameToEncode.substr(0, 16);
        while (nameToEncode.length() < 16) nameToEncode += ' ';

        for (int i = 0; i < 16; ++i)
        {
            encodeNibblePair((uint8_t)nameToEncode[i], data);
        }
    }

    // Checksum
    uint8_t sum = 0;
    for (size_t i = 7; i < data.size(); ++i)
    {
        sum += (uint8_t)data[i];
    }
    uint8_t checksum = (0 - sum) & 0x7F;
    data.push_back(checksum);
    data.push_back(0xF7);

    return data;
}

} // namespace MIDI
} // namespace CZ101
