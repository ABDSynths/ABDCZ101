@echo off
setlocal

rem ============================================================================
rem  ABDCZ101 - Tests C++ (SysEx, SysExRoundTrip, GoldenMaster, SnapshotDSP,
rem  Cz101Params). Entrada de CMake aparte: Tests\CMakeLists.txt.
rem
rem  Por que aparte: estos tests necesitan JUCE. El build del plugin
rem  (build.bat) es CHOC y no lleva JUCE. Aqui no se toca ese build.
rem
rem  JUCE se resuelve sin rutas fijas: JUCE_DIR / JUCE_PATH del entorno, o el
rem  repo hermano ABDJUNiO601\JUCE, o FetchContent del pin 8.0.4.
rem ============================================================================

set "ROOT=%~dp0.."
set "BUILD_DIR=%ROOT%\build-tests"
set "GENERATOR=Visual Studio 18 2026"

if not exist "%ROOT%\WebUI\dist\index.html" (
    echo [1/3] Empaquetando WebUI...
    node "%ROOT%\Scripts\build_webui.js"
    if errorlevel 1 goto error_exit
)

echo [2/3] Configurando CMake de tests en %BUILD_DIR%...
rem %~dp0 acaba en \ y dentro de comillas escaparia la que cierra: se usa %~dp0.
cmake -S "%~dp0." -B "%BUILD_DIR%" -G "%GENERATOR%" -A x64
if errorlevel 1 goto error_exit

echo [3/3] Compilando y ejecutando los tests...
cmake --build "%BUILD_DIR%" --config Release --parallel
if errorlevel 1 goto error_exit

ctest --test-dir "%BUILD_DIR%" -C Release --output-on-failure
if errorlevel 1 goto tests_failed

echo ========================================================
echo  [EXITO] Tests CZ-101 en verde.
echo ========================================================
if not "%NO_PAUSE%"=="1" pause
exit /b 0

:tests_failed
echo ========================================================
echo  [ERROR] Alguna prueba ha fallado.
echo ========================================================
if not "%NO_PAUSE%"=="1" pause
exit /b 1

:error_exit
echo ========================================================
echo  [ERROR] Fallo la configuracion o la compilacion.
echo ========================================================
if not "%NO_PAUSE%"=="1" pause
exit /b 1
