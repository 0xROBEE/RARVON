/// <reference lib="webworker" />
import UPNG from 'upng-js';

self.onmessage = (e: MessageEvent<{ rgba: ArrayBuffer; width: number; height: number; colors: number }>) => {
  const { rgba, width, height, colors } = e.data;
  try {
    const out = UPNG.encode([rgba], width, height, colors);
    (self as unknown as Worker).postMessage({ png: out }, [out]);
  } catch (err) {
    (self as unknown as Worker).postMessage({ error: err instanceof Error ? err.message : 'PNG encoding failed' });
  }
};
