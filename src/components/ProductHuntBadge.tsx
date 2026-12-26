import { useEffect, useState } from 'react';
import { useTheme } from '../lib/themeContext';
import { tr } from '../lib/i18n';

// TEMPORARY PRODUCT HUNT BADGE — 
const PRODUCT_HUNT_URL =
  'https://www.producthunt.com/products/rarvon?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-rarvon';
const PRODUCT_HUNT_IMG_LIGHT =
  'https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1383190&theme=light&t=1798294691379';
const PRODUCT_HUNT_IMG_DARK =
  'https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1383190&theme=dark&t=1798296405713';
const PRODUCT_HUNT_ALT = 'Rarvon - 50+ Free Online Tools. Open Source. No Ads. | Product Hunt';

export default function ProductHuntBadge({ compact = false, className = '' }: { compact?: boolean; className?: string }) {
  const { resolved } = useTheme();
  const [voteCount, setVoteCount] = useState<string | null>(null);
  const imgSrc = resolved === 'dark' ? PRODUCT_HUNT_IMG_DARK : PRODUCT_HUNT_IMG_LIGHT;

  useEffect(() => {
    if (!compact) return;
    let cancelled = false;
    fetch(imgSrc)
      .then((res) => (res.ok ? res.text() : ''))
      .then((svg) => {
        if (cancelled || !svg) return;
        const matches = [...svg.matchAll(/<text[^>]*>\s*(\d[\d,]*)\s*<\/text>/gi)];
        const last = matches[matches.length - 1]?.[1];
        if (last) setVoteCount(last);
      })
      .catch(() => {
        // Ignore CORS/offline errors 
      });
    return () => {
      cancelled = true;
    };
  }, [compact, imgSrc]);

  if (compact) {
    return (
      <a
        href={PRODUCT_HUNT_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={PRODUCT_HUNT_ALT}
        title={PRODUCT_HUNT_ALT}
        data-testid="product-hunt-header-badge"
        className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#ff6154]/50 bg-[#ff6154]/10 px-2.5 text-sm font-semibold text-[#ff6154] transition-all duration-200 hover:border-[#ff6154] hover:bg-[#ff6154]/15 hover:shadow-[0_0_14px_-3px_rgba(255,97,84,0.6)] ${className}`}
      >
        <svg width="18" height="18" viewBox="0 0 40 40" fill="none" aria-hidden="true" className="shrink-0">
          <circle cx="20" cy="20" r="20" fill="#ff6154" />
          <path
            d="M22.667 20H17V13.333H22.667C24.508 13.333 26 14.826 26 16.667C26 18.508 24.508 20 22.667 20ZM22.667 10H13.667V30H17V23.333H22.667C26.349 23.333 29.333 20.349 29.333 16.667C29.333 12.985 26.349 10 22.667 10Z"
            fill="#ffffff"
          />
        </svg>
        <span className="hidden xl:inline">{tr('Vote')}</span>
        <span className="inline-flex items-center gap-1 border-s border-[#ff6154]/35 ps-1.5 tabular-nums">
          <svg width="9" height="9" viewBox="0 0 10 9" fill="currentColor" aria-hidden="true" className="shrink-0">
            <path d="M5 0L10 9H0L5 0Z" />
          </svg>
          <span>{voteCount ?? '0'}</span>
        </span>
      </a>
    );
  }

  return (
    <a
      href={PRODUCT_HUNT_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={PRODUCT_HUNT_ALT}
      data-testid="product-hunt-support-badge"
      className={`inline-flex shrink-0 items-center justify-center rounded-[11px] transition-all duration-200 hover:-translate-y-0.5 ${
        resolved === 'dark'
          ? 'ring-1 ring-[#ff6154]/50 shadow-[0_0_16px_-5px_rgba(255,97,84,0.45)] hover:ring-[#ff6154] hover:shadow-[0_8px_24px_-4px_rgba(255,97,84,0.7)]'
          : 'shadow-[0_0_16px_-5px_rgba(255,97,84,0.4)] hover:shadow-[0_8px_24px_-4px_rgba(255,97,84,0.65)]'
      } ${className}`}
    >
      <img
        src={imgSrc}
        alt={PRODUCT_HUNT_ALT}
        width={250}
        height={54}
        className="block h-[54px] w-[250px] rounded-[11px]"
      />
    </a>
  );
}
