// WebUI/src/engine/parts/cz101Worklet-init.js — initWasmModule del worklet (parte de cz101Worklet.js).
import CZ101DSP from '../../wasm/cz101_dsp.js';

export async function initWasmModule(worklet, sampleRate) {
  try {
    const wasmInstance = await CZ101DSP();
    wasmInstance._wasm_init(sampleRate);
    const bufferSize = 128 * 4;
    const outPtrL = wasmInstance._malloc(bufferSize);
    const outPtrR = wasmInstance._malloc(bufferSize);
    worklet.wasmInstance = wasmInstance;
    worklet.outPtrL = outPtrL;
    worklet.outPtrR = outPtrR;
    worklet.heapL = wasmInstance.HEAPF32.subarray(outPtrL / 4, (outPtrL / 4) + 128);
    worklet.heapR = wasmInstance.HEAPF32.subarray(outPtrR / 4, (outPtrR / 4) + 128);
    worklet.isReady = true;
    worklet.port.postMessage({ type: 'WASM_READY' });
  } catch (err) {
    console.error('Failed to init WASM in Worklet:', err);
  }
}
