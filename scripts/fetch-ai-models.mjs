
import { createWriteStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync, renameSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = join(ROOT, 'ai-models');
const LOCK = join(ROOT, 'ai-models.lock.json');

export const MODELS = [
  {
    id: 'Xenova/slimsam-77-uniform', // Apache-2.0
    files: ['config.json', 'preprocessor_config.json', 'onnx/vision_encoder_quantized.onnx', 'onnx/prompt_encoder_mask_decoder_quantized.onnx'],
  },
  {
    id: 'onnx-community/BiRefNet_lite-ONNX', // MIT
    files: ['config.json', 'preprocessor_config.json', 'onnx/model_fp16.onnx'],
  },
];

const lock = existsSync(LOCK) ? JSON.parse(readFileSync(LOCK, 'utf8')) : {};
const update = process.argv.includes('--update');

async function fetchWithRetry(url, attempts = 5) {
  for (let i = 1; i <= attempts; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(180_000) });
      if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);
      return r;
    } catch (err) {
      if (i === attempts) throw new Error(`${url}: ${err.message} (after ${attempts} attempts)`);
      const wait = Math.min(2 ** i * 1000, 30_000);
      console.warn(`  retry ${i}/${attempts - 1} in ${wait / 1000}s — ${err.message}`);
      await new Promise((res) => setTimeout(res, wait));
    }
  }
}


async function json(url) {
  const r = await fetchWithRetry(url);

  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}

for (const model of MODELS) {
  let entry = lock[model.id];
  if (!entry || update) {
    const info = await json(`https://huggingface.co/api/models/${model.id}?blobs=true`);
    const sizes = Object.fromEntries((info.siblings ?? []).map((s) => [s.rfilename, s.size]));
    entry = { revision: info.sha, license: info.cardData?.license ?? info.tags?.find((t) => t.startsWith('license:'))?.slice(8) ?? 'unknown', files: {} };
    for (const f of model.files) {
      if (sizes[f] === undefined) throw new Error(`${model.id} has no file ${f}`);
      entry.files[f] = sizes[f];
    }
    lock[model.id] = entry;
  }
  for (const f of model.files) {
    const dest = join(OUT, model.id, f);
    const size = entry.files[f];
    if (existsSync(dest) && (size == null || statSync(dest).size === size)) continue;
    mkdirSync(dirname(dest), { recursive: true });
    const url = `https://huggingface.co/${model.id}/resolve/${entry.revision}/${f}`;
    process.stdout.write(`Downloading ${model.id}/${f} (${size ? (size / 1048576).toFixed(1) + ' MB' : '?'})… `);
        const r = await fetchWithRetry(url);
    if (!r.ok || !r.body) throw new Error(`${url}: HTTP ${r.status}`);
    await pipeline(Readable.fromWeb(r.body), createWriteStream(dest + '.tmp'));
    if (size != null && statSync(dest + '.tmp').size !== size) throw new Error(`${f}: size mismatch`);
    renameSync(dest + '.tmp', dest);
    console.log('done');
  }
}

writeFileSync(LOCK, JSON.stringify(lock, null, 2) + '\n');
console.log('AI models ready in ai-models/');
