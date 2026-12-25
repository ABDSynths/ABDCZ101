// WebUI/src/engine/parts/cz101Worklet-process.js — process del worklet (parte de cz101Worklet.js).
import { pushScopeSamples } from '../../contracts/scopeRing.js';

export function processAudio(worklet, inputs, outputs) {
  if (!worklet.isReady) return true;
  const output = outputs[0];
  if (!output || output.length < 2) return true;
  const outputChannelL = output[0];
  const outputChannelR = output[1];
  const numSamples = outputChannelL.length;
  worklet.wasmInstance._wasm_process(worklet.outPtrL, worklet.outPtrR, numSamples);
  outputChannelL.set(worklet.heapL);
  outputChannelR.set(worklet.heapR);
  const pushed = pushScopeSamples(worklet.scopeBuffer, worklet.heapL, worklet.scopeWritePos);
  worklet.scopeBuffer = pushed.ring;
  worklet.scopeWritePos = pushed.writePos;
  if (++worklet.scopeBlockCount >= worklet.SCOPE_INTERVAL_BLOCKS) {
    worklet.scopeBlockCount = 0;
    worklet.port.postMessage({
      type: 'AUDIO_SCOPE',
      data: { samples: Array.from(worklet.scopeBuffer) }
    });
  }
  return true;
}
