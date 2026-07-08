'use client';

import React, { useEffect, useRef, useState } from 'react';

interface CountUpProps {
  to: number;
  duration?: number;   // seconds
  suffix?: string;
  prefix?: string;
  className?: string;
}

/**
 * CountUp — animates a number from 0 → `to` when it enters the viewport.
 * Once only. Uses requestAnimationFrame via IntersectionObserver.
 * Zero deps beyond React.
 */
export default function CountUp({
  to,
  duration = 1.2,
  suffix = '',
  prefix = '',
  className = '',
}: CountUpProps) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const done = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      queueMicrotask(() => setValue(to));
      return;
    }

    let raf = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || done.current) return;
        done.current = true;
        observer.disconnect();

        const start = performance.now();
        const ms = duration * 1000;

        function tick(now: number) {
          const elapsed = now - start;
          const progress = Math.min(elapsed / ms, 1);
          // ease-out cubic
          const eased = 1 - Math.pow(1 - progress, 3);
          setValue(Math.round(eased * to));
          if (progress < 1) raf = requestAnimationFrame(tick);
        }

        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, duration]);

  return (
    <span ref={ref} className={className}>
      {prefix}{value}{suffix}
    </span>
  );
}
