'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import CaretLogo from '@/components/CaretLogo';

interface BlogPostMetadata {
  slug: string;
  title: string;
  description: string;
  category: string;
  readingTime: string;
  publishedAt: string;
  author: string;
  tags: string[];
}

const categories = ['All', 'Benchmarks', 'Strategy', 'Playbooks'];

export default function BlogIndexPage() {
  const [posts, setPosts] = useState<BlogPostMetadata[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  useEffect(() => {
    const loadPosts = async () => {
      try {
        const res = await fetch('/api/blog/posts');
        if (res.ok) {
          const data = await res.json();
          setPosts(data);
        }
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    loadPosts();
  }, []);

  const filteredPosts = selectedCategory === 'All'
    ? posts
    : posts.filter(p => p.category === selectedCategory);

  const [featured, ...rest] = filteredPosts;

  return (
    <main style={{ background: 'var(--paper)', color: 'var(--ink)', minHeight: '100vh', fontFamily: 'var(--font-sans)' }}>

      {/* ── NAV */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(234,230,221,0.85)', backdropFilter: 'blur(14px)',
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
            <Link href="/" style={{ color: 'var(--graphite)', textDecoration: 'none', fontSize: '.92rem' }} className="hover:text-ink">Home</Link>
            <Link href="/security" style={{ color: 'var(--graphite)', textDecoration: 'none', fontSize: '.92rem' }} className="hover:text-ink">Security &amp; Trust</Link>
            <Link href="/app" style={{ color: 'var(--graphite)', textDecoration: 'none', fontSize: '.92rem' }} className="hover:text-ink">Launch app</Link>
          </div>
        </div>
      </nav>

      {/* ── HERO */}
      <header style={{ padding: '80px 0 50px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', position: 'relative', zIndex: 2 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.76rem', letterSpacing: '.05em', textTransform: 'uppercase', color: 'var(--editor-red)', fontWeight: 500, marginBottom: 22 }}>
            ¶ RESEARCH &amp; STRATEGY HUB
          </div>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontWeight: 400, fontSize: 'clamp(2.6rem, 6vw, 5.2rem)', lineHeight: 1.02, letterSpacing: '-0.025em', maxWidth: '18ch', marginBottom: 26, color: 'var(--ink)' }}>
            Articles worth <em style={{ fontStyle: 'italic', color: 'var(--editor-red)' }}>reading.</em>
          </h1>
          <p style={{ color: 'var(--graphite)', fontSize: '1.14rem', maxWidth: '52ch', lineHeight: 1.6 }}>
            Data-backed LinkedIn benchmarks, original strategy research, and practical playbooks.
            Written honestly, with zero guarantees.
          </p>
        </div>
      </header>

      <div style={{ height: 1, background: 'var(--hairline)', maxWidth: 1240, margin: '0 auto' }} />

      {/* ── FILTER */}
      <div style={{ maxWidth: 1240, margin: '0 auto', padding: '28px 40px 0', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            style={{
              padding: '6px 16px', borderRadius: 100,
              border: `1px solid ${selectedCategory === cat ? 'var(--editor-red)' : 'var(--hairline)'}`,
              background: selectedCategory === cat ? 'rgba(158,51,39,.1)' : 'transparent',
              color: selectedCategory === cat ? 'var(--editor-red)' : 'var(--graphite)',
              fontFamily: 'var(--font-mono)', fontSize: '.72rem', letterSpacing: '.14em',
              textTransform: 'uppercase', cursor: 'pointer', transition: 'all .2s',
            }}
          >{cat}</button>
        ))}
      </div>

      {/* ── POSTS */}
      <section style={{ maxWidth: 1240, margin: '0 auto', padding: '48px 40px 120px' }}>
        {loading ? (
          <div style={{ color: 'var(--graphite)', fontFamily: 'var(--font-mono)', fontSize: '.82rem' }}>Loading…</div>
        ) : filteredPosts.length === 0 ? (
          <div style={{ color: 'var(--graphite)', fontSize: '.94rem' }}>No articles under this category yet.</div>
        ) : (
          <>
            {/* Featured */}
            {featured && (
              <Link href={`/blog/${featured.slug}`} style={{ textDecoration: 'none', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0, background: 'var(--ink-panel)', border: '1px solid var(--hairline)', borderRadius: 20, overflow: 'hidden', marginBottom: 48, transition: 'border-color .2s' }}
                className="featured-card">
                {/* Left: headline */}
                <div style={{ padding: '52px 52px 52px 52px', borderRight: '1px solid var(--hairline)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.68rem', letterSpacing: '.18em', textTransform: 'uppercase', color: 'var(--editor-red)', marginBottom: 20 }}>{featured.category}</div>
                    <h2 style={{ fontFamily: 'var(--font-serif)', fontWeight: 400, fontSize: 'clamp(1.8rem, 3.2vw, 2.6rem)', lineHeight: 1.08, letterSpacing: '-0.02em', color: 'var(--ink)', marginBottom: 22 }}>{featured.title}</h2>
                    <p style={{ color: 'var(--graphite)', fontSize: '1.02rem', lineHeight: 1.6, maxWidth: '38ch' }}>{featured.description}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 20, marginTop: 36, fontFamily: 'var(--font-mono)', fontSize: '.68rem', letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--graphite)', opacity: 0.8, alignItems: 'center' }}>
                    <span>{featured.readingTime}</span>
                    <span>·</span>
                    <span>{new Date(featured.publishedAt).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                </div>
                {/* Right: read-more */}
                <div style={{ padding: '52px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 12 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-sans)', fontWeight: 500, fontSize: '.98rem', color: 'var(--editor-red)' }}>
                    Read article →
                  </span>
                  {featured.tags.slice(0, 3).map(t => (
                    <span key={t} style={{ display: 'inline-block', fontFamily: 'var(--font-mono)', fontSize: '.65rem', letterSpacing: '.12em', textTransform: 'uppercase', color: 'var(--graphite)', opacity: 0.8, border: '1px solid var(--hairline)', borderRadius: 100, padding: '2px 9px', width: 'max-content' }}>{t}</span>
                  ))}
                </div>
              </Link>
            )}

            {/* Rest grid */}
            {rest.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 24 }}>
                {rest.map((post, i) => (
                  <Link key={post.slug} href={`/blog/${post.slug}`} style={{ textDecoration: 'none', background: 'var(--ink-panel)', border: '1px solid var(--hairline)', borderRadius: 16, padding: '38px 38px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 24, transition: 'border-color .2s', animationDelay: `${i * 80}ms` }}
                    className="post-card">
                    <div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.65rem', letterSpacing: '.18em', textTransform: 'uppercase', color: 'var(--editor-red)', marginBottom: 16 }}>{post.category}</div>
                      <h3 style={{ fontFamily: 'var(--font-serif)', fontWeight: 400, fontSize: '1.4rem', lineHeight: 1.12, letterSpacing: '-0.01em', color: 'var(--ink)', marginBottom: 14 }}>{post.title}</h3>
                      <p style={{ color: 'var(--graphite)', fontSize: '.94rem', lineHeight: 1.6 }}>{post.description}</p>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '.65rem', letterSpacing: '.08em', color: 'var(--graphite)', opacity: 0.8, borderTop: '1px solid var(--hairline)', paddingTop: 18 }}>
                      <span>{post.readingTime}</span>
                      <span>{new Date(post.publishedAt).toLocaleDateString('en', { month: 'short', year: 'numeric' })}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* ── FOOTER */}
      <footer style={{ borderTop: '1px solid var(--hairline)', padding: '36px 0' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, fontFamily: 'var(--font-mono)', fontSize: '.72rem', letterSpacing: '.1em', color: 'var(--graphite)', opacity: 0.75 }}>
          <span>© {new Date().getFullYear()} COMPOSE · OPEN SOURCE · MIT LICENSED</span>
          <div style={{ display: 'flex', gap: 24 }}>
            <Link href="/security" style={{ color: 'var(--graphite)', textDecoration: 'none' }} className="hover:text-ink">Security</Link>
            <a href="https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social.git" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--graphite)', textDecoration: 'none' }} className="hover:text-ink">GitHub</a>
          </div>
        </div>
      </footer>

      <style>{`
        .featured-card:hover { border-color: var(--line-strong) !important; }
        .post-card:hover { border-color: var(--line-strong) !important; }
      `}</style>
    </main>
  );
}
