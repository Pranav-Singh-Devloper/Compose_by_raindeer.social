import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import ScrollReveal from '@/components/reactbits/ScrollReveal';

export const metadata: Metadata = {
  title: 'Security & Trust — Compose by raindeer.social',
  description:
    'A verifiable breakdown of exactly how Compose handles (and cannot access) your API keys. Everything links to open-source code.',
};

type ClaimSrc = { href: string; label: string };

interface Claim {
  no: string;
  title: string;
  body: React.ReactNode;
  sources: ClaimSrc[];
  id?: string;
}

const CLAIMS: Claim[] = [
  {
    no: '01',
    title: 'Where your API keys live',
    body: (
      <>
        Your Groq and Tavily API keys are never sent to our servers for storage.
        They are encrypted using{' '}
        <strong style={{ color: 'var(--paper)' }}>WebCrypto (AES-GCM 256-bit with PBKDF2 key derivation)</strong>{' '}
        from your master passphrase, and stored solely inside your browser&apos;s local database (IndexedDB).
      </>
    ),
    sources: [
      {
        href: 'https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social/blob/main/lib/vault/vault.ts#L1-L631',
        label: 'lib/vault/vault.ts (L1–631)',
      },
    ],
  },
  {
    no: '02',
    title: 'The zero-log stateless proxy',
    body: (
      <>
        To bypass CORS limits, your browser-direct AI requests pass through a stateless relay on our server.
        The proxy forwards your request body verbatim, applies Upstash rate limiting, and returns the stream immediately.
        By construction:{' '}
        <strong style={{ color: 'var(--paper)' }}>no console.* calls, no request/response bodies captured, no tracing headers.</strong>
      </>
    ),
    sources: [
      {
        href: 'https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social/blob/main/lib/proxyHelper.ts#L13-L107',
        label: 'lib/proxyHelper.ts (L13–107)',
      },
      {
        href: 'https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social/blob/main/eslint.config.mjs#L16-L21',
        label: 'eslint.config.mjs (L16–21) — strict no-console build enforce',
      },
    ],
  },
  {
    no: '03',
    title: 'Encrypted LinkedIn connections',
    body: (
      <>
        When you authenticate with LinkedIn, the system encrypts your OAuth access and refresh tokens at the application layer
        using <strong style={{ color: 'var(--paper)' }}>AES-256-GCM with a unique 96-bit random IV per encryption</strong>.
        The master key lives strictly in server environment variables — never committed, never visible to any database users.
      </>
    ),
    sources: [
      {
        href: 'https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social/blob/main/lib/crypto.ts#L19-L55',
        label: 'lib/crypto.ts (L19–55)',
      },
    ],
  },
  {
    no: '04',
    title: 'No AI keys table — ever',
    body: (
      <>
        We have completely omitted an AI keys table or credentials column from our database schemas.{' '}
        <strong style={{ color: 'var(--paper)' }}>There is no server storage surface where your keys could be collected or stolen</strong>{' '}
        during a database breach. Don&apos;t take our word for it — read the schema.
      </>
    ),
    sources: [
      {
        href: 'https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social/blob/main/lib/db/schema.ts#L1-L101',
        label: 'lib/db/schema.ts (L1–101)',
      },
    ],
  },
  {
    no: '05',
    title: 'Transparent deletion & export',
    body: (
      <>
        You own your data. Download a complete JSON export of all draft/published posts, profiles, and audit log history at any time.
        When you delete your account, we{' '}
        <strong style={{ color: 'var(--paper)' }}>synchronously purge all database rows from Postgres</strong>,
        cancel all pending scheduled publish requests in Upstash QStash, and immediately sign you out.
      </>
    ),
    sources: [],
  },
  {
    no: '06',
    title: 'Unicode formatting honesty',
    id: 'accessibility',
    body: (
      <>
        Unicode text styling (like bold 𝐁 and italic 𝘐) uses mathematical alphanumeric characters.
        These are read character-by-character as math formulas by screen readers{' '}
        <strong style={{ color: 'var(--paper)' }}>(completely inaccessible to visually impaired members)</strong>{' '}
        and are not indexed correctly by LinkedIn search filters.
        We warn users inline when their formatting ratio exceeds 30%.
      </>
    ),
    sources: [],
  },
];

