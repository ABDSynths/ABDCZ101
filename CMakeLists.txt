cmake_minimum_required(VERSION 3.22)

# Aqui estaba la build de JUCE (juce_add_plugin, FetchContent 8.0.4, tests de
# JUCE). Se retiro. Este fichero solo apunta a la build CHOC de dry/:
# dry/CMakeLists.txt declara el proyecto, enlaza ABDShared y emite CLAP, VST3,
# VST2 y Standalone. No queda ninguna ruta ni dependencia de JUCE.
#
# build.bat configura dry/ directamente. Este fichero existe para que
# "cmake -S . -B build" haga lo mismo que "cmake -S dry -B build".
add_subdirectory("${CMAKE_CURRENT_SOURCE_DIR}/dry" "${CMAKE_BINARY_DIR}/dry")

add_executable(ABDCZ101_DrySmoke
    "${CMAKE_CURRENT_LIST_DIR}/Tests/ABDCZ101_DrySmoke.cpp"
)
target_link_libraries(ABDCZ101_DrySmoke PRIVATE abdcz101_engine)
enable_testing()
add_test(NAME ABDCZ101_DrySmoke COMMAND ABDCZ101_DrySmoke)
