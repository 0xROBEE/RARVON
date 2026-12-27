export interface ImageFormatOption {
  mime: string;
  label: string;
  extension: string;
}

const ENCODE_CANDIDATES: ImageFormatOption[] = [
  { mime: 'image/png', label: 'PNG', extension: 'png' },
  { mime: 'image/jpeg', label: 'JPEG', extension: 'jpg' },
  { mime: 'image/webp', label: 'WebP', extension: 'webp' },
  { mime: 'image/avif', label: 'AVIF', extension: 'avif' },
];

let cachedEncodeSupport: ImageFormatOption[] | null = null;

export function getSupportedEncodeFormats(): ImageFormatOption[] {
  if (cachedEncodeSupport) return cachedEncodeSupport;
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  cachedEncodeSupport = ENCODE_CANDIDATES.filter((f) => {
    if (f.mime === 'image/png' || f.mime === 'image/jpeg') return true;
    try {
      return canvas.toDataURL(f.mime).startsWith(`data:${f.mime}`);
    } catch {
      return false;
    }
  });
  return cachedEncodeSupport;
}

export function tryDecodeImage(file: File): Promise<{ image: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ image: img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('unsupported'));
    };
    img.src = url;
  });
}

export function isSvg(file: File): boolean {
  return file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');
}

export async function guessSvgDimensions(file: File): Promise<{ width: number; height: number }> {
  const text = await file.text();
  const widthMatch = text.match(/width=["']?([\d.]+)/);
  const heightMatch = text.match(/height=["']?([\d.]+)/);
  if (widthMatch && heightMatch) {
    return { width: Math.round(Number(widthMatch[1])), height: Math.round(Number(heightMatch[1])) };
  }
  const viewBoxMatch = text.match(/viewBox=["']?[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)/);
  if (viewBoxMatch) {
    return { width: Math.round(Number(viewBoxMatch[1])), height: Math.round(Number(viewBoxMatch[2])) };
  }
  return { width: 1024, height: 1024 };
}
