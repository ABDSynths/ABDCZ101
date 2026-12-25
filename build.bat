@echo off
setlocal

rem ============================================================================
rem          ABDCZ101 - Compilacion Release (CHOC, sin JUCE)
rem
rem  La build sale de dry\CMakeLists.txt: motor C++20 puro + PluginWrapper de
rem  ABDShared, que emite CLAP, VST3, VST2 y Standalone. Aqui no hay ninguna
rem  ruta ni dependencia de JUCE.
rem
rem  El directorio de build lleva el numero del toolset de MSVC que usa hoy la
rem  suite (14.52). El generador y la plataforma se pasan a mano: asi CMake
rem  genera un cache nuevo y no reutiliza uno viejo con MSVC 14.51 en x86.
rem ============================================================================

set "ROOT=%~dp0"
set "SRC_DIR=%ROOT%dry"
set "BUILD_DIR=%ROOT%build-dry"
set "GENERATOR=Visual Studio 18 2026"

echo =======================================================
echo          ABDCZ101 - Compilacion Release (CHOC)
echo          fuente : %SRC_DIR%
echo          build  : %BUILD_DIR%
echo          toolset: MSVC 14.52 (Visual Studio 18, x64)
echo =======================================================

:paso_1
echo [1/5] Generando registros y contratos...
if not exist "%ROOT%Scripts\registry_generator.js" goto paso_2
node "%ROOT%Scripts\registry_generator.js"
if errorlevel 1 goto error_exit

:paso_2
echo [2/5] Empaquetando WebUI...
if not exist "%ROOT%Scripts\build_webui.js" goto paso_3
node "%ROOT%Scripts\build_webui.js"
if errorlevel 1 goto error_exit

:paso_3
echo [3/5] Configurando CMake (dry, sin JUCE) en %BUILD_DIR%...
if not exist "%SRC_DIR%\CMakeLists.txt" goto error_src
cmake -S "%SRC_DIR%" -B "%BUILD_DIR%" -G "%GENERATOR%" -A x64
if not errorlevel 1 goto paso_4

echo [WARNING] Fallo en CMake. Limpiando cache y reintentando...
if exist "%BUILD_DIR%\CMakeCache.txt" del /q "%BUILD_DIR%\CMakeCache.txt"
if exist "%BUILD_DIR%\CMakeFiles" rmdir /s /q "%BUILD_DIR%\CMakeFiles"
cmake -S "%SRC_DIR%" -B "%BUILD_DIR%" -G "%GENERATOR%" -A x64
if errorlevel 1 goto error_exit

:paso_4
echo [4/5] Compilando Release (CLAP, VST3, VST2 y Standalone)...
taskkill /f /im ABDCZ101.exe >nul 2>&1
rem PLUGIN_ONLY=1 compila solo el VST3.
if "%PLUGIN_ONLY%"=="1" goto paso_4_vst3
cmake --build "%BUILD_DIR%" --config Release --parallel
if errorlevel 1 goto error_exit
goto paso_4_check

:paso_4_vst3
echo [4/5] Solo el VST3 (PLUGIN_ONLY=1)...
cmake --build "%BUILD_DIR%" --config Release --target ABDCZ101_VST3 --parallel
if errorlevel 1 goto error_exit

:paso_4_check
if not exist "%BUILD_DIR%\Release\ABDCZ101.clap" goto error_out
if not exist "%BUILD_DIR%\Release\ABDCZ101.vst3" goto error_out

:paso_5
echo [5/5] Compilando modulo WebAssembly WASM...
if defined SKIP_WASM goto final_ok
if not exist "%~dp0wasm\build_wasm.bat" goto final_ok
rem Ruta completa: con NoDefaultCurrentDirectoryInExePath=1, un nombre suelto
rem como build_wasm.bat no se encuentra aunque este en el directorio actual.
call "%~dp0wasm\build_wasm.bat"
if errorlevel 1 goto error_exit

rem Los tests C++ (SysEx, SysExRoundTrip, GoldenMaster, SnapshotDSP,
rem Cz101Params) necesitan JUCE, y este build es CHOC sin JUCE: viven en una
rem entrada de CMake aparte, Tests\CMakeLists.txt. WITH_TESTS=1 los compila y
rem ejecuta al final; sin la bandera no se tocan.
:paso_tests
if not "%WITH_TESTS%"=="1" goto final_ok
echo [tests] Compilando y ejecutando los tests (entrada aparte, con JUCE)...
call "%~dp0Tests\build_tests.bat"
if errorlevel 1 goto error_exit

:final_ok
echo =======================================================
echo  [EXITO] Compilacion de ABDCZ101 completada con exito!
echo  CLAP: %BUILD_DIR%\Release\ABDCZ101.clap
echo  VST3: %BUILD_DIR%\Release\ABDCZ101.vst3
echo  VST2: %BUILD_DIR%\Release\ABDCZ101.dll
echo  Standalone: %BUILD_DIR%\Release\ABDCZ101.exe
echo  Tests:      Tests\build_tests.bat (entrada aparte, con JUCE)
echo =======================================================
if not "%NO_PAUSE%"=="1" pause
exit /b 0

:error_src
echo.
echo =======================================================
echo  [ERROR] No existe %SRC_DIR%\CMakeLists.txt
echo =======================================================
if not "%NO_PAUSE%"=="1" pause
exit /b 1

:error_out
echo.
echo =======================================================
echo  [ERROR] No se generaron los plugins en %BUILD_DIR%\Release
echo =======================================================
if not "%NO_PAUSE%"=="1" pause
exit /b 1

:error_exit
echo.
echo =======================================================
echo  [ERROR] La compilacion se detuvo con errores.
echo =======================================================
if not "%NO_PAUSE%"=="1" pause
exit /b 1
