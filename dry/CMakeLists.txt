cmake_minimum_required(VERSION 3.22)
project(ABDCZ101 VERSION 1.0.0 LANGUAGES C CXX)

if(MSVC)
    set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")
endif()

if(DEFINED ENV{ABDSHARED_CODE_DIR} AND NOT DEFINED ABDSHARED_CODE_DIR)
    set(ABDSHARED_CODE_DIR "$ENV{ABDSHARED_CODE_DIR}")
endif()
if(NOT DEFINED ABDSHARED_CODE_DIR)
    set(ABDSHARED_CODE_DIR "${CMAKE_CURRENT_LIST_DIR}/../../ABDShared/Code")
endif()
set(ABDSHARED_CODE_DIR "${ABDSHARED_CODE_DIR}" CACHE PATH "Path to ABDShared Code directory")

include("${ABDSHARED_CODE_DIR}/PluginWrapper/PluginWrapper.cmake")
abd_init_dry_project()
add_subdirectory("${ABDSHARED_CODE_DIR}" "${CMAKE_BINARY_DIR}/ABDShared_build")
include("${ABDSHARED_CODE_DIR}/PluginWrapper/SynthFactory.cmake")

set(CZ_ROOT "${CMAKE_CURRENT_LIST_DIR}/..")
include("${CZ_ROOT}/DspSources.cmake")

add_library(abdcz101_engine STATIC
    ${CZ101_CORE_PURE_SOURCES}
    "${CZ_ROOT}/Source/ABDCZ101PluginAdapter.cpp"
)
target_compile_definitions(abdcz101_engine PUBLIC ABDCZ101_MAX_VOICES=16 ABDCZ101_FX_PROFILE=1)
target_include_directories(abdcz101_engine PUBLIC "${CZ_ROOT}/Source" "${ABDSHARED_CODE_DIR}")
target_link_libraries(abdcz101_engine PUBLIC ABDShared::DspCore ABDShared::SynthCore ABDShared::DspEffects ABDShared::PluginWrapper)

abd_declare_synth_plugin_from_manifest(
    TARGET ABDCZ101
    ROOT_DIR "${CZ_ROOT}"
    ENGINE_LIB abdcz101_engine
    VERSION "1.0.0"
)

enable_testing()
abd_add_synth_tier1_gate(
    TARGET ABDCZ101_Tier1Gate
    PLUGIN_TARGET ABDCZ101
    ENGINE_LIB abdcz101_engine
    GOLDEN_FILE "${CZ_ROOT}/Tests/fixtures/golden_audio.json"
)
