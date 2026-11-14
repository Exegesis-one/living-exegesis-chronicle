import { growNativeCivilization, type NativeCivilization } from './native-civilization';
self.onmessage = (event: MessageEvent<NativeCivilization>) => {
  try { self.postMessage({ world: growNativeCivilization(event.data, 100, false) }); }
  catch { self.postMessage({ error: true }); }
};