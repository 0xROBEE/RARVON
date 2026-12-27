import { useEffect } from 'react';

export function useScrollTint(category: string | undefined) {
  useEffect(() => {
    if (!category) return;
    const root = document.documentElement;
    root.style.setProperty('--scroll-tint', `var(--color-cat-${category})`);
    root.setAttribute('data-scroll-tint', category);
    return () => {
      root.style.removeProperty('--scroll-tint');
      root.removeAttribute('data-scroll-tint');
    };
  }, [category]);
}
