# ============================================================================
# ABDCZ101 - Tests C++20 puros (100% sin JUCE)
# ============================================================================
cmake_minimum_required(VERSION 3.22)
project(ABDCZ101_Tests VERSION 1.0.0 LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

set(CZ_ROOT "${CMAKE_CURRENT_LIST_DIR}/..")

# --- ABDShared ----------------------------------------------------------
if(NOT EXISTS "${CZ_ROOT}/../ABDShared/Code/CMakeLists.txt")
    message(FATAL_ERROR "No existe ${CZ_ROOT}/../ABDShared/Code/CMakeLists.txt")
endif()
set(ABDSHARED_BUILD_AUTOUPDATER OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_SYNTHCORE_TESTS OFF CACHE BOOL "" FORCE)
set(ABDSHARED_BUILD_DSPEFFECTS_TESTS OFF CACHE BOOL "" FORCE)
add_subdirectory("${CZ_ROOT}/../ABDShared/Code" "${CMAKE_BINARY_DIR}/ABDShared_build")

enable_testing()

# ============================================================================
# Cz101ParamsTests - mapeo wire <-> dominio de los parametros CZ
# ============================================================================
add_executable(Cz101ParamsTests
    ${CZ_ROOT}/Tests/Cz101ParamsTests.cpp
    ${CZ_ROOT}/../ABDShared/Code/DspCore/DspCz101Filter.cpp)
target_include_directories(Cz101ParamsTests PRIVATE
    ${CZ_ROOT}/../ABDShared/Code
    ${CZ_ROOT}/Source)
target_link_libraries(Cz101ParamsTests PRIVATE ABDShared::DspCore)
set_target_properties(Cz101ParamsTests PROPERTIES CXX_STANDARD 20)
message(STATUS "Tests: target Cz101ParamsTests")

add_test(NAME Cz101Params COMMAND Cz101ParamsTests)
