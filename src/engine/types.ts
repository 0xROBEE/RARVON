import type { AudioInfo, AudioJobOptions, AudioTarget } from '../lib/audioEngine';
import type { GifOptions, RunConversionOptions, VideoInfo } from '../lib/videoEngine';
import type { ExportOptions } from '../lib/videoEditor/exporter';
import type { Project } from '../lib/videoEditor/types';
import type { VideoCodec } from 'mediabunny';
import type { ImageFormatOption } from '../lib/imageFormatSupport';
import type { PdfPageText } from '../lib/pdfjs';
import type { OcrLanguage, OcrLayout, OcrProgress, OcrResult } from '../lib/ocrEngine';
import type { BackgroundRemover } from '../lib/backgroundRemoval';

export type EngineKind = 'browser' | 'native';

export interface VideoEngine {
  probe(file: File): Promise<VideoInfo>;
  convert(file: File, options: RunConversionOptions): Promise<Blob>;
  toGif(file: File, options: GifOptions): Promise<Blob>;
  canEncode(codec: VideoCodec): Promise<boolean>;
  thumbnail: ((file: File) => Promise<Blob>) | null;
  exportProject(project: Project, files: Map<string, File>, options: ExportOptions): Promise<Blob>;
}

export interface AudioEngine {
  probe(file: File): Promise<AudioInfo>;
  convert(file: File, options: AudioJobOptions): Promise<{ blob: Blob; extension: string; mime: string; copied: boolean }>;
  encodableTargets(): Promise<Set<AudioTarget>>;
  captureFromVideo: ((file: File, onProgress: (fraction: number) => void) => Promise<Blob>) | null;
}

export interface ImageEngine {
  outputFormats(): ImageFormatOption[];
  canvasFormats(): ImageFormatOption[];
  encode(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob>;
  load(file: File): Promise<{ image: HTMLImageElement; url: string }>;
  needsReader(file: File): Promise<boolean>;
  open(file: File): Promise<{ url: string; width: number; height: number }>;
}

export interface PdfDocument {
  numPages: number;
  renderPage(pageNumber: number, scale: number): Promise<{ canvas: HTMLCanvasElement; widthPt: number; heightPt: number }>;
  destroy(): Promise<void>;
}

export interface PdfTextSpan {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pdfX: number;
  pdfY: number;
  fontSizePt: number;
  rotated: boolean;
}

export interface PdfEngine {
  pageCount(data: ArrayBuffer): Promise<number>;
  renderPage(data: ArrayBuffer, pageNumber: number, scale: number): Promise<HTMLCanvasElement>;
  open(data: ArrayBuffer): Promise<PdfDocument>;
  thumbnails(data: ArrayBuffer, scale?: number): Promise<string[]>;
  extractText(data: ArrayBuffer, onProgress?: (done: number, total: number) => void): Promise<PdfPageText[]>;
  extractSpans(data: ArrayBuffer, pageNumber: number): Promise<{ widthPt: number; heightPt: number; spans: PdfTextSpan[] }>;
}

export interface OcrEngine {
  languages: OcrLanguage[];
  recognize(image: HTMLCanvasElement | Blob, langs: string[], options?: { layout?: OcrLayout; onProgress?: (p: OcrProgress) => void }): Promise<OcrResult>;
  stop(): Promise<void>;
}

export interface AiEngine {
  workSize: number;
  backgroundRemover(): Promise<BackgroundRemover>;
  downloadStatus(mode: 'standard' | 'hq'): Promise<{ missing: number }>;
}

export interface Engine {
  kind: EngineKind;
  maxVideoBytes: number | null;
  showsBrowserWarnings: boolean;
  video: VideoEngine;
  audio: AudioEngine;
  image: ImageEngine;
  pdf: PdfEngine;
  ocr: OcrEngine;
  ai: AiEngine;
}
