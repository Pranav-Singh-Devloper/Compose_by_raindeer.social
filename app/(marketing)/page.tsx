import Link from 'next/link';
import type { Metadata } from 'next';
import BlurText from '@/components/reactbits/BlurText';
import DecryptedText from '@/components/reactbits/DecryptedText';
import CountUp from '@/components/reactbits/CountUp';
import ScrollReveal from '@/components/reactbits/ScrollReveal';
import ExhibitSection from './ExhibitSection';
import SchemaAssembly from './SchemaAssembly';
import CaretLogo from '@/components/CaretLogo';
import DiffDemoCard from '@/components/DiffDemoCard';

export const metadata: Metadata = {
  title: 'Compose — by raindeer.social',
  description:
    'A free, open-source BYOK LinkedIn content studio. Write posts that sound like a person. Bring your own Groq key — no data stored, nothing logged.',
};

export default function MarketingPage() {
  return (
    <main
      className="min-h-screen overflow-x-hidden"
      style={{ background: 'var(--paper)', color: 'var(--ink)', fontFamily: 'var(--font-sans)' }}
    >

      {/* ── NAV */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(234,230,221,0.85)',
        backdropFilter: 'blur(14px)',
        borderBottom: '1px solid var(--hairline)',
      }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 74 }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'inherit' }}>
            <CaretLogo size={28} />
            <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.45rem', fontWeight: 500, color: 'var(--ink)', letterSpacing: '-0.015em' }}>
              Compose
            </span>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 34 }}>
            <Link href="/blog" style={{ color: 'var(--graphite)', textDecoration: 'none', fontSize: '.92rem', transition: 'color .2s' }}
              className="hover:text-ink">Blog</Link>
            <Link href="/security" style={{ color: 'var(--graphite)', textDecoration: 'none', fontSize: '.92rem', transition: 'color .2s' }}
              className="hover:text-ink">Security &amp; Trust</Link>
            <Link href="/app" style={{ color: 'var(--graphite)', textDecoration: 'none', fontSize: '.92rem', transition: 'color .2s' }}
              className="hover:text-ink">Launch app</Link>
          </div>
        </div>
      </nav>

      {/* ── HERO */}
      <header style={{ padding: '100px 0 80px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', position: 'relative', zIndex: 2 }}>
          
          <div style={{ display: 'flex', gap: 60, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap-reverse' }}>
            
            {/* Left Column: Hero Text & CTAs */}
            <div style={{ flex: 1, minWidth: '320px', maxWidth: '680px' }}>
              
              {/* Small Marginal Eyebrow Annotation */}
              <div style={{ marginBottom: 28, fontFamily: 'var(--font-mono)', fontSize: '.76rem', letterSpacing: '.05em', textTransform: 'uppercase', color: 'var(--editor-red)', fontWeight: 500 }}>
                ¶ editor&apos;s note: a writing tool for LinkedIn
              </div>

              {/* H1 Headline */}
              <h1 style={{
                fontFamily: 'var(--font-serif)',
                fontWeight: 400,
                fontSize: 'clamp(3rem, 6.8vw, 5.2rem)',
                lineHeight: 1.04,
                letterSpacing: '-0.025em',
                color: 'var(--ink)',
                marginBottom: 0,
              }}>
                <BlurText delay={130} baseDelay={150}>Everyone can tell </BlurText>
                <span style={{ fontStyle: 'italic', color: 'var(--editor-red)', display: 'inline-block' }}>
                  <BlurText delay={130} baseDelay={150 + 3 * 130}>it </BlurText>
                </span>
                <span style={{ fontStyle: 'italic', color: 'var(--editor-red)', display: 'inline-block' }}>
                  <DecryptedText text="was AI." className="" startDelay={700} speed={45} />
                </span>
              </h1>

              {/* Fold marker */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, margin: '36px 0 24px', maxWidth: 580 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '.8rem', letterSpacing: '.05em', color: 'var(--graphite)', whiteSpace: 'nowrap' }}>
                  <span style={{ color: 'var(--editor-red)', display: 'inline-block', animation: 'nudge 1.8s ease-in-out infinite' }}>▸</span> …see more
                </span>
                <span style={{ height: 1, flex: 1, background: 'linear-gradient(90deg, var(--hairline), transparent)' }} />
              </div>

              {/* Expanded copy (max 65ch measure) */}
              <p style={{ maxWidth: '62ch', fontSize: '1.16rem', lineHeight: 1.65, color: 'var(--ink)' }}>
                So Compose doesn&apos;t write like AI. It writes like you had ten more minutes and a good editor —{' '}
                <span style={{ color: 'var(--graphite)' }}>a real opinion, a specific only you know, sentences that don&apos;t all breathe the same length.</span>
                {' '}Then it shows you the exact line where LinkedIn cuts you off.
              </p>

              {/* CTAs */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginTop: 38, flexWrap: 'wrap' }}>
                <Link href="/app" style={{
                  background: 'var(--editor-red)', color: 'var(--paper)',
                  borderRadius: 6, padding: '12px 24px',
                  fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '.95rem',
                  textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 9,
                  transition: 'opacity .2s',
                }} className="hover:opacity-90">Launch the studio</Link>
                <Link href="/security" style={{
                  color: 'var(--graphite)',
                  fontFamily: 'var(--font-sans)', fontWeight: 500, fontSize: '.95rem',
                  textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 9,
                  transition: 'color .2s',
                }} className="hover:text-ink">Read the source →</Link>
              </div>

              {/* Fine print caption (mono) */}
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.76rem', letterSpacing: '.06em', color: 'var(--graphite)', textTransform: 'uppercase', marginTop: 24 }}>
                free forever · bring your own key · open source
              </div>

            </div>

            {/* Right Column: Signature live diff index card */}
            <div style={{ flexShrink: 0, width: '420px', display: 'flex', justifyContent: 'center' }}>
              <DiffDemoCard />
            </div>

          </div>

        </div>
      </header>

      {/* Divider */}
      <div style={{ height: 1, background: 'var(--hairline)', maxWidth: 1240, margin: '0 auto' }} />

      {/* ── EXHIBIT (client component for scroll-triggered underlines) */}
      <ExhibitSection />

      {/* Divider */}
      <div style={{ height: 1, background: 'var(--hairline)', maxWidth: 1240, margin: '0 auto' }} />

      {/* ── METHOD */}
      <section style={{ padding: '110px 0' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px' }}>
          <div style={{ marginBottom: 56 }}>
            <ScrollReveal>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.76rem', letterSpacing: '.18em', textTransform: 'uppercase', color: 'var(--editor-red)', fontWeight: 500 }}>
                ¶ THE METHOD
              </div>
            </ScrollReveal>
            <ScrollReveal delay={0.08}>
              <h2 style={{
                fontFamily: 'var(--font-serif)', fontWeight: 400,
                fontSize: 'clamp(2.1rem, 4.4vw, 3.4rem)',
                lineHeight: 1.04, letterSpacing: '-0.02em',
                maxWidth: '18ch', marginTop: 20,
              }}>
                Three passes between you <br />and the word <em style={{ fontStyle: 'italic', color: 'var(--editor-red)' }}>&quot;post.&quot;</em>
              </h2>
            </ScrollReveal>
          </div>

          <div style={{ borderTop: '1px solid var(--hairline)' }}>
            {[
              {
                no: '01',
                title: 'A specific, first.',
                desc: <>Compose won&apos;t write a word until it has one real detail only you could know. <b style={{ color: 'var(--ink)', fontWeight: 500 }}>Vague in, vague out</b> — so instead of inventing, it asks. No made-up numbers, no borrowed stories.</>,  
              },
              {
                no: '02',
                title: 'Three hooks. You pick.',
                desc: <>The first two lines decide{' '}
                  <span style={{ color: 'var(--editor-red)', fontWeight: 500 }}><CountUp to={80} suffix="%" className="" /></span>{' '}
                  of who keeps reading. <b style={{ color: 'var(--ink)', fontWeight: 500 }}>So you get three</b>, in different shapes — a confession, a contrarian jab, a hard number — and you keep the one that&apos;s true.</>,
              },
              {
                no: '03',
                title: 'The human-voice pass.',
                desc: <>A second read strips the tells — the even sentences, the hedging, the words no one says out loud — <b style={{ color: 'var(--ink)', fontWeight: 500 }}>and hands it back sounding like you</b>. Then the preview shows exactly where it clips.</>,
              },
            ].map((step, i) => (
              <ScrollReveal key={step.no} delay={i * 0.08}>
                <div style={{
                  display: 'grid', gridTemplateColumns: '90px 1fr',
                  gap: 40, padding: '40px 0', borderBottom: '1px solid var(--hairline)',
                  alignItems: 'baseline',
                }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1rem', color: 'var(--editor-red)', letterSpacing: '.05em', paddingTop: 6 }}>{step.no}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 40, alignItems: 'baseline' }}>
                    <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.7rem', fontWeight: 400, lineHeight: 1.1, letterSpacing: '-0.01em' }}>{step.title}</div>
                    <div style={{ color: 'var(--graphite)', fontSize: '1.06rem', lineHeight: 1.6 }}>{step.desc}</div>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Divider */}
      <div style={{ height: 1, background: 'var(--hairline)', maxWidth: 1240, margin: '0 auto' }} />

      {/* ── TRUST */}
      <section id="trust" style={{ padding: '110px 0' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.05fr', gap: 70, alignItems: 'start' }}>
            <div>
              <ScrollReveal>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.76rem', letterSpacing: '.18em', textTransform: 'uppercase', color: 'var(--editor-red)', fontWeight: 500 }}>
                  ¶ SECURITY &amp; TRUST
                </div>
              </ScrollReveal>
              <ScrollReveal delay={0.08}>
                <h2 style={{
                  fontFamily: 'var(--font-serif)', fontWeight: 400,
                  fontSize: 'clamp(2.1rem, 4.4vw, 3.4rem)',
                  lineHeight: 1.04, letterSpacing: '-0.02em', maxWidth: '18ch', marginTop: 20,
                }}>We can&apos;t leak your keys.</h2>
              </ScrollReveal>
              <ScrollReveal delay={0.16}>
                <p style={{ color: 'var(--graphite)', fontSize: '1.14rem', lineHeight: 1.62, marginTop: 22, maxWidth: '44ch' }}>
                  Your Groq and Tavily keys live in <b style={{ color: 'var(--ink)', fontWeight: 500 }}>your</b> browser, encrypted,
                  and pass through a relay that keeps no logs. Our database has nowhere to put them — because we never built the table.
                  Don&apos;t take our word for it:
                </p>
                <div style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <Link href="/security" style={{ color: 'var(--editor-red)', textDecoration: 'none', fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                    Read the full schema on GitHub →
                  </Link>
                  <span style={{ color: 'var(--graphite)', fontSize: '1rem', opacity: 0.75 }}>Or just open the network tab. We&apos;ll wait.</span>
                </div>
              </ScrollReveal>
            </div>

            {/* Schema assembly — client component */}
            <SchemaAssembly />
          </div>
        </div>
      </section>

      {/* Divider */}
      <div style={{ height: 1, background: 'var(--hairline)', maxWidth: 1240, margin: '0 auto' }} />

      {/* ── FREE */}
      <section style={{ padding: '110px 0' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px' }}>
          <ScrollReveal>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.76rem', letterSpacing: '.18em', textTransform: 'uppercase', color: 'var(--editor-red)', fontWeight: 500 }}>
              ¶ THE PRICE
            </div>
          </ScrollReveal>
          <ScrollReveal delay={0.08}>
            <h2 style={{
              fontFamily: 'var(--font-serif)', fontWeight: 400,
              fontSize: 'clamp(2.1rem, 4.4vw, 3.4rem)',
              lineHeight: 1.04, letterSpacing: '-0.02em', maxWidth: '18ch', marginTop: 20,
            }}>
              Free — and not the <em style={{ fontStyle: 'italic', color: 'var(--editor-red)' }}>trial</em> kind.
            </h2>
          </ScrollReveal>
          <ScrollReveal delay={0.16}>
            <p style={{ color: 'var(--graphite)', fontSize: '1.18rem', lineHeight: 1.6, marginTop: 24 }}>
              The AI is the expensive part of a tool like this. You already have it, free, from Groq — so there&apos;s no cost for us to hand you.
              No card. No paywall around the features that matter.{' '}
              <b style={{ color: 'var(--ink)', fontWeight: 500 }}>Bring your key, keep your money.</b>
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* ── FOOTER */}
      <footer style={{ borderTop: '1px solid var(--hairline)', padding: '56px 0 44px', marginTop: 40 }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 30 }}>
          <div>
            <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'inherit' }}>
              <CaretLogo size={26} />
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', fontWeight: 500, color: 'var(--ink)' }}>Compose</span>
            </Link>
            <div style={{ color: 'var(--graphite)', fontSize: '.94rem', marginTop: 10, maxWidth: '34ch', lineHeight: 1.5 }}>
              A writing tool for LinkedIn that sounds like a person. By raindeer.social.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 28 }}>
            <Link href="/blog" style={{ color: 'var(--graphite)', textDecoration: 'none', fontSize: '.92rem' }} className="hover:text-ink">Blog</Link>
            <Link href="/security" style={{ color: 'var(--graphite)', textDecoration: 'none', fontSize: '.92rem' }} className="hover:text-ink">Security</Link>
            <a href="https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social.git" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--graphite)', textDecoration: 'none', fontSize: '.92rem' }} className="hover:text-ink">GitHub</a>
            <Link href="/app" style={{ color: 'var(--graphite)', textDecoration: 'none', fontSize: '.92rem' }} className="hover:text-ink">Launch app</Link>
          </div>
        </div>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', marginTop: 34, fontFamily: 'var(--font-mono)', fontSize: '.72rem', letterSpacing: '.1em', color: 'var(--graphite)', opacity: 0.75 }}>
          © {new Date().getFullYear()} COMPOSE · OPEN SOURCE · MIT LICENSED · BUILT IN PUBLIC
        </div>
      </footer>

      <style>{`
        @keyframes nudge {
          0%,100% { transform: translateX(0); }
          50%      { transform: translateX(3px); }
        }
      `}</style>
    </main>
  );
}
