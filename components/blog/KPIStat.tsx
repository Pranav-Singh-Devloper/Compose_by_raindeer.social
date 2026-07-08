'use client';

import React, { useEffect, useState, useRef } from 'react';

interface KPIStatProps {
  metric: string; // e.g. "561%", "~50%", "3x"
  label: string;
}

export default function KPIStat({ metric, label }: KPIStatProps) {
  const [hasAnimated, setHasAnimated] = useState(false);
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasAnimated(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    if (elementRef.current) {
      observer.observe(elementRef.current);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={elementRef}
      className="my-8 p-6 bg-[#0D1524] border border-[rgba(148,171,255,0.12)] rounded-xl relative overflow-hidden flex flex-col gap-2 max-w-md mx-auto sm:mx-0 shadow-lg shadow-[#070B14]"
    >
      {/* Background glow node motif */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-[#4D8DFF]/10 to-transparent blur-xl pointer-events-none" />
      <div className="absolute top-4 right-4 w-1.5 h-1.5 rounded-full bg-[#4D8DFF] animate-pulse pointer-events-none" />

      {/* Main KPI Stat Display */}
      <div className="text-4xl sm:text-5xl font-bold tracking-tight font-sans text-transparent bg-clip-text bg-gradient-to-r from-[#60A5FA] to-[#1E40AF]">
        {hasAnimated ? metric : '0%'}
      </div>
      <div className="text-sm text-[#93A5C4] font-medium leading-relaxed">
        {label}
      </div>
    </div>
  );
}
