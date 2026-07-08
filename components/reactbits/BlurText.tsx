'use client';

import React from 'react';
import { motion } from 'motion/react';

interface BlurTextProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;   // stagger per word (ms)
  baseDelay?: number;
}

/**
 * BlurText — words blur-and-rise on mount. Once only.
 * motion-only dep, no WebGL, cheap.
 */
export default function BlurText({
  children,
  className = '',
  delay = 120,
  baseDelay = 0,
}: BlurTextProps) {
  const text = typeof children === 'string' ? children : '';
  const words = text.split(' ');

  return (
    <span className={`inline ${className}`} aria-label={text}>
      {words.map((word, i) => (
        <React.Fragment key={i}>
          <motion.span
            className="inline-block"
            initial={{ opacity: 0, filter: 'blur(12px)', y: 18 }}
            animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
            transition={{
              duration: 0.8,
              ease: [0.22, 1, 0.36, 1],
              delay: (baseDelay + i * delay) / 1000,
            }}
          >
            {word}
          </motion.span>
          {i < words.length - 1 && ' '}
        </React.Fragment>
      ))}
    </span>
  );
}
