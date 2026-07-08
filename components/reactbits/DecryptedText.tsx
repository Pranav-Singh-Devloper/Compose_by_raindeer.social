'use client';

import React, { useEffect, useRef, useState } from 'react';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&@01';

interface DecryptedTextProps {
  text: string;
  className?: string;
  /** ms before scramble begins */
  startDelay?: number;
  /** ms per scramble frame */
  speed?: number;
}

/**
 * DecryptedText — scrambles characters then resolves to the final string.
 * Uses requestAnimationFrame/setInterval only — zero deps beyond React.
 * Fires once on mount (thematic nod to encryption, per spec).
 */
export default function DecryptedText({
  text,
  className = '',
  startDelay = 700,
  speed = 45,
}: DecryptedTextProps) {
  const [displayed, setDisplayed] = useState(text);
  const [reduceMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (reduceMotion) return; // show final text immediately

    let frame = 0;
    const timeout = setTimeout(() => {
      intervalRef.current = setInterval(() => {
        setDisplayed(
          text
            .split('')
            .map((ch, i) => {
              if (ch === ' ') return ' ';
              if (i < Math.floor(frame / 2)) return text[i];
              return CHARS[Math.floor(Math.random() * CHARS.length)];
            })
            .join('')
        );
        frame++;
        if (Math.floor(frame / 2) >= text.length) {
          setDisplayed(text);
          clearInterval(intervalRef.current!);
        }
      }, speed);
    }, startDelay);

    return () => {
      clearTimeout(timeout);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [text, speed, startDelay, reduceMotion]);

  return <span className={className}>{displayed}</span>;
}
