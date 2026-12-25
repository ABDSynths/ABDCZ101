/*
 * SysExManager.cpp - CZ-101 SysEx Parser (AUTHENTIC DUAL LINE)
 */

#include "SysExManager.h"
#include "../State/EnvelopeSerializer.h"
#include "../State/ParameterIDs.h"
#include "SysExHelpers.h"
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <vector>

using std::uint8_t;

namespace CZ101
{
namespace MIDI
{

using detail::decodeNibblePair;
using detail::mapCZDepth;
using detail::mapCZRateToNormalized;

// Decodes one CZ-101/CZ-1 tone dump starting at `offset` into `preset`.
static bool decodeOnePatch(const uint8_t* msg, int& offset, int maxSize, CZ101::State::Preset& preset)
{
    const int startOffset = offset;

    // --- 1. PFLAG: Line Select & Octave ---
    uint8_t pflag                               = decodeNibblePair(msg, offset, maxSize);
    preset.parameters[ParameterIDs::lineSelect] = (float)(pflag & 0x03);
    uint8_t octaveRaw                           = (pflag >> 2) & 0x03;
    float octaveVal                             = 0.0f;
    if (octaveRaw == 1)
        octaveVal = 1.0f;
    else if (octaveRaw == 2)
        octaveVal = -1.0f;
    preset.parameters[ParameterIDs::octave] = octaveVal;

    // --- 2-4. Detune: PDS (sign), PDL (fine), PDH (semitones) ---
    uint8_t pds = decodeNibblePair(msg, offset, maxSize);
    uint8_t pdl = decodeNibblePair(msg, offset, maxSize);
    uint8_t pdh = decodeNibblePair(msg, offset, maxSize);

    int fineUnits   = pdl - (pdl / 16);
    float fineCents = ((float)fineUnits / 60.0f) * 100.0f;
    float detune    = ((float)pdh * 100.0f) + fineCents;
    if ((pds & 0x01)) detune = -detune;
    preset.parameters[ParameterIDs::osc2Detune] = detune / 100.0f;

    // --- 5. PVK: Vibrato Wave ---
    uint8_t pvk   = decodeNibblePair(msg, offset, maxSize);
    float lfoWave = 0.0f;
    if (pvk == 0x08)
        lfoWave = 0.0f;
    else if (pvk == 0x04)
        lfoWave = 1.0f;
    else if (pvk == 0x20)
        lfoWave = 2.0f;
    else if (pvk == 0x02)
        lfoWave = 3.0f;
    preset.parameters[ParameterIDs::lfoWaveform] = lfoWave;

    // --- 6. Vibrato Delay (3 bytes, use MSB only) ---
    uint8_t pvd1 = decodeNibblePair(msg, offset, maxSize);
    decodeNibblePair(msg, offset, maxSize);
    decodeNibblePair(msg, offset, maxSize);
    preset.parameters[ParameterIDs::lfoDelay] = ((float)std::min(pvd1, (uint8_t)99) / 99.0f) * 2.0f;

    // --- 7. Vibrato Rate (3 bytes, use MSB only) ---
    uint8_t rv1 = decodeNibblePair(msg, offset, maxSize);
    decodeNibblePair(msg, offset, maxSize);
    decodeNibblePair(msg, offset, maxSize);
    preset.parameters[ParameterIDs::lfoRate] = mapCZRateToNormalized(rv1) * 20.0f;

    // --- 8. Vibrato Depth (3 bytes, use MSB only) ---
    uint8_t dv1 = decodeNibblePair(msg, offset, maxSize);
    decodeNibblePair(msg, offset, maxSize);
    decodeNibblePair(msg, offset, maxSize);
    preset.parameters[ParameterIDs::lfoDepth] = mapCZDepth(dv1);

    // --- 9. MFW: DCO1 Waveforms + Window + Modulation ---
    uint8_t mfw1    = decodeNibblePair(msg, offset, maxSize);
    uint8_t mfw1_2  = decodeNibblePair(msg, offset, maxSize);
    bool wave2En    = (mfw1 & 0x10) != 0;
    float wave1     = (float)((mfw1 >> 5) & 0x07);
    float wave2     = wave2En ? ((float)((mfw1 >> 1) & 0x07) + 1.0f) : 0.0f;
    float window1   = (float)(((mfw1 & 0x01) << 2) | ((mfw1_2 >> 6) & 0x03));
    uint8_t mod     = (mfw1_2 >> 3) & 0x07;
    bool modSpecial = (mfw1_2 & 0x04) != 0;

    preset.parameters[ParameterIDs::osc1Waveform]  = wave1;
    preset.parameters[ParameterIDs::osc1Window]    = window1;
    preset.parameters[ParameterIDs::osc1Waveform2] = wave2;

    float parsedMod = 0.0f;
    if (mod == 4 || mod == 5)
        parsedMod = 1.0f;
    else if (mod == 3)
        parsedMod = 2.0f;
    else if (mod == 2)
        parsedMod = 3.0f;
    else if (mod == 6)
        parsedMod = 4.0f;
    else if (mod == 7)
        parsedMod = 5.0f;

    preset.parameters[ParameterIDs::lineMod]    = parsedMod;
    preset.parameters[ParameterIDs::modSpecial] = modSpecial ? 1.0f : 0.0f;

    // --- 10. Key Follow Line 1 ---
    uint8_t dcaKfMode1 = decodeNibblePair(msg, offset, maxSize);
    decodeNibblePair(msg, offset, maxSize);
    uint8_t dcwKfMode1 = decodeNibblePair(msg, offset, maxSize);
    decodeNibblePair(msg, offset, maxSize);
    preset.parameters[ParameterIDs::line1KfDca] = (float)dcaKfMode1;
    preset.parameters[ParameterIDs::line1KfDcw] = (float)dcwKfMode1;

    // --- 11-13. Envelopes DCA1, DCW1, PITCH1 ---
    float vDca1 = 0, vDcw1 = 0, vPitch1 = 0;
    State::EnvelopeSerializer::decodeFromSysEx(msg, offset, maxSize, preset.dcaEnv, State::EnvelopeSerializer::DCA, vDca1);
    State::EnvelopeSerializer::decodeFromSysEx(msg, offset, maxSize, preset.dcwEnv, State::EnvelopeSerializer::DCW, vDcw1);
    State::EnvelopeSerializer::decodeFromSysEx(msg, offset, maxSize, preset.pitchEnv, State::EnvelopeSerializer::PITCH, vPitch1);

    preset.parameters[ParameterIDs::line1VeloDca]   = vDca1;
    preset.parameters[ParameterIDs::line1VeloDcw]   = vDcw1;
    preset.parameters[ParameterIDs::line1VeloPitch] = vPitch1;

    // --- 14. SFW: DCO2 Waveforms + Window ---
    uint8_t mfw2   = decodeNibblePair(msg, offset, maxSize);
    uint8_t mfw2_2 = decodeNibblePair(msg, offset, maxSize);
    bool wave2En2  = (mfw2 & 0x10) != 0;
    float wave1_2  = (float)((mfw2 >> 5) & 0x07);
    float wave2_2  = wave2En2 ? ((float)((mfw2 >> 1) & 0x07) + 1.0f) : 0.0f;
    float window2  = (float)(((mfw2 & 0x01) << 2) | ((mfw2_2 >> 6) & 0x03));

    preset.parameters[ParameterIDs::osc2Waveform]  = wave1_2;
    preset.parameters[ParameterIDs::osc2Window]    = window2;
    preset.parameters[ParameterIDs::osc2Waveform2] = wave2_2;

    // --- 15. Key Follow Line 2 ---
    uint8_t dcaKfMode2 = decodeNibblePair(msg, offset, maxSize);
    decodeNibblePair(msg, offset, maxSize);
    uint8_t dcwKfMode2 = decodeNibblePair(msg, offset, maxSize);
    decodeNibblePair(msg, offset, maxSize);
    preset.parameters[ParameterIDs::line2KfDca] = (float)dcaKfMode2;
    preset.parameters[ParameterIDs::line2KfDcw] = (float)dcwKfMode2;

    // --- 16-18. Envelopes DCA2, DCW2, PITCH2 ---
    float vDca2 = 0, vDcw2 = 0, vPitch2 = 0;
    State::EnvelopeSerializer::decodeFromSysEx(msg, offset, maxSize, preset.dcaEnv2, State::EnvelopeSerializer::DCA, vDca2);
    State::EnvelopeSerializer::decodeFromSysEx(msg, offset, maxSize, preset.dcwEnv2, State::EnvelopeSerializer::DCW, vDcw2);
    State::EnvelopeSerializer::decodeFromSysEx(msg, offset, maxSize, preset.pitchEnv2, State::EnvelopeSerializer::PITCH, vPitch2);

    preset.parameters[ParameterIDs::line2VeloDca]   = vDca2;
    preset.parameters[ParameterIDs::line2VeloDcw]   = vDcw2;
    preset.parameters[ParameterIDs::line2VeloPitch] = vPitch2;

    // --- 19. Optional CZ-1 patch name (32 nibbles = 16 ASCII chars) ---
    if (offset + 32 <= maxSize && msg[offset] != 0xF7)
    {
        std::string parsedName;
        for (int i = 0; i < 16; ++i)
        {
            uint8_t ch = decodeNibblePair(msg, offset, maxSize);
            if (ch >= 32 && ch <= 126) parsedName += (char)ch;
        }
        parsedName.erase(parsedName.find_last_not_of(" \n\r\t") + 1);
        if (!parsedName.empty())
        {
            preset.name = parsedName;
        }
    }

    return offset > startOffset;
}

void SysExManager::handleSysEx(const void* data, int size, const std::string& patchName)
{
    if (memoryProtected || !programChangeEnabled) return;

    const auto* incoming = static_cast<const uint8_t*>(data);
    fragmentBuffer.insert(fragmentBuffer.end(), incoming, incoming + std::max(size, 0));

    while (!fragmentBuffer.empty())
    {
        const uint8_t* bytes = fragmentBuffer.data();
        const int totalSize  = (int)fragmentBuffer.size();

        int startPos = -1;
        for (int i = 0; i < totalSize; ++i)
            if (bytes[i] == 0xF0)
            {
                startPos = i;
                break;
            }

        if (startPos == -1)
        {
            fragmentBuffer.clear();
            break;
        }
        if (startPos > 0)
        {
            fragmentBuffer.erase(fragmentBuffer.begin(), fragmentBuffer.begin() + startPos);
            continue;
        }

        if (totalSize >= 9 &&
            bytes[0] == 0xF0 && bytes[1] == 0x44 && bytes[2] == 0x00 && bytes[3] == 0x00 &&
            (bytes[4] & 0xF0) == 0x70 && bytes[5] == 0x10 && bytes[7] == 0x70 && bytes[8] == 0x31)
        {
            uint8_t slotId = bytes[6];
            if (onDumpRequested) onDumpRequested(slotId);
            fragmentBuffer.erase(fragmentBuffer.begin(), fragmentBuffer.begin() + 9);
            continue;
        }

        int endPos = -1;
        for (int i = 1; i < totalSize; ++i)
        {
            if (bytes[i] == 0xF7)
            {
                endPos = i;
                break;
            }
            if (bytes[i] == 0xF0 && i > 0) break;
        }

        if (endPos == -1)
        {
            if (totalSize > 10000)
            {
                std::fprintf(stderr, "SysEx fragment too large (>10KB), discarding buffer to prevent overflow\n");
                fragmentBuffer.clear();
            }
            break;
        }

        int msgSize        = endPos + 1;
        const uint8_t* msg = bytes;

        if (msgSize < 10 || msg[1] != 0x44)
        {
            fragmentBuffer.erase(fragmentBuffer.begin(), fragmentBuffer.begin() + msgSize);
            continue;
        }

        uint16_t sum = 0;
        for (int i = 7; i < msgSize - 2; ++i) sum += msg[i];
        uint8_t checksum = (uint8_t)((0 - sum) & 0x7F);
#if DEBUG
        if (checksum != msg[msgSize - 2] && msg[msgSize - 2] != 0)
        {
            std::fprintf(stderr, "SysEx Checksum Error: Expected %02X got %02X\n", msg[msgSize - 2], checksum);
        }
#endif
        (void)checksum;

        int offset     = 7;
        int patchCount = 0;

        while (offset + PAYLOAD_CZ101 < msgSize)
        {
            CZ101::State::Preset preset;
            preset.name = patchName;
            if (patchCount > 0) preset.name += " " + std::to_string(patchCount);

            if (!decodeOnePatch(msg, offset, msgSize, preset)) break;

            if (onPresetParsed) onPresetParsed(preset);
            patchCount++;
        }

        fragmentBuffer.erase(fragmentBuffer.begin(), fragmentBuffer.begin() + msgSize);
    }
}

bool SysExManager::decodePatch(const uint8_t* msg, CZ101::State::Preset& preset)
{
    int msgSize = 264;
    int offset  = 7;
    return decodeOnePatch(msg, offset, msgSize, preset);
}

} // namespace MIDI
} // namespace CZ101
