'use client';

import React, { useEffect, useRef } from 'react';

const ISSUES = [
  { id: 'act-fake-urgency', label: 'Fake urgency', excerpt: '"Time is running out to leverage this…"' },
  { id: 'act-hedge-pile',   label: 'Hedge pile',   excerpt: '"Perhaps it might be worth considering…"' },
  { id: 'act-ai-opener',   label: 'AI opener',    excerpt: '"In today\'s fast-paced landscape…"' },
  { id: 'act-passive-close', label: 'Passive close', excerpt: '"I\'d love to hear your thoughts in the comments."' },
  { id: 'act-cliche-wrap',  label: 'Cliché wrap',  excerpt: '"At the end of the day, the data speaks for itself."' },
];

/**
 * ExhibitSection — the "before" post is shown and, on scroll,
 * each AI-tell sentence gets a sequential red underline reveal.
 * Uses IntersectionObserver (no motion needed for CSS-only transitions).
 */
export default function ExhibitSection() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const flags = section.querySelectorAll<HTMLSpanElement>('.flag');
    let flagIndex = 0;

    const draw = () => {
      if (flagIndex >= flags.length) return;
      flags[flagIndex].classList.add('draw');
      flagIndex++;
      setTimeout(draw, 260);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          draw();
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} style={{ padding: '110px 0' }}>
      <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px' }}>

        <div style={{ marginBottom: 54 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.76rem', letterSpacing: '.05em', textTransform: 'uppercase', color: 'var(--graphite)', fontWeight: 500 }}>
            <span style={{ color: 'var(--editor-red)' }}>¶</span> THE EXHIBIT
          </div>
          <h2 style={{
            fontFamily: 'var(--font-serif)', fontWeight: 400,
            fontSize: 'clamp(2.1rem, 4.4vw, 3.4rem)',
            lineHeight: 1.04, letterSpacing: '-0.02em', marginTop: 20, maxWidth: '20ch',
            color: 'var(--ink)',
          }}>
            Exactly how LinkedIn AI sounds.
          </h2>
          <p style={{ color: 'var(--graphite)', fontSize: '1.1rem', lineHeight: 1.6, marginTop: 18, maxWidth: '58ch' }}>
            Five patterns your reader recognises before the second sentence.
            Scroll and watch them light up.
          </p>
        </div>

        {/* Two-panel: post card + legend */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 60, alignItems: 'start' }}>

          {/* Card */}
          <div style={{
            background: 'var(--ink-panel)',
            border: '1px solid var(--hairline)',
            borderRadius: 12,
            padding: '44px 48px 48px',
          }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.72rem', letterSpacing: '.16em', textTransform: 'uppercase', color: 'var(--graphite)', opacity: 0.8, marginBottom: 28 }}>
              ✕ typical AI LinkedIn post
            </div>

            {/* Fake post body with flagged spans */}
            <p style={{ fontSize: '1.1rem', lineHeight: 1.82, color: 'var(--ink)' }}>
              <span className="flag" id="act-fake-urgency">
                Time is running out to leverage this exciting opportunity in AI —
              </span>{' '}
              the market is shifting faster than ever.{' '}
              <span className="flag" id="act-ai-opener">
                In today&apos;s fast-paced landscape
              </span>{' '}
              every leader needs to act. We ran the numbers.{' '}
              <span className="flag" id="act-hedge-pile">
                Perhaps it might be worth considering whether
              </span>{' '}
              your current strategy fully accounts for what&apos;s coming.{' '}
              <span className="flag" id="act-cliche-wrap">
                At the end of the day, the data speaks for itself.
              </span>{' '}
              And if any of this resonated with you,{' '}
              <span className="flag" id="act-passive-close">
                I&apos;d love to hear your thoughts in the comments.
              </span>
            </p>

            {/* Legend */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 36 }}>
              {ISSUES.map(iss => (
                <span key={iss.id} style={{
                  fontFamily: 'var(--font-mono)', fontSize: '.68rem', letterSpacing: '.1em',
                  textTransform: 'uppercase', color: 'var(--editor-red)',
                  border: '1px solid rgba(158,51,39,.25)', borderRadius: 100,
                  padding: '3px 10px',
                }}>{iss.label}</span>
              ))}
            </div>
          </div>

          {/* Breakdown right column */}
          <div style={{ paddingTop: 10 }}>
            {ISSUES.map((iss, i) => (
              <div key={iss.id} style={{
                padding: '20px 0',
                borderBottom: '1px solid var(--hairline)',
                display: 'flex', gap: 22, alignItems: 'baseline',
              }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.9rem', color: 'var(--editor-red)', minWidth: 28, paddingTop: 2 }}>{String(i + 1).padStart(2, '0')}</div>
                <div>
                  <div style={{ fontFamily: 'var(--font-sans)', fontWeight: 500, fontSize: '1rem', color: 'var(--ink)', marginBottom: 4 }}>{iss.label}</div>
                  <div style={{ color: 'var(--graphite)', fontSize: '.88rem', fontFamily: 'var(--font-mono)', lineHeight: 1.5 }}>
                    {iss.excerpt}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
