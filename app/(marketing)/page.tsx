import React from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import type { Metadata } from 'next';
import BlurText from '@/components/reactbits/BlurText';
import DecryptedText from '@/components/reactbits/DecryptedText';
import CountUp from '@/components/reactbits/CountUp';
import ScrollReveal from '@/components/reactbits/ScrollReveal';
import ExhibitSection from './ExhibitSection';
import SchemaAssembly from './SchemaAssembly';

export const metadata: Metadata = {
  title: 'Compose — by raindeer.social',
  description:
    'A free, open-source BYOK LinkedIn content studio. Write posts that sound like a person. Bring your own Groq key — no data stored, nothing logged.',
};

// NodeBackground is the ONE canvas per page — lazy-loaded, ssr:false
const NodeBackground = dynamic(() => import('@/components/NodeBackground'), {
  ssr: false,
});

export default function MarketingPage() {
  return (
    <main
      className="min-h-screen overflow-x-hidden"
      style={{ background: 'var(--ink)', color: 'var(--paper)', fontFamily: 'var(--font-inter)' }}
    >

      {/* ── NAV */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(11,11,13,0.72)',
        backdropFilter: 'blur(14px)',
        borderBottom: '1px solid var(--line)',
      }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 74 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontFamily: 'var(--font-fraunces)', fontWeight: 500, fontSize: '1.35rem', letterSpacing: '-0.01em' }}>
            <div style={{
              width: 30, height: 30, borderRadius: 8,
              background: 'linear-gradient(150deg,var(--blue),var(--blue-deep))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 600, color: '#fff', fontSize: '1rem',
              boxShadow: '0 0 24px rgba(46,107,255,.35)',
            }}>C</div>
            Compose
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 34 }}>
            <Link href="/blog" style={{ color: 'var(--paper-dim)', textDecoration: 'none', fontSize: '.92rem', transition: 'color .2s' }}
              className="hover:text-paper">Blog</Link>
            <Link href="/security" style={{ color: 'var(--paper-dim)', textDecoration: 'none', fontSize: '.92rem', transition: 'color .2s' }}
              className="hover:text-paper">Security &amp; Trust</Link>
            <Link href="/app" style={{
              border: '1px solid var(--line-strong)', borderRadius: 100, padding: '9px 20px',
              color: 'var(--paper)', textDecoration: 'none', fontWeight: 500, fontSize: '.92rem',
              transition: 'border-color .2s, background .2s',
            }} className="nav-cta">Launch app</Link>
          </div>
        </div>
      </nav>

      {/* ── HERO */}
      <header style={{ padding: '120px 0 80px', position: 'relative', overflow: 'hidden' }}>
        {/* ONE canvas background — lazy loaded */}
        <div style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
          <NodeBackground />
        </div>

        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', position: 'relative', zIndex: 2 }}>
          {/* Eyebrow label */}
          <div style={{ marginBottom: 44, fontFamily: 'var(--font-spline-mono)', fontSize: '.72rem', letterSpacing: '.22em', textTransform: 'uppercase', color: 'var(--paper-dim)' }}
            className="animate-fade-in-up [animation-delay:100ms]">
            <span style={{ color: 'var(--blue)' }}>◆</span> COMPOSE — A WRITING TOOL FOR LINKEDIN
          </div>

          {/* H1 with blur-in words + decrypt on "was AI." */}
          <h1 style={{
            fontFamily: 'var(--font-fraunces)',
            fontWeight: 400,
            fontSize: 'clamp(3.4rem, 8.2vw, 7.2rem)',
            lineHeight: .98,
            letterSpacing: '-0.025em',
            maxWidth: '15ch',
            marginBottom: 0,
          }}>
            <BlurText delay={130} baseDelay={150}>Everyone can tell </BlurText>
            <span style={{ fontStyle: 'italic', color: 'var(--blue)' }}>
              <BlurText delay={130} baseDelay={150 + 3 * 130}>it </BlurText>
            </span>
            <span style={{ fontStyle: 'italic', color: 'var(--blue)' }}>
              <DecryptedText text="was AI." className="" startDelay={700} speed={45} />
            </span>
          </h1>

          {/* Fold marker */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, margin: '46px 0 30px', maxWidth: 760 }}
            className="animate-fade-in-up [animation-delay:1100ms]">
            <span style={{ fontFamily: 'var(--font-spline-mono)', fontSize: '.8rem', letterSpacing: '.05em', color: 'var(--paper-faint)', whiteSpace: 'nowrap' }}>
              <span style={{ color: 'var(--blue)', display: 'inline-block', animation: 'nudge 1.8s ease-in-out infinite' }}>▸</span> …see more
            </span>
            <span style={{ height: 1, flex: 1, background: 'linear-gradient(90deg, var(--line-strong), transparent)' }} />
          </div>

          {/* Expanded copy */}
          <p style={{ maxWidth: 620, fontSize: '1.24rem', lineHeight: 1.62, color: 'var(--paper)' }}
            className="animate-fade-in-up [animation-delay:1350ms]">
            So Compose doesn&apos;t write like AI. It writes like you had ten more minutes and a good editor —{' '}
            <span style={{ color: 'var(--paper-dim)' }}>a real opinion, a specific only you know, sentences that don&apos;t all breathe the same length.</span>
            {' '}Then it shows you the exact line where LinkedIn cuts you off.
          </p>

          {/* CTAs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 44, flexWrap: 'wrap' }}
            className="animate-fade-in-up [animation-delay:1550ms]">
            <Link href="/app" style={{
              background: 'var(--paper)', color: 'var(--ink)',
              borderRadius: 10, padding: '14px 26px',
              fontFamily: 'var(--font-inter)', fontWeight: 500, fontSize: '.98rem',
              textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 9,
              transition: 'transform .2s, box-shadow .2s',
              position: 'relative', overflow: 'hidden',
            }} className="btn-primary">Launch the studio</Link>
            <Link href="/security" style={{
              color: 'var(--paper)', border: '1px solid var(--line-strong)',
              borderRadius: 10, padding: '14px 26px',
              fontFamily: 'var(--font-inter)', fontWeight: 500, fontSize: '.98rem',
              textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 9,
              transition: 'border-color .2s, color .2s',
            }} className="hover:border-blue hover:text-blue">Read the source →</Link>
          </div>

          {/* Fine print */}
          <div style={{ fontFamily: 'var(--font-spline-mono)', fontSize: '.76rem', letterSpacing: '.08em', color: 'var(--paper-faint)', marginTop: 26 }}
            className="animate-fade-in-up [animation-delay:1700ms]">
            <b style={{ color: 'var(--paper-dim)', fontWeight: 400 }}>FREE FOREVER</b> · BRING YOUR OWN KEY · OPEN SOURCE
          </div>
        </div>
      </header>

      {/* Divider */}
      <div style={{ height: 1, background: 'var(--line)', maxWidth: 1240, margin: '0 auto' }} />

      {/* ── EXHIBIT (client component for scroll-triggered underlines) */}
      <ExhibitSection />

      {/* Divider */}
      <div style={{ height: 1, background: 'var(--line)', maxWidth: 1240, margin: '0 auto' }} />

      {/* ── METHOD */}
      <section style={{ padding: '110px 0' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px' }}>
          <div style={{ marginBottom: 56 }}>
            <ScrollReveal>
              <div style={{ fontFamily: 'var(--font-spline-mono)', fontSize: '.72rem', letterSpacing: '.22em', textTransform: 'uppercase', color: 'var(--paper-dim)' }}>
                <span style={{ color: 'var(--blue)' }}>◆</span> THE METHOD
              </div>
            </ScrollReveal>
            <ScrollReveal delay={0.08}>
              <h2 style={{
                fontFamily: 'var(--font-fraunces)', fontWeight: 400,
                fontSize: 'clamp(2.1rem, 4.4vw, 3.4rem)',
                lineHeight: 1.04, letterSpacing: '-0.02em',
                maxWidth: '18ch', marginTop: 20,
              }}>
                Three passes between you <br />and the word <em style={{ fontStyle: 'italic', color: 'var(--blue)' }}>&quot;post.&quot;</em>
              </h2>
            </ScrollReveal>
          </div>

          <div style={{ borderTop: '1px solid var(--line)' }}>
            {[
              {
                no: '01',
                title: 'A specific, first.',
                desc: <>Compose won&apos;t write a word until it has one real detail only you could know. <b style={{ color: 'var(--paper)', fontWeight: 500 }}>Vague in, vague out</b> — so instead of inventing, it asks. No made-up numbers, no borrowed stories.</>,  
              },
              {
                no: '02',
                title: 'Three hooks. You pick.',
                desc: <>The first two lines decide{' '}
                  <span style={{ color: 'var(--blue)', fontWeight: 500 }}><CountUp to={80} suffix="%" className="" /></span>{' '}
                  of who keeps reading. <b style={{ color: 'var(--paper)', fontWeight: 500 }}>So you get three</b>, in different shapes — a confession, a contrarian jab, a hard number — and you keep the one that&apos;s true.</>,
              },
              {
                no: '03',
                title: 'The human-voice pass.',
                desc: <>A second read strips the tells — the even sentences, the hedging, the words no one says out loud — <b style={{ color: 'var(--paper)', fontWeight: 500 }}>and hands it back sounding like you</b>. Then the preview shows exactly where it clips.</>,
              },
            ].map((step, i) => (
              <ScrollReveal key={step.no} delay={i * 0.08}>
                <div style={{
                  display: 'grid', gridTemplateColumns: '90px 1fr',
                  gap: 40, padding: '40px 0', borderBottom: '1px solid var(--line)',
                  alignItems: 'baseline',
                }}>
                  <div style={{ fontFamily: 'var(--font-spline-mono)', fontSize: '1rem', color: 'var(--blue)', letterSpacing: '.05em', paddingTop: 6 }}>{step.no}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 40, alignItems: 'baseline' }}>
                    <div style={{ fontFamily: 'var(--font-fraunces)', fontSize: '1.7rem', fontWeight: 400, lineHeight: 1.1, letterSpacing: '-0.01em' }}>{step.title}</div>
                    <div style={{ color: 'var(--paper-dim)', fontSize: '1.06rem', lineHeight: 1.6 }}>{step.desc}</div>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Divider */}
      <div style={{ height: 1, background: 'var(--line)', maxWidth: 1240, margin: '0 auto' }} />

      {/* ── TRUST */}
      <section id="trust" style={{ padding: '110px 0' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.05fr', gap: 70, alignItems: 'start' }}>
            <div>
              <ScrollReveal>
                <div style={{ fontFamily: 'var(--font-spline-mono)', fontSize: '.72rem', letterSpacing: '.22em', textTransform: 'uppercase', color: 'var(--paper-dim)' }}>
                  <span style={{ color: 'var(--blue)' }}>◆</span> SECURITY &amp; TRUST
                </div>
              </ScrollReveal>
              <ScrollReveal delay={0.08}>
                <h2 style={{
                  fontFamily: 'var(--font-fraunces)', fontWeight: 400,
                  fontSize: 'clamp(2.1rem, 4.4vw, 3.4rem)',
                  lineHeight: 1.04, letterSpacing: '-0.02em', maxWidth: '18ch', marginTop: 20,
                }}>We can&apos;t leak your keys.</h2>
              </ScrollReveal>
              <ScrollReveal delay={0.16}>
                <p style={{ color: 'var(--paper-dim)', fontSize: '1.14rem', lineHeight: 1.62, marginTop: 22, maxWidth: '44ch' }}>
                  Your Groq and Tavily keys live in <b style={{ color: 'var(--paper)', fontWeight: 500 }}>your</b> browser, encrypted,
                  and pass through a relay that keeps no logs. Our database has nowhere to put them — because we never built the table.
                  Don&apos;t take our word for it:
                </p>
                <div style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <Link href="/security" style={{ color: 'var(--blue)', textDecoration: 'none', fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                    Read the full schema on GitHub →
                  </Link>
                  <span style={{ color: 'var(--paper-faint)', fontSize: '1rem' }}>Or just open the network tab. We&apos;ll wait.</span>
                </div>
              </ScrollReveal>
            </div>

            {/* Schema assembly — client component */}
            <SchemaAssembly />
          </div>
        </div>
      </section>

      {/* Divider */}
      <div style={{ height: 1, background: 'var(--line)', maxWidth: 1240, margin: '0 auto' }} />

      {/* ── FREE */}
      <section style={{ padding: '110px 0' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px' }}>
          <ScrollReveal>
            <div style={{ fontFamily: 'var(--font-spline-mono)', fontSize: '.72rem', letterSpacing: '.22em', textTransform: 'uppercase', color: 'var(--paper-dim)' }}>
              <span style={{ color: 'var(--blue)' }}>◆</span> THE PRICE
            </div>
          </ScrollReveal>
          <ScrollReveal delay={0.08}>
            <h2 style={{
              fontFamily: 'var(--font-fraunces)', fontWeight: 400,
              fontSize: 'clamp(2.1rem, 4.4vw, 3.4rem)',
              lineHeight: 1.04, letterSpacing: '-0.02em', maxWidth: '18ch', marginTop: 20,
            }}>
              Free — and not the <em style={{ fontStyle: 'italic', color: 'var(--blue)' }}>trial</em> kind.
            </h2>
          </ScrollReveal>
          <ScrollReveal delay={0.16}>
            <p style={{ color: 'var(--paper-dim)', fontSize: '1.18rem', lineHeight: 1.6, marginTop: 24 }}>
              The AI is the expensive part of a tool like this. You already have it, free, from Groq — so there&apos;s no cost for us to hand you.
              No card. No paywall around the features that matter.{' '}
              <b style={{ color: 'var(--paper)', fontWeight: 500 }}>Bring your key, keep your money.</b>
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* ── FOOTER */}
      <footer style={{ borderTop: '1px solid var(--line)', padding: '56px 0 44px', marginTop: 40 }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 30 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-fraunces)', fontSize: '1.5rem', fontWeight: 500, letterSpacing: '-0.01em' }}>Compose</div>
            <div style={{ color: 'var(--paper-dim)', fontSize: '.94rem', marginTop: 8, maxWidth: '34ch', lineHeight: 1.5 }}>
              A writing tool for LinkedIn that sounds like a person. By raindeer.social.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 28 }}>
            <Link href="/blog" style={{ color: 'var(--paper-dim)', textDecoration: 'none', fontSize: '.92rem' }}>Blog</Link>
            <Link href="/security" style={{ color: 'var(--paper-dim)', textDecoration: 'none', fontSize: '.92rem' }}>Security</Link>
            <a href="https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social.git" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--paper-dim)', textDecoration: 'none', fontSize: '.92rem' }}>GitHub</a>
            <Link href="/app" style={{ color: 'var(--paper-dim)', textDecoration: 'none', fontSize: '.92rem' }}>Launch app</Link>
          </div>
        </div>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', marginTop: 34, fontFamily: 'var(--font-spline-mono)', fontSize: '.72rem', letterSpacing: '.1em', color: 'var(--paper-faint)' }}>
          © {new Date().getFullYear()} COMPOSE · OPEN SOURCE · MIT LICENSED · BUILT IN PUBLIC
        </div>
      </footer>

      <style>{`
        @keyframes nudge {
          0%,100% { transform: translateX(0); }
          50%      { transform: translateX(3px); }
        }
        .btn-primary::after {
          content: '';
          position: absolute;
          top: 0; left: -120%; width: 60%; height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.6), transparent);
          transform: skewX(-20deg);
          animation: shine 3.5s ease-in-out infinite;
        }
        @keyframes shine {
          0%,60%  { left: -120%; }
          80%,100%{ left: 160%;  }
        }
        @media (prefers-reduced-motion: reduce) {
          .btn-primary::after { animation: none !important; }
        }
      `}</style>
    </main>
  );
}
