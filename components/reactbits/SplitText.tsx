'use client';

import React from 'react';

interface SplitTextProps {
  text: string;
  className?: string;
}

export default function SplitText({ text, className = '' }: SplitTextProps) {
  const words = text.split(' ');

  return (
    <span className={`inline-block ${className}`}>
      {words.map((word, wordIdx) => (
        <React.Fragment key={wordIdx}>
          <span className="inline-block whitespace-nowrap mr-[0.25em]">
            {word.split('').map((char, charIdx) => {
              const delay = (wordIdx * 3 + charIdx) * 30;
              return (
                <span
                  key={charIdx}
                  className="inline-block opacity-0 animate-fade-in-up"
                  style={{
                    animationDelay: `${delay}ms`,
                    animationFillMode: 'both',
                  }}
                >
                  {char}
                </span>
              );
            })}
          </span>
          {wordIdx < words.length - 1 && ' '}
        </React.Fragment>
      ))}
    </span>
  );
}