const THREATS = [
  {
    threat: 'Our DB breached',
    exposure: 'LinkedIn tokens (encrypted), drafts',
    mitigation: 'AES-256-GCM at app layer; master key not in DB; no AI keys exist to steal',
  },
  {
    threat: 'XSS in app',
    exposure: 'Could read IndexedDB keys',
    mitigation: "Strict CSP (default-src 'self', no third-party scripts on /app/*), no dangerouslySetInnerHTML, DOMPurify on AI output, dependency audit in CI",
  },
  {
    threat: 'Proxy compromise',
    exposure: 'In-flight keys during requests',
    mitigation: 'Open-source proxy code, minimal deps, no logging by construction; users may use session-only mode',
  },
  {
    threat: 'Malicious insider / us',
    exposure: 'Same as proxy',
    mitigation: 'Public code + reproducible claims; "verify, don\'t trust" positioning',
  },
];

export default function SecurityPage() {
  return (
    <main style={{ background: 'var(--ink)', color: 'var(--paper)', minHeight: '100vh', fontFamily: 'var(--font-inter)' }}>

      {/* ── NAV */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(11,11,13,0.72)', backdropFilter: 'blur(14px)',
        borderBottom: '1px solid var(--line)',
      }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 74 }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', fontFamily: 'var(--font-fraunces)', fontWeight: 500, fontSize: '1.35rem', letterSpacing: '-0.01em', color: 'var(--paper)' }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: 'linear-gradient(150deg,var(--blue),var(--blue-deep))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, color: '#fff', fontSize: '1rem', boxShadow: '0 0 24px rgba(46,107,255,.35)' }}>C</div>
            Compose
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 34 }}>
            <Link href="/" style={{ color: 'var(--paper-dim)', textDecoration: 'none', fontSize: '.92rem' }}>Home</Link>
            <Link href="/blog" style={{ color: 'var(--paper-dim)', textDecoration: 'none', fontSize: '.92rem' }}>Blog</Link>
            <Link href="/app" style={{ border: '1px solid var(--line-strong)', borderRadius: 100, padding: '9px 20px', color: 'var(--paper)', textDecoration: 'none', fontWeight: 500, fontSize: '.92rem' }}>Launch app</Link>
          </div>
        </div>
      </nav>

      {/* ── HERO */}
      <header style={{ padding: '90px 0 60px', borderBottom: '1px solid var(--line)' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px' }}>
          <div style={{ fontFamily: 'var(--font-spline-mono)', fontSize: '.72rem', letterSpacing: '.22em', textTransform: 'uppercase', color: 'var(--paper-dim)', marginBottom: 22 }}>
            <span style={{ color: 'var(--blue)' }}>◆</span> SECURITY &amp; TRUST
          </div>
          <h1 style={{ fontFamily: 'var(--font-fraunces)', fontWeight: 400, fontSize: 'clamp(2.8rem, 6.5vw, 5.6rem)', lineHeight: 1.02, letterSpacing: '-0.025em', maxWidth: '18ch', marginBottom: 28 }}>
            We can&apos;t leak your keys.
          </h1>
          <p style={{ color: 'var(--paper-dim)', fontSize: '1.14rem', lineHeight: 1.6, maxWidth: '60ch' }}>
            Compose is built on a &ldquo;verify, don&apos;t trust&rdquo; philosophy. Since you bring your own API keys, we engineered the platform so we can
            <strong style={{ color: 'var(--paper)' }}> never access or store them</strong>.
            All claims are open-source and verifiable directly from the codebase.
          </p>

          {/* Pledge card */}
          <div style={{
            marginTop: 52,
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 1,
            background: 'var(--line)',
            border: '1px solid var(--line)',
            borderRadius: 18,
            overflow: 'hidden',
          }}>
            {[
              { icon: '🔐', label: 'Client-side only', desc: 'Keys never touch our servers' },
              { icon: '📭', label: 'Zero logs',        desc: 'Proxy keeps no records' },
              { icon: '🗂️',  label: 'No keys table',    desc: 'Not in our DB schema, ever' },
            ].map(p => (
              <div key={p.label} style={{ background: 'var(--ink-panel)', padding: '34px 36px' }}>
                <div style={{ fontSize: '1.6rem', marginBottom: 12 }}>{p.icon}</div>
                <div style={{ fontFamily: 'var(--font-inter)', fontWeight: 600, fontSize: '1rem', color: 'var(--paper)', marginBottom: 6 }}>{p.label}</div>
                <div style={{ color: 'var(--paper-faint)', fontSize: '.9rem' }}>{p.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* ── CLAIMS */}
      <section style={{ maxWidth: 1240, margin: '0 auto', padding: '90px 40px 80px' }}>
        <div style={{ borderTop: '1px solid var(--line)' }}>
          {CLAIMS.map((claim, i) => (
            <ScrollReveal key={claim.no} delay={i * 0.06}>
              <div
                id={claim.id}
                style={{
                  display: 'grid', gridTemplateColumns: '90px 1fr',
                  gap: 40, padding: '48px 0',
                  borderBottom: '1px solid var(--line)',
                }}
              >
                <div style={{ fontFamily: 'var(--font-spline-mono)', fontSize: '1rem', color: 'var(--blue)', letterSpacing: '.05em', paddingTop: 4 }}>{claim.no}</div>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-fraunces)', fontWeight: 400, fontSize: '1.8rem', lineHeight: 1.1, letterSpacing: '-0.015em', marginBottom: 18 }}>{claim.title}</h2>
                  <p style={{ color: 'var(--paper-dim)', fontSize: '1.04rem', lineHeight: 1.68, marginBottom: claim.sources.length > 0 ? 22 : 0 }}>{claim.body}</p>
                  {claim.sources.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {claim.sources.map(src => (
                        <a key={src.href} href={src.href} target="_blank" rel="noopener noreferrer"
                          style={{ fontFamily: 'var(--font-spline-mono)', fontSize: '.78rem', letterSpacing: '.06em', color: 'var(--blue)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ opacity: .6 }}>↗</span> {src.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Divider */}
      <div style={{ height: 1, background: 'var(--line)', maxWidth: 1240, margin: '0 auto' }} />

      {/* ── THREAT MODEL TABLE */}
      <section style={{ maxWidth: 1240, margin: '0 auto', padding: '80px 40px 100px' }}>
        <ScrollReveal>
          <div style={{ fontFamily: 'var(--font-spline-mono)', fontSize: '.72rem', letterSpacing: '.22em', textTransform: 'uppercase', color: 'var(--paper-dim)', marginBottom: 22 }}>
            <span style={{ color: 'var(--blue)' }}>◆</span> THREAT MODEL
          </div>
          <h2 style={{ fontFamily: 'var(--font-fraunces)', fontWeight: 400, fontSize: 'clamp(2rem, 4vw, 3rem)', lineHeight: 1.08, letterSpacing: '-0.02em', marginBottom: 14 }}>
            Our evaluated security boundaries.
          </h2>
          <p style={{ color: 'var(--paper-dim)', fontSize: '1.02rem', lineHeight: 1.6, marginBottom: 44 }}>
            Mitigation systems for each known threat vector.
          </p>
        </ScrollReveal>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--line-strong)' }}>
                {['Threat', 'Exposure', 'Mitigation'].map(h => (
                  <th key={h} style={{
                    textAlign: 'left', padding: '12px 20px',
                    fontFamily: 'var(--font-spline-mono)', fontSize: '.68rem',
                    letterSpacing: '.18em', textTransform: 'uppercase',
                    color: 'var(--paper-faint)', fontWeight: 400,
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {THREATS.map((row, i) => (
                <ScrollReveal key={row.threat} delay={i * 0.05}>
                  <tr style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '22px 20px', fontWeight: 600, color: 'var(--paper)', fontSize: '.96rem', verticalAlign: 'top', whiteSpace: 'nowrap' }}>{row.threat}</td>
                    <td style={{ padding: '22px 20px', color: 'var(--paper-dim)', fontSize: '.92rem', lineHeight: 1.5, verticalAlign: 'top' }}>{row.exposure}</td>
                    <td style={{ padding: '22px 20px', color: 'var(--paper-dim)', fontSize: '.92rem', lineHeight: 1.5, verticalAlign: 'top' }}>{row.mitigation}</td>
                  </tr>
                </ScrollReveal>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── DISCLOSURE + FOOTER */}
      <footer style={{ borderTop: '1px solid var(--line)', padding: '40px 0 36px' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
          <span style={{ color: 'var(--paper-dim)', fontSize: '.94rem' }}>
            Responsible disclosure?{' '}
            <a href="mailto:security@raindeer.social" style={{ color: 'var(--blue)', textDecoration: 'none' }}>security@raindeer.social</a>
          </span>
          <div style={{ display: 'flex', gap: 24, fontFamily: 'var(--font-spline-mono)', fontSize: '.72rem', letterSpacing: '.1em', color: 'var(--paper-faint)' }}>
            <a href="https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social.git" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--paper-faint)', textDecoration: 'none' }}>GitHub</a>
            <Link href="/blog" style={{ color: 'var(--paper-faint)', textDecoration: 'none' }}>Blog</Link>
            <span>© {new Date().getFullYear()} Compose</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
