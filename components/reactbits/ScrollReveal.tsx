'use client';

import React from 'react';
import { motion } from 'motion/react';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  delay?: number;   // seconds
  y?: number;       // translateY from (px)
  duration?: number;
  /** Render as a different HTML element — defaults to 'div'.
   *  Use 'tr' when animating table rows to avoid invalid HTML nesting. */
  as?: 'div' | 'tr' | 'li' | 'section' | 'article' | 'span' | 'p';
}

const MOTION_ELEMENTS = {
  div:     motion.div,
  tr:      motion.tr,
  li:      motion.li,
  section: motion.section,
  article: motion.article,
  span:    motion.span,
  p:       motion.p,
} as const;

/**
 * ScrollReveal — fade+slide-up when element enters viewport. Once only.
 * Uses motion's whileInView. Cheap (CSS-only transform/opacity).
 */
export default function ScrollReveal({
  children,
  className = '',
  style,
  delay = 0,
  y = 28,
  duration = 0.9,
  as = 'div',
}: ScrollRevealProps) {
  const Component = MOTION_ELEMENTS[as] ?? motion.div;

  return (
    <Component
      className={className}
      style={style}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-10% 0px' }}
      transition={{
        duration,
        ease: [0.22, 1, 0.36, 1],
        delay,
      }}
    >
      {children}
    </Component>
  );
}
