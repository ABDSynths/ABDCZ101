cmake_minimum_required(VERSION 3.22)
project(ABDCZ101_WASM VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# --- Rutas ---
# Este target NO compila ni un modulo de JUCE. Antes traia juce_core (con una
# copia parcheada de ThreadPriorities y wasm_link_stubs), juce_events,
# juce_data_structures, juce_audio_basics, juce_audio_formats y juce_dsp: 2,4 MB
# de los 4,0 MB del worklet. Ahora no hay JUCE_PATH ni JUCE_MODULES y el
# directorio de modulos no esta en los includes, asi que un #include <juce_...>
# que se cuele rompe el build en vez de arrastrar el modulo entero.
set(SRC_ROOT "${CMAKE_CURRENT_SOURCE_DIR}/../Source")

# --- Lista compartida single-source (anti-drift) con el build nativo ---
# DspSources.cmake define CZ101_DSP_SOURCES y CZ101_DSP_SOURCES_WASM; la
# diferencia (plugin/standalone/APVTS...) esta documentada alli.
include("${CMAKE_CURRENT_LIST_DIR}/../DspSources.cmake")

add_executable(cz101_dsp
    # --- CZ-101 (lista compartida single-source, anti-drift) ---
    # La diferencia WASM frente al nativo (plugin/standalone/APVTS, etc.) esta
    # documentada en DspSources.cmake — NO es drift.
    ${CZ101_DSP_SOURCES_WASM}

    # --- WASM Bridge (split into focused modules) ---
    ${SRC_ROOT}/Wasm/WasmBridge.cpp
    ${SRC_ROOT}/Wasm/WasmParamHandlers.cpp
    ${SRC_ROOT}/Wasm/WasmParamHandlersModArp.cpp
    ${SRC_ROOT}/Wasm/WasmParams.cpp
    ${SRC_ROOT}/Wasm/WasmPresets.cpp
    ${SRC_ROOT}/Wasm/WasmBank.cpp
    ${SRC_ROOT}/Wasm/WasmEnvelopes.cpp
    ${SRC_ROOT}/Wasm/WasmMacros.cpp
)

# --- Include directories ---
target_include_directories(cz101_dsp PRIVATE
    ${SRC_ROOT}
    ${SRC_ROOT}/Core
    ${SRC_ROOT}/DSP
    # ABDShared: cabeceras compartidas de la suite (SynthCore/EngineTypes.h,
    # SynthCore/MiniJsonParser.h, SynthCore/LinearSmoother.h,
    # DspEffects/ShelfFilter.h...). El DSP del CZ-101 las incluye por su nombre
    # de carpeta. Sin esta ruta el build WASM no las encuentra aunque esten en
    # el repo hermano.
    ${CMAKE_CURRENT_LIST_DIR}/../../ABDShared/Code
    ${SRC_ROOT}/DSP/Effects
    ${SRC_ROOT}/DSP/Envelopes
    ${SRC_ROOT}/DSP/Filters
    ${SRC_ROOT}/DSP/Modulation
    ${SRC_ROOT}/DSP/Oscillators
    ${SRC_ROOT}/State
    ${SRC_ROOT}/MIDI
    ${SRC_ROOT}/Wasm
)

# --- Compile definitions ---
target_compile_definitions(cz101_dsp PRIVATE
    NDEBUG
)

target_compile_options(cz101_dsp PRIVATE
    -Wno-zero-length-array
    # ABDSharedCode/LutDSP/LutEvaluatorSimd.h usa intrinsics SSE (__m128).
    # Receta Emscripten: -msimd128 activa WASM SIMD128 y los shims
    # system/include/compat (immintrin.h etc.) traducen los intrinsics SSE;
    # exigen __SSE__/__SSE2__ definidos, que emcc no pone por defecto.
    -msimd128
    "SHELL:-D__SSE__ -D__SSE2__"
    "SHELL:-include immintrin.h"
    "SHELL:-include ${CMAKE_CURRENT_SOURCE_DIR}/wasm_compat.h"
)

# --- Emscripten linker flags ---
set_target_properties(cz101_dsp PROPERTIES
    SUFFIX ".js"
    LINK_FLAGS "\
        -s WASM=1 \
        -s MODULARIZE=1 \
        -s EXPORT_ES6=1 \
        -s EXPORT_NAME=CZ101DSP \
        -s EXPORTED_FUNCTIONS=[\"_wasm_init\",\"_wasm_process\",\"_wasm_set_param\",\"_wasm_get_param\",\"_wasm_note_on\",\"_wasm_note_off\",\"_wasm_midi_message\",\"_wasm_load_sysex\",\"_wasm_save_sysex\",\"_wasm_load_preset\",\"_wasm_save_preset\",\"_wasm_get_preset_name\",\"_wasm_load_bank\",\"_wasm_save_bank\",\"_wasm_rename_preset\",\"_wasm_delete_preset\",\"_wasm_move_preset\",\"_wasm_get_current_preset_index\",\"_wasm_load_factory_bank\",\"_malloc\",\"_free\"] \
        -s EXPORTED_RUNTIME_METHODS=[\"ccall\",\"cwrap\",\"setValue\",\"getValue\",\"HEAPF32\",\"HEAPU8\"] \
        -s ALLOW_MEMORY_GROWTH=1 \
        -s INITIAL_MEMORY=33554432 \
        -s STACK_SIZE=1048576 \
        -s NO_EXIT_RUNTIME=1 \
        -s ENVIRONMENT=web,worker,node \
        -s SINGLE_FILE=1 \
        -s MALLOC=emmalloc \
        -s ASSERTIONS=0 \
        --strip-all \
        -O3 \
        --no-entry \
    "
)

# --- Output directory: directly into WebUI/wasm/ ---
set_target_properties(cz101_dsp PROPERTIES
    RUNTIME_OUTPUT_DIRECTORY "${CMAKE_CURRENT_SOURCE_DIR}/../WebUI/wasm"
)

message(STATUS "CZ-101 WASM build configured (sin modulos JUCE).")
message(STATUS "  Output: WebUI/wasm/cz101_dsp.js (SINGLE_FILE=1: el wasm va dentro)")
