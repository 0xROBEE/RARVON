import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

export interface PendingResult {
  url: string;
  filename: string;
  source?: string;
}

interface WorkspaceContextValue {
  pending: PendingResult | null;
  setPending: (result: PendingResult) => void;
  clearPending: () => void;
  retainUrl: (url: string) => void;
  releaseUrl: (url: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [pending, setPendingState] = useState<PendingResult | null>(null);
  const refCounts = useRef(new Map<string, number>());

  const retainUrl = useCallback((url: string) => {
    refCounts.current.set(url, (refCounts.current.get(url) ?? 0) + 1);
  }, []);

  const releaseUrl = useCallback((url: string) => {
    const next = (refCounts.current.get(url) ?? 0) - 1;
    if (next > 0) {
      refCounts.current.set(url, next);
      return;
    }
    refCounts.current.delete(url);
    if (url.startsWith('blob:')) URL.revokeObjectURL(url);
  }, []);

  const pendingRef = useRef<PendingResult | null>(null);

  const setPending = useCallback(
    (result: PendingResult) => {
      const prev = pendingRef.current;
      if (prev && prev.url === result.url && prev.filename === result.filename) return;
      retainUrl(result.url);
      if (prev) releaseUrl(prev.url);
      pendingRef.current = result;
      setPendingState(result);
    },
    [retainUrl, releaseUrl],
  );

  const clearPending = useCallback(() => {
    const prev = pendingRef.current;
    if (!prev) return;
    pendingRef.current = null;
    releaseUrl(prev.url);
    setPendingState(null);
  }, [releaseUrl]);

  const value = useMemo(
    () => ({ pending, setPending, clearPending, retainUrl, releaseUrl }),
    [pending, setPending, clearPending, retainUrl, releaseUrl],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
}

export async function pendingResultToFile(result: PendingResult): Promise<File> {
  const res = await fetch(result.url);
  const blob = await res.blob();
  return new File([blob], result.filename, { type: blob.type });
}

const EXTENSION_CATEGORY: Record<string, string[]> = {
  jpg: ['image'], jpeg: ['image'], png: ['image'], webp: ['image'], avif: ['image'],
  gif: ['image'], bmp: ['image'], ico: ['image'], tif: ['image'], tiff: ['image'],
  heic: ['image'], heif: ['image'], svg: ['image'],
  pdf: ['application/pdf'],
  wav: ['audio'], mp3: ['audio'], ogg: ['audio'], m4a: ['audio'], aac: ['audio'], flac: ['audio'], opus: ['audio'],
  webm: ['audio', 'video'],
  mp4: ['video'], mov: ['video'], avi: ['video'], mkv: ['video'],
  txt: ['text'], json: ['text'], csv: ['text'],
  zip: ['application/zip'],
};

export function isLikelyCompatible(filename: string, accept?: string): boolean {
  if (!accept) return true;
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  const kinds = EXTENSION_CATEGORY[ext];
  if (!kinds) return true;

  const patterns = accept.split(',').map((p) => p.trim().toLowerCase()).filter(Boolean);
  return patterns.some((p) => {
    if (p.startsWith('.')) return p.slice(1) === ext;
    if (kinds.includes(p)) return true;
    const family = p.split('/')[0];
    return kinds.includes(family);
  });
}
