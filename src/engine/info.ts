import type { EngineKind } from './types';

declare global {
  interface Window {
    __BENCH_APP__?: { version: string; key: string; ffmpeg?: boolean };
  }
}

export function isBenchApp(): boolean {
  return typeof window !== 'undefined' && Boolean(window.__BENCH_APP__);
}

export interface EngineInfo {
  kind: EngineKind;
  maxVideoBytes: number | null;
  showsBrowserWarnings: boolean;
  nativeTools: ReadonlySet<string>;
  videoAccept: string;
  videoHint: string;
}

export const BROWSER_INFO: EngineInfo = {
  kind: 'browser',
  maxVideoBytes: 250 * 1024 * 1024,
  showsBrowserWarnings: true,
  nativeTools: new Set(),
  videoAccept: 'video/mp4,video/webm,video/quicktime,video/x-matroska,.mkv,.mov',
  videoHint: 'MP4, MOV, WebM or MKV, up to 250MB',
};

export const NATIVE_INFO: EngineInfo = {
  kind: 'native',
  maxVideoBytes: null,
  showsBrowserWarnings: false,
  nativeTools: new Set(['video/convert', 'video/compress', 'video/trim', 'video/resolution', 'audio/convert', 'audio/compress', 'audio/extract']),
  videoAccept: 'video/*,.mkv,.mov,.avi,.wmv,.flv,.ts,.mts,.m2ts,.m4v,.3gp,.mpg,.mpeg,.vob,.ogv',
  videoHint: 'Any video: MP4, MOV, MKV, AVI, WMV and more, any size',
};

export const hasNativeEngine = typeof window !== 'undefined' && Boolean(window.__BENCH_APP__?.ffmpeg);

export const engineInfo: EngineInfo = hasNativeEngine ? NATIVE_INFO : BROWSER_INFO;

export function showsBrowserWarning(category: string, slug: string): boolean {
  return engineInfo.showsBrowserWarnings || !engineInfo.nativeTools.has(`${category}/${slug}`);
}
