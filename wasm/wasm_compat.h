/**
 * wasm_compat.h — Pure C++20 / Emscripten compatibility header (zero JUCE).
 */
#pragma once

#ifdef __EMSCRIPTEN__

#include <emscripten/emscripten.h>

// Emscripten exposes _mm_getcsr but not _mm_setcsr. ABDShared DspCore.h uses
// the pair inside ScopedNoDenormals. WebAssembly has no MXCSR and does not
// flush denormals, so _mm_setcsr is a safe no-op.
#if defined(__SSE__) && !defined(ABD_WASM_MM_SETCSR_STUB)
static inline void abd_wasm_noop_setcsr(unsigned int) {}
#define _mm_setcsr(x) abd_wasm_noop_setcsr(x)
#define ABD_WASM_MM_SETCSR_STUB 1
#endif

#endif
