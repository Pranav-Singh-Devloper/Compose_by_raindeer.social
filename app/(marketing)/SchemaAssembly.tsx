'use client';

import React, { useEffect, useRef } from 'react';

const LINES = [
  { code: 'users',          comment: '-- no api_keys table. ever.', type: 'table' },
  { code: '  id          uuid',        comment: '',                  type: 'field' },
  { code: '  groq_key    [none]',      comment: '-- client-side only',type: 'absent' },
  { code: '  tavily_key  [none]',      comment: '-- client-side only',type: 'absent' },
  { code: '  linkedin_token [encrypted]', comment: '-- per linkedin OAuth', type: 'field' },
  { code: 'proxy.ts',       comment: '-- zero console.* calls',     type: 'table' },
  { code: '  logging      disabled',   comment: '',                  type: 'absent' },
  { code: '  key_capture  impossible', comment: '-- relay, not store', type: 'absent' },
];

/**
 * SchemaAssembly — animates pseudo-SQL lines in one-by-one on scroll.
 * Shows the "no api_keys table" schema guarantee in a code-monospace panel.
 */
export default function SchemaAssembly() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const lines = el.querySelectorAll<HTMLElement>('.schema-line');
    let idx = 0;

    const drawNext = () => {
      if (idx >= lines.length) return;
      lines[idx].classList.add('in');
      idx++;
      setTimeout(drawNext, 120);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) { observer.disconnect(); drawNext(); }
      },
      { threshold: 0.4 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        background: 'var(--ink-panel)',
        border: '1px solid var(--hairline)',
        borderRadius: 12,
        padding: '40px 44px 44px',
        fontFamily: 'var(--font-mono)',
        fontSize: '.85rem',
        lineHeight: 2,
        overflowX: 'auto',
      }}
    >
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.68rem', letterSpacing: '.18em', textTransform: 'uppercase', color: 'var(--graphite)', opacity: 0.8, marginBottom: 20 }}>
        -- supabase schema (public)
      </div>
      {LINES.map((line, i) => (
        <div
          key={i}
          className="schema-line"
          style={{ display: 'flex', gap: 16, alignItems: 'baseline' }}
        >
          <span style={{
            color: line.type === 'table' ? 'var(--editor-red)' :
                   line.type === 'absent' ? 'var(--graphite)' :
                   'var(--ink)',
            fontWeight: line.type === 'table' ? 500 : 400,
            paddingLeft: line.type !== 'table' ? '1.6em' : 0,
          }}>
            {line.code}
          </span>
          {line.comment && (
            <span style={{ color: 'var(--graphite)', opacity: 0.8, fontSize: '.78rem', letterSpacing: '.04em' }}>
              {line.comment}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
