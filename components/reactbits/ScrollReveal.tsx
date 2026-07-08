'use client';

import React from 'react';
import { motion } from 'motion/react';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;   // seconds
  y?: number;       // translateY from (px)
  duration?: number;
}

/**
 * ScrollReveal — fade+slide-up when element enters viewport. Once only.
 * Uses motion's whileInView. Cheap (CSS-only transform/opacity).
 */
export default function ScrollReveal({
  children,
  className = '',
  delay = 0,
  y = 28,
  duration = 0.9,
}: ScrollRevealProps) {
  return (
    <motion.div
      className={className}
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
    </motion.div>
  );
}
