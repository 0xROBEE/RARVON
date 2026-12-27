import { isBenchApp } from '../engine/info';

export const appRelease = {
  version: (import.meta.env.VITE_APP_VERSION ?? '').trim(),
  windows: (import.meta.env.VITE_APP_WINDOWS_URL ?? '').trim(),
  linuxDeb: (import.meta.env.VITE_APP_LINUX_DEB_URL ?? '').trim(),
  linuxRpm: (import.meta.env.VITE_APP_LINUX_RPM_URL ?? '').trim(),
  linuxTar: (import.meta.env.VITE_APP_LINUX_TAR_URL ?? '').trim(),
  sizeMb: { windows: 160, deb: 190, rpm: 170, tar: 190 },
};

export const appAvailable = Boolean(appRelease.windows || appRelease.linuxDeb || appRelease.linuxRpm || appRelease.linuxTar) && !isBenchApp();

export type AppSystem = 'windows' | 'linux' | 'other';

export function detectSystem(): AppSystem {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent;
  if (/Windows/i.test(ua)) return 'windows';
  if (/Linux/i.test(ua) && !/Android/i.test(ua)) return 'linux';
  return 'other';
}

export function detectLinuxPackage(): 'deb' | 'rpm' {
  if (typeof navigator === 'undefined') return 'deb';
  return /Fedora|Red Hat|CentOS|SUSE|Rocky|Alma/i.test(navigator.userAgent) ? 'rpm' : 'deb';
}
