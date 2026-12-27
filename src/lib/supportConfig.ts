export const supportLinks = {
  kofi: import.meta.env.VITE_SUPPORT_KOFI_URL || 'https://ko-fi.com/oxrobee',
  donation: import.meta.env.VITE_SUPPORT_DONATION_URL ?? '',
  sponsorship: import.meta.env.VITE_SUPPORT_SPONSORSHIP_URL ?? '',
  other: import.meta.env.VITE_SUPPORT_OTHER_URL ?? '',
};

export function hasAnySupportLink(): boolean {
  return Object.values(supportLinks).some((v) => v.trim() !== '');
}

export const projectRepo: string = (import.meta.env.VITE_PROJECT_REPO_URL || 'https://github.com/0xROBEE/RARVON').replace(/\/+$/, '');

export const maker = {
  name: 'ROBEE',
  url: 'https://github.com/0xROBEE',
};

export const feedbackEmail: string = (import.meta.env.VITE_FEEDBACK_EMAIL || '0xrobee@gmail.com').trim();
