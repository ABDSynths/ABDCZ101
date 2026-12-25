@echo off
setlocal
echo ========================================
echo  ABDCZ101 WASM Build
echo ========================================
cd /d "%~dp0\.."

rem ------------------------------------------------------------------
rem  Emscripten detection (misma regla que JUCE: sin rutas de una maquina)
rem
rem  Orden de busqueda:
rem    1. EMSDK_ROOT, EMSDK o EMSDK_PATH en el entorno
rem    2. emsdk junto a la carpeta de la suite: ..\..\emsdk
rem    3. emsdk al lado de la carpeta de la suite: ..\..\..\emsdk
rem  Todo relativo al script o a variables. No hay letras de disco escritas.
rem
rem  JUCE ya no se busca: el worklet no compila ni un modulo de JUCE.
rem ------------------------------------------------------------------

rem Quita comillas si la variable viene con ellas (EMSDK_ROOT="D:\emsdk").
if defined EMSDK_ROOT set EMSDK_ROOT=%EMSDK_ROOT:"=%
if defined EMSDK set EMSDK=%EMSDK:"=%
if defined EMSDK_PATH set EMSDK_PATH=%EMSDK_PATH:"=%

if defined EMSDK_ROOT if exist "%EMSDK_ROOT%\upstream\emscripten\emcc.exe" goto check_emsdk
if defined EMSDK if exist "%EMSDK%\upstream\emscripten\emcc.exe" set "EMSDK_ROOT=%EMSDK%" & goto check_emsdk
if defined EMSDK_PATH if exist "%EMSDK_PATH%\upstream\emscripten\emcc.exe" set "EMSDK_ROOT=%EMSDK_PATH%" & goto check_emsdk

rem Sin %VAR% dentro de un bloque ( ): cmd lo expandiria antes del set.
set "EMSDK_ROOT=%~dp0..\..\emsdk"
if exist "%EMSDK_ROOT%\upstream\emscripten\emcc.exe" goto check_emsdk

set "EMSDK_ROOT=%~dp0..\..\..\emsdk"
if exist "%EMSDK_ROOT%\upstream\emscripten\emcc.exe" goto check_emsdk

echo ERROR: no se encontro Emscripten (emcc.exe).
echo Define EMSDK_ROOT con la raiz de tu emsdk, por ejemplo:
echo     set EMSDK_ROOT=D:\ruta\a\emsdk
echo O deja la carpeta emsdk al lado de la de la suite.
exit /b 1

:check_emsdk
set "EMSCRIPTEN=%EMSDK_ROOT%\upstream\emscripten"
if not exist "%EMSCRIPTEN%\emcc.exe" (
    echo ERROR: Emscripten not found at %EMSCRIPTEN%
    echo Set EMSDK_ROOT with the root of your emsdk install.
    exit /b 1
)
echo EMSDK: %EMSDK_ROOT%

if exist "%EMSDK_ROOT%\emsdk_env.bat" (
    call "%EMSDK_ROOT%\emsdk_env.bat" >nul 2>&1
)
set "EMSDK=%EMSDK_ROOT%"
set "PATH=%EMSCRIPTEN%;%EMSDK_ROOT%;%PATH%"

rem ------------------------------------------------------------------
rem  Limpieza del shim antiguo
rem
rem  Antes se copiaba aqui juce_core desde el JUCE del repo hermano y se
rem  parcheaba una cabecera de prioridades de hilo. El worklet ya no usa JUCE,
rem  asi que esa copia sobra: si quedo de un build viejo, se borra para que no
rem  entre por sorpresa en los includes.
rem ------------------------------------------------------------------
if exist "wasm\juce_shim\juce_core" (
    echo Borrando la copia vieja de juce_core del shim...
    rmdir /s /q "wasm\juce_shim\juce_core"
)

if not exist "wasm\build" mkdir wasm\build
if exist "wasm\build\CMakeCache.txt" del /q "wasm\build\CMakeCache.txt"
if exist "wasm\build\CMakeFiles" rmdir /s /q "wasm\build\CMakeFiles"

echo Configuring CMake with Emscripten...
set "NINJA_PATH=%EMSCRIPTEN%\ninja.exe"
call emcmake cmake -S wasm -B wasm\build -DCMAKE_BUILD_TYPE=Release -DCMAKE_MAKE_PROGRAM="%NINJA_PATH%" -G Ninja
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: CMake configuration failed!
    exit /b 1
)

echo Building WASM module...
cmake --build wasm\build
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Build failed!
    exit /b 1
)

echo ========================================
echo  Build complete!
echo  Output: WebUI\wasm\cz101_dsp.js (SINGLE_FILE=1: el wasm va dentro)
echo ========================================
