'use client';

import React from 'react';

interface CaretLogoProps {
  className?: string;
  size?: number;
  strokeWidth?: number;
}

export default function CaretLogo({
  className = '',
  size = 30,
  strokeWidth = 2.2,
}: CaretLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="var(--editor-red)"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      {/* 
        A single monoline stroke that draws the 'C' with a proofreading caret '^' fused in.
        - Start at top right of C: (17, 6)
        - Curve down-left: C12 4, 8 7, 8 10.5
        - Upward caret peak: L11.5 6
        - Downward caret right side: L15 10.5
        - Curve down-right to bottom of C: C15 13.5, 12 18, 17 18
      */}
      <path d="M17 6C12 4 8 7 8 10.5L11.5 6L15 10.5C15 13.5 12 18 17 18" />
    </svg>
  );
}
