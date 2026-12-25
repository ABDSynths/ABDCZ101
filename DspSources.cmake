# ============================================================================
# ABDCZ101 - Listas compartidas de fuentes (single-source, 100% C++20 sin JUCE)
#
# Consumidas por DOS builds:
#   - dry/CMakeLists.txt (plugin nativo CHOC: CZ101_CORE_PURE_SOURCES)
#   - wasm/CMakeLists.txt (build WebAssembly: CZ101_DSP_SOURCES_WASM)
#
# NOTA: al procesar este fichero, CMAKE_CURRENT_LIST_DIR apunta al directorio
# que lo contiene (la raiz del proyecto), sea quien sea el consumidor.
# ============================================================================

set(CZ101_DSP_SOURCES_WASM
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/Voice.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/VoiceEnvelopes.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/VoiceSnapshot.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/VoiceModulation.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/VoiceRender.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/VoiceManager.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/VoiceManagerParams.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Effects/Chorus.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Effects/DriveEffect.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Effects/EffectsChain.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Effects/Reverb.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Effects/StereoChorus.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Envelopes/ADSREnvelope.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Envelopes/MultiStageEnv.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Filters/ResonantFilter.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Modulation/LFO.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Oscillators/PhaseDistOsc.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Oscillators/WaveShaper.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Oscillators/WaveTable.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/MIDI/MIDIProcessor.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/MIDI/SysExEncoder.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/MIDI/SysExManager.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/State/EnvelopeSerializer.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/State/ParameterRegistry.gen.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/State/Presets/factory_data_bank_1.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/State/Presets/factory_data_bank_2.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/State/Presets/factory_data_bank_3.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/State/Presets/factory_data_bank_cz101.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/State/Presets/factory_names.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Wasm/WasmBank.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Wasm/WasmBridge.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Wasm/WasmEnvelopes.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Wasm/WasmMacros.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Wasm/WasmParamHandlers.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Wasm/WasmParamHandlersModArp.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Wasm/WasmParams.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Wasm/WasmPresets.cpp"
)

# Subconjunto 100% C++20 puro (0 dependencias JUCE) para target abdcz101_core_pure
set(CZ101_CORE_PURE_SOURCES
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/Voice.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/VoiceEnvelopes.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/VoiceSnapshot.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/VoiceModulation.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/VoiceRender.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/VoiceManager.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/VoiceManagerParams.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/Core/SynthEngineCore.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Effects/Chorus.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Effects/DriveEffect.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Effects/EffectsChain.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Effects/Reverb.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Effects/StereoChorus.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Envelopes/ADSREnvelope.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Envelopes/MultiStageEnv.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Filters/ResonantFilter.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Modulation/LFO.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Oscillators/PhaseDistOsc.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Oscillators/WaveShaper.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/DSP/Oscillators/WaveTable.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/MIDI/MIDIProcessor.cpp"
    "${CMAKE_CURRENT_LIST_DIR}/Source/State/ParameterRegistry.gen.cpp"
)
