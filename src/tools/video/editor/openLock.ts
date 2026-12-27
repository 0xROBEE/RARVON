const KEY = 'bench-video-open:';
const FRESH_MS = 12_000;

export function markOpen(id: string) {
  try {
    localStorage.setItem(KEY + id, String(Date.now()));
  } catch {
  }
}

export function clearOpen(id: string) {
  try {
    localStorage.removeItem(KEY + id);
  } catch {
  }
}

export function isOpenElsewhere(id: string) {
  try {
    const t = Number(localStorage.getItem(KEY + id));
    return Boolean(t) && Date.now() - t < FRESH_MS;
  } catch {
    return false;
  }
}

export const handoff: { files: File[] } = { files: [] };
