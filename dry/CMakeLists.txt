cmake_minimum_required(VERSION 3.22)

if(APPLE AND NOT DEFINED CMAKE_OSX_ARCHITECTURES)
    set(CMAKE_OSX_ARCHITECTURES "x86_64;arm64" CACHE STRING "Build Universal Binary for macOS" FORCE)
endif()

project(ABDCZ101 VERSION 1.0.0 LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

if(MSVC)
    set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")
endif()

# 1. ABDShared (100% JUCE-free modules + PluginWrapper)
set(ABDSHARED_BUILD_AUTOUPDATER OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_HARDWAREDRIVERS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_BANKMANAGER OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_AUDIOCOMPARATOR OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_PLUGINWRAPPER ON CACHE BOOL "" FORCE)

add_subdirectory("${CMAKE_CURRENT_LIST_DIR}/../../ABDShared/Code" "${CMAKE_BINARY_DIR}/ABDShared_build")

# 2. ABDCZ101 Pure C++20 Core + PluginAdapter
set(CZ_ROOT "${CMAKE_CURRENT_LIST_DIR}/..")
include("${CZ_ROOT}/DspSources.cmake")

add_library(abdcz101_engine STATIC
    ${CZ101_CORE_PURE_SOURCES}
    "${CZ_ROOT}/Source/ABDCZ101PluginAdapter.cpp"
)

target_compile_definitions(abdcz101_engine PUBLIC
    ABDCZ101_MAX_VOICES=16
    ABDCZ101_FX_PROFILE=1
)

target_include_directories(abdcz101_engine PUBLIC
    "${CZ_ROOT}/Source"
    "${CMAKE_CURRENT_LIST_DIR}/../../ABDShared/Code"
)

target_link_libraries(abdcz101_engine PUBLIC
    ABDShared::DspCore
    ABDShared::SynthCore
    ABDShared::DspEffects
    ABDShared::PluginWrapper
)

# 3. Emit CLAP, VST3, VST2, AUv2 (macOS), and Standalone
abd_add_synth_plugin(
    TARGET ABDCZ101
    OUTPUT_NAME "ABDCZ101"
    ENGINE_LIB abdcz101_engine
    WEBUI_DIST_DIR "${CZ_ROOT}/WebUI/dist"
    WEBUI_SOURCE_DIR "${CZ_ROOT}/WebUI"
    BUNDLE_IDENTIFIER "com.abdsynths.abdcz101"
    BUNDLE_VERSION "1.0.0"
    VST3_TUID "41424453435A31300000000000000006"
    AU_MANUFACTURER_NAME "ABD Synths"
    AU_MANUFACTURER_CODE "ABDS"
    AU_SUBTYPE_CODE "CZ10"
)

set(CZ_ROM_BANK_SIDECAR "${CZ_ROOT}/Roland_D50.abdbank")
if(NOT EXISTS "${CZ_ROM_BANK_SIDECAR}")
    set(CZ_ROM_BANK_SIDECAR "${CZ_ROOT}/Tests/fixtures/Roland_D50.abdbank")
endif()
if(EXISTS "${CZ_ROM_BANK_SIDECAR}")
    foreach(_tgt IN ITEMS ABDCZ101_Standalone ABDCZ101_VST3 ABDCZ101_CLAP)
        if(TARGET ${_tgt})
            add_custom_command(TARGET ${_tgt} POST_BUILD
                COMMAND ${CMAKE_COMMAND} -E make_directory "$<TARGET_FILE_DIR:${_tgt}>/FactoryBanks/ABCZ101"
                COMMAND ${CMAKE_COMMAND} -E copy_if_different "${CZ_ROM_BANK_SIDECAR}" "$<TARGET_FILE_DIR:${_tgt}>/FactoryBanks/ABCZ101/Roland_D50.abdbank"
                COMMENT "Staging Roland_D50.abdbank sidecar seed next to ${_tgt}"
            )
        endif()
    endforeach()
endif()

if(WIN32 AND TARGET ABDCZ101_Standalone AND EXISTS "${CZ_ROOT}/Assets/icons/abdcz101.rc")
    target_sources(ABDCZ101_Standalone PRIVATE "${CZ_ROOT}/Assets/icons/abdcz101.rc")
endif()
