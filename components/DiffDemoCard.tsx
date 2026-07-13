'use client';

import React, { useEffect, useState } from 'react';

export default function DiffDemoCard() {
  const [reduceMotion, setReduceMotion] = useState(false);
  const [stage, setStage] = useState<'initial' | 'striking' | 'inserted'>('initial');

  useEffect(() => {
    // Check prefers-reduced-motion
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) {
      setTimeout(() => {
        setReduceMotion(true);
        setStage('inserted');
      }, 0);
      return;
    }

    // Start orchestrated step-by-step animation
    // Step 1: Start drawing strikethrough at 400ms
    const strikeTimer = setTimeout(() => {
      setStage('striking');
    }, 450);

    // Step 2: Reveal insertion at 1050ms (after strikethrough completes)
    const insertTimer = setTimeout(() => {
      setStage('inserted');
    }, 1100);

    return () => {
      clearTimeout(strikeTimer);
      clearTimeout(insertTimer);
    };
  }, []);

  return (
    <div
      style={{
        background: '#FAF8F5',
        border: '1px solid var(--hairline)',
        borderRadius: '8px',
        padding: '24px 28px',
        boxShadow: '0 4px 20px rgba(32,29,24,0.04), 0 1px 3px rgba(32,29,24,0.02)',
        maxWidth: '420px',
        width: '100%',
        position: 'relative',
        transform: 'rotate(-1.5deg)',
        transformOrigin: 'center',
        margin: '20px auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
      }}
      className="diff-card-shadow transition-transform duration-300 hover:rotate-0"
    >
      {/* Red margins/line indicators matching index card style */}
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: '16px', width: '1px', background: 'rgba(158,51,39,0.15)' }} />

      {/* Main Content Area */}
      <div style={{ paddingLeft: '8px', display: 'flex', flexDirection: 'column', gap: '22px', position: 'relative' }}>
        
        {/* Sentence Block */}
        <div style={{ position: 'relative', minHeight: '64px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
          
          {/* Handwritten insertion above (relative/absolute depending on stage) */}
          <div
            style={{
              fontFamily: 'var(--font-caveat), cursive',
              fontSize: '1.75rem',
              color: 'var(--editor-red)',
              lineHeight: 1,
              position: 'absolute',
              top: '-15px',
              left: '20px',
              opacity: stage === 'inserted' ? 1 : 0,
              transform: stage === 'inserted' ? 'translateY(0) rotate(-2.5deg)' : 'translateY(6px) rotate(-2.5deg)',
              transition: reduceMotion ? 'none' : 'opacity 0.4s ease-out, transform 0.4s ease-out',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            We just shipped
          </div>

          {/* AI Generic text to be crossed out (split into lines for beautiful custom strikethrough layout) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '1.05rem', lineHeight: 1.4, color: 'var(--graphite)', marginTop: '12px' }}>
            <span style={{ position: 'relative', display: 'inline-block', width: 'fit-content' }}>
              I&apos;m excited to announce this new
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: '55%',
                  height: '2px',
                  background: 'var(--editor-red)',
                  transformOrigin: 'left',
                  transform: (stage === 'striking' || stage === 'inserted') ? 'scaleX(1)' : 'scaleX(0)',
                  transition: reduceMotion ? 'none' : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
                  pointerEvents: 'none',
                }}
              />
            </span>
            <span style={{ position: 'relative', display: 'inline-block', width: 'fit-content' }}>
              milestone in my journey.
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: '55%',
                  height: '2px',
                  background: 'var(--editor-red)',
                  transformOrigin: 'left',
                  transform: (stage === 'striking' || stage === 'inserted') ? 'scaleX(1)' : 'scaleX(0)',
                  transition: reduceMotion ? 'none' : 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1) 0.35s',
                  pointerEvents: 'none',
                }}
              />
            </span>
          </div>

        </div>

        {/* Divider */}
        <div style={{ height: '1px', background: 'var(--hairline)', width: '100%', margin: '4px 0 0' }} />

        {/* Footer metric stats */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: 'var(--font-mono), monospace',
            fontSize: '0.74rem',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            color: 'var(--graphite)',
            opacity: 0.8,
          }}
        >
          <span>15 words</span>
          <span>247/300 chars — 53 to spare</span>
        </div>

      </div>
    </div>
  );
}
