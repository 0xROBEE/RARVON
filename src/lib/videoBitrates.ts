import type { VideoInfo } from './videoEngine';

export function compressionBitrates(info: VideoInfo, level: 'high' | 'medium' | 'low', outPixels?: number) {
  const audio = info.hasAudio ? Math.min(128_000, info.bitrate * 0.15) : 0;
  const sourceVideo = Math.max(50_000, info.bitrate - audio);
  const factor = { high: 0.7, medium: 0.45, low: 0.25 }[level];
  const pixelScale = outPixels ? Math.min(1, outPixels / (info.width * info.height)) : 1;
  const video = Math.max(80_000, Math.round(sourceVideo * factor * Math.max(pixelScale, 0.35)));
  const audioOut = info.hasAudio ? { high: 128_000, medium: 96_000, low: 64_000 }[level] : undefined;
  return { video, audio: audioOut && audio > 0 ? Math.min(audioOut, Math.max(48_000, audio)) : audioOut };
}
