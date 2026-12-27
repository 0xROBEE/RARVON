import { useRef } from 'react';
import type { CSSProperties, PointerEvent, ReactNode } from 'react';
import clsx from 'clsx';

export default function HoverCard({ color, className, children, testId }: { color: string; className?: string; children: ReactNode; testId?: string }) {
  const card = useRef<HTMLDivElement>(null);

  function tilt(e: PointerEvent<HTMLDivElement>) {
    const el = card.current;
    if (!el || e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(800px) rotateX(${(-y * 10).toFixed(1)}deg) rotateY(${(x * 12).toFixed(1)}deg) translateY(-4px)`;
  }

  return (
    <div
      ref={card}
      onPointerMove={tilt}
      onPointerLeave={() => { if (card.current) card.current.style.transform = ''; }}
      className={clsx('hover-card flex flex-col rounded-xl border border-line bg-elevated p-4', className)}
      style={{ '--c': color } as CSSProperties}
      data-testid={testId}
    >
      <span aria-hidden="true" className="hover-card-sweep" />
      <span aria-hidden="true" className="hover-card-bar" />
      {children}
    </div>
  );
}
