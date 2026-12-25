// Polyfill performance.now() inside isolated AudioWorkletGlobalScope
if (typeof globalThis.performance === 'undefined') {
  globalThis.performance = { now: () => Date.now() };
}

// AudioWorkletProcessor para el motor CZ-101 (WASM). Cargado como módulo ES
// mediante audioWorklet.addModule('./src/engine/cz101Worklet.js', { type: 'module' });
// Vite resuelve y empaqueta las importaciones de las partes.
import { handleMessage } from './parts/cz101Worklet-message.js';
import { initWasmModule } from './parts/cz101Worklet-init.js';
import { processAudio } from './parts/cz101Worklet-process.js';

class CZ101AudioWorkletProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.wasmInstance = null;
    this.heapL = null;
    this.heapR = null;
    this.outPtrL = 0;
    this.outPtrR = 0;
    this.isReady = false;
    this.scopeBuffer = new Float32Array(256);
    this.scopeWritePos = 0;
    this.scopeBlockCount = 0;
    this.SCOPE_INTERVAL_BLOCKS = 14;
    this.port.onmessage = (event) => handleMessage(event, this);
  }

  allocateString(str) {
    const ptr = this.wasmInstance._malloc(str.length + 1);
    for (let i = 0; i < str.length; i++) this.wasmInstance.HEAPU8[ptr + i] = str.charCodeAt(i);
    this.wasmInstance.HEAPU8[ptr + str.length] = 0;
    return ptr;
  }

  async initWasmModule(sampleRate) {
    await initWasmModule(this, sampleRate);
  }

  process(inputs, outputs, parameters) {
    return processAudio(this, inputs, outputs);
  }
}

registerProcessor('cz101-audio-worklet', CZ101AudioWorkletProcessor);
