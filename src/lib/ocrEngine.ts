import type { Worker as TesseractWorker, RecognizeResult } from 'tesseract.js';

import { OCR_LANGUAGES } from './ocrLanguages';
import type { OcrLanguage } from './ocrLanguages';
export { OCR_LANGUAGES };
export type { OcrLanguage };

export type OcrLayout = 'auto' | 'block' | 'line';

export interface OcrProgress {
  stage: 'loading' | 'recognizing';
  fraction: number;
}

export interface OcrResult {
  text: string;
  confidence: number;
  ms: number;
}

let workerPromise: Promise<TesseractWorker> | null = null;
let loadedLangs = '';
let progressListener: ((p: OcrProgress) => void) | null = null;

function onLog(m: { status: string; progress: number }) {
  if (!progressListener) return;
  if (m.status === 'recognizing text') progressListener({ stage: 'recognizing', fraction: m.progress });
  else progressListener({ stage: 'loading', fraction: m.progress });
}

async function getWorker(langs: string): Promise<TesseractWorker> {
  if (!workerPromise) {
    loadedLangs = langs;
    workerPromise = (async () => {
      const { createWorker, OEM } = await import('tesseract.js');
      return createWorker(langs.split('+'), OEM.LSTM_ONLY, {
        workerPath: '/ocr/worker.min.js',
        corePath: '/ocr/core',
        langPath: '/ocr/lang',
        logger: onLog,
      });
    })();
    workerPromise.catch(() => {
      workerPromise = null;
    });
  }
  const worker = await workerPromise;
  if (langs !== loadedLangs) {
    const { OEM } = await import('tesseract.js');
    await worker.reinitialize(langs, OEM.LSTM_ONLY);
    loadedLangs = langs;
  }
  return worker;
}

const PSM: Record<OcrLayout, string> = { auto: '3', block: '6', line: '7' };

export async function recognizeText(
  image: HTMLCanvasElement | Blob,
  langs: string[],
  options: { layout?: OcrLayout; onProgress?: (p: OcrProgress) => void } = {},
): Promise<OcrResult> {
  const started = performance.now();
  progressListener = options.onProgress ?? null;
  const layout = options.layout ?? 'auto';
  try {
    const runWith = async (codes: string[], mode: OcrLayout) => {
      const worker = await getWorker(codes.join('+'));
      await worker.setParameters({
        tessedit_pageseg_mode: PSM[mode] as never,
        preserve_interword_spaces: '0',
        user_defined_dpi: '300',
      });
      const result: RecognizeResult = await worker.recognize(image, {}, { text: true, blocks: true });
      let confidentLatinWords = 0;
      for (const block of result.data.blocks ?? []) {
        for (const para of block.paragraphs) {
          for (const line of para.lines) {
            for (const word of line.words) if (/[A-Za-z]/.test(word.text) && word.confidence >= 75) confidentLatinWords++;
          }
        }
      }
      return { text: cleanOcrText(result.data.text), confidence: result.data.confidence, confidentLatinWords };
    };

    let out = await runWith(langs, layout);
    if (!out.text && layout === 'auto') out = await runWith(langs, 'block');

    const primary = OCR_LANGUAGES.find((l) => l.code === langs[0]);
    if (out.text && primary?.rtl && langs.length > 1 && out.confidentLatinWords === 0) {
      const alone = await runWith([langs[0]], layout);
      if (alone.text && alone.confidence >= out.confidence - 3) out = alone;
    }
    return { text: out.text, confidence: out.confidence, ms: Math.round(performance.now() - started) };
  } finally {
    progressListener = null;
  }
}

export async function terminateOcr() {
  const p = workerPromise;
  workerPromise = null;
  loadedLangs = '';
  if (p) await (await p).terminate().catch(() => undefined);
}

export function cleanOcrText(text: string): string {
  return text
    .replace(/\r/g, '')
    .replace(/[\u200e\u200f\u202a-\u202e]/g, '')
    .split('\n')
    .map((l) => l.replace(/[ \t\u00a0]{2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
