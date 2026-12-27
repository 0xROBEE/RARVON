import { useSyncExternalStore } from 'react';
import { isBenchApp } from '../engine/info';

export interface AppPrefs {
  favorites: string[];
  updateCheck: boolean;
  lastUpdateCheck?: number;
  latestVersion?: string;
  latestUrl?: string;
  dismissedVersion?: string;
  snoozeUntil?: number;
  latestNotes?: string[];
}

const DEFAULTS: AppPrefs = { favorites: [], updateCheck: true };
export const MAX_FAVORITES = 12;

let prefs: AppPrefs = DEFAULTS;
let loading: Promise<AppPrefs> | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

const key = () => window.__BENCH_APP__?.key ?? '';

export function loadAppPrefs(): Promise<AppPrefs> {
  if (!isBenchApp()) return Promise.resolve(prefs);
  loading ??= fetch('/__bench/prefs', { headers: { 'X-Rarvon-Key': key() } })
    .then((r) => (r.ok ? r.json() : {}))
    .then((saved: Partial<AppPrefs>) => {
      prefs = {
        ...DEFAULTS,
        ...saved,
        favorites: Array.isArray(saved.favorites) ? saved.favorites.filter((x) => typeof x === 'string').slice(0, MAX_FAVORITES) : [],
        updateCheck: saved.updateCheck !== false,
      };
      notify();
      return prefs;
    })
    .catch(() => prefs);
  return loading;
}

let saving: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<void> = Promise.resolve();
let pending: Partial<Omit<AppPrefs, 'favorites'>> = {};
const starOps = new Map<string, boolean>();

function scheduleSave(delay: number) {
  if (!isBenchApp()) return;
  clearTimeout(saving);
  saving = setTimeout(() => {
    queue = queue.then(save);
  }, delay);
}

function applyStars(list: string[], ops: Map<string, boolean>) {
  let favorites = list;
  for (const [tool, on] of ops) {
    favorites = favorites.filter((k) => k !== tool);
    if (on) favorites.push(tool);
  }
  return favorites.slice(-MAX_FAVORITES);
}

async function save() {
  const change = pending;
  const ops = new Map(starOps);
  pending = {};
  starOps.clear();
  try {
    const res = await fetch('/__bench/prefs', { headers: { 'X-Rarvon-Key': key() } });
    const base: Partial<AppPrefs> = res.ok ? await res.json() : {};
    const saved = Array.isArray(base.favorites) ? base.favorites.filter((x) => typeof x === 'string') : [];
    const next: AppPrefs = { ...DEFAULTS, ...base, ...change, favorites: applyStars(saved, ops) };
    await fetch('/__bench/prefs', {
      method: 'PUT',
      headers: { 'X-Rarvon-Key': key(), 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
    prefs = { ...next, ...pending, favorites: applyStars(next.favorites, starOps) };
    notify();
  } catch {
  }
}

export function updateAppPrefs(change: Partial<Omit<AppPrefs, 'favorites'>>) {
  prefs = { ...prefs, ...change };
  pending = { ...pending, ...change };
  notify();
  scheduleSave(0);
}

export function useAppPrefs(): AppPrefs {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      void loadAppPrefs();
      return () => listeners.delete(l);
    },
    () => prefs,
    () => DEFAULTS,
  );
}

export function toggleFavorite(toolKey: string) {
  const on = !prefs.favorites.includes(toolKey);
  prefs = { ...prefs, favorites: on ? [...prefs.favorites, toolKey].slice(-MAX_FAVORITES) : prefs.favorites.filter((k) => k !== toolKey) };
  starOps.set(toolKey, on);
  notify();
  scheduleSave(250);
}

export function isNewerVersion(candidate: string, current: string): boolean {
  const parts = (v: string) => v.replace(/^v/i, '').split(/[.-]/).slice(0, 3).map((n) => parseInt(n, 10) || 0);
  const a = parts(candidate);
  const b = parts(current);
  for (let i = 0; i < 3; i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}

export const UPDATE_CHECK_EVERY = 3 * 60 * 60 * 1000;

export const RECHECK_WHEN_UP_TO_DATE = 10 * 60 * 1000;

export function shouldCheckForUpdate(
  p: Pick<AppPrefs, 'updateCheck' | 'lastUpdateCheck' | 'latestVersion'>,
  now: number,
  current?: string,
): boolean {
  if (!p.updateCheck) return false;
  if (!p.lastUpdateCheck) return true;
  const upToDate = !!current && (!p.latestVersion || !isNewerVersion(p.latestVersion, current));
  return now - p.lastUpdateCheck >= (upToDate ? RECHECK_WHEN_UP_TO_DATE : UPDATE_CHECK_EVERY);
}

export interface Release { tag_name?: string; html_url?: string; draft?: boolean; prerelease?: boolean; body?: string }

export function newestRelease(releases: Release[]): Release | undefined {
  return releases
    .filter((r) => !r.draft && !r.prerelease && r.tag_name)
    .reduce<Release | undefined>((best, r) => (!best || isNewerVersion(r.tag_name!, best.tag_name!) ? r : best), undefined);
}

export function releaseHighlights(body: string | undefined, max = 3): string[] {
  if (!body) return [];
  const lines: string[] = [];
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (lines.length && line.startsWith('#')) break;
    const m = /^[-*]\s+(.*)$/.exec(line);
    if (!m) continue;
    let text = m[1].replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim();
    text = text.split(/(?<=[.!?])\s|:\s/)[0].replace(/[.:]$/, '');
    if (text.length > 70) text = text.slice(0, 67).trimEnd() + '…';
    if (text) lines.push(text);
    if (lines.length >= max) break;
  }
  return lines;
}

export const SNOOZE = { hour: 60 * 60 * 1000, day: 24 * 60 * 60 * 1000, week: 7 * 24 * 60 * 60 * 1000 } as const;

