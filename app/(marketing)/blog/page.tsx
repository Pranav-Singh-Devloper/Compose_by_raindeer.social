'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

// NodeBackground is the ONE canvas per page — lazy-loaded, ssr:false
const NodeBackground = dynamic(() => import('@/components/NodeBackground'), { ssr: false });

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

export default function BlogIndexPage() {
  const [posts, setPosts] = useState<BlogPostMetadata[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [categories, setCategories] = useState<string[]>(['All']);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadPosts = async () => {
      try {
        const res = await fetch('/api/blog/posts');
        if (res.ok) {
          const data = await res.json();
          setPosts(data);
          const uniqueCats = new Set<string>();
          uniqueCats.add('All');
          data.forEach((p: BlogPostMetadata) => uniqueCats.add(p.category));
          setCategories(Array.from(uniqueCats));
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
            <Link href="/security" style={{ color: 'var(--paper-dim)', textDecoration: 'none', fontSize: '.92rem' }}>Security &amp; Trust</Link>
            <Link href="/app" style={{ border: '1px solid var(--line-strong)', borderRadius: 100, padding: '9px 20px', color: 'var(--paper)', textDecoration: 'none', fontWeight: 500, fontSize: '.92rem' }}>Launch app</Link>
          </div>
        </div>
      </nav>

      {/* ── HERO (with ONE canvas) */}
      <header style={{ padding: '100px 0 60px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
          <NodeBackground />
        </div>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', position: 'relative', zIndex: 2 }}>
          <div style={{ fontFamily: 'var(--font-spline-mono)', fontSize: '.72rem', letterSpacing: '.22em', textTransform: 'uppercase', color: 'var(--paper-dim)', marginBottom: 22 }}>
            <span style={{ color: 'var(--blue)' }}>◆</span> RESEARCH &amp; STRATEGY HUB
          </div>
          <h1 style={{ fontFamily: 'var(--font-fraunces)', fontWeight: 400, fontSize: 'clamp(2.6rem, 6vw, 5.2rem)', lineHeight: 1.02, letterSpacing: '-0.025em', maxWidth: '18ch', marginBottom: 26 }}>
            Articles worth <em style={{ fontStyle: 'italic', color: 'var(--blue)' }}>reading.</em>
          </h1>
          <p style={{ color: 'var(--paper-dim)', fontSize: '1.14rem', maxWidth: '52ch', lineHeight: 1.6 }}>
            Data-backed LinkedIn benchmarks, original strategy research, and practical playbooks.
            Written honestly, with zero guarantees.
          </p>
        </div>
      </header>

      <div style={{ height: 1, background: 'var(--line)', maxWidth: 1240, margin: '0 auto' }} />

      {/* ── FILTER */}
      <div style={{ maxWidth: 1240, margin: '0 auto', padding: '28px 40px 0', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            style={{
              padding: '6px 16px', borderRadius: 100,
              border: `1px solid ${selectedCategory === cat ? 'var(--blue)' : 'var(--line)'}`,
              background: selectedCategory === cat ? 'rgba(92,147,255,.12)' : 'transparent',
              color: selectedCategory === cat ? 'var(--blue)' : 'var(--paper-dim)',
              fontFamily: 'var(--font-spline-mono)', fontSize: '.72rem', letterSpacing: '.14em',
              textTransform: 'uppercase', cursor: 'pointer', transition: 'all .2s',
            }}
          >{cat}</button>
        ))}
      </div>

      {/* ── POSTS */}
      <section style={{ maxWidth: 1240, margin: '0 auto', padding: '48px 40px 120px' }}>
        {loading ? (
          <div style={{ color: 'var(--paper-faint)', fontFamily: 'var(--font-spline-mono)', fontSize: '.82rem' }}>Loading…</div>
        ) : filteredPosts.length === 0 ? (
          <div style={{ color: 'var(--paper-faint)', fontSize: '.94rem' }}>No articles under this category yet.</div>
        ) : (
          <>
            {/* Featured */}
            {featured && (
              <Link href={`/blog/${featured.slug}`} style={{ textDecoration: 'none', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0, background: 'var(--ink-panel)', border: '1px solid var(--line)', borderRadius: 20, overflow: 'hidden', marginBottom: 48, transition: 'border-color .2s' }}
                className="featured-card">
                {/* Left: headline */}
                <div style={{ padding: '52px 52px 52px 52px', borderRight: '1px solid var(--line)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontFamily: 'var(--font-spline-mono)', fontSize: '.68rem', letterSpacing: '.18em', textTransform: 'uppercase', color: 'var(--blue)', marginBottom: 20 }}>{featured.category}</div>
                    <h2 style={{ fontFamily: 'var(--font-fraunces)', fontWeight: 400, fontSize: 'clamp(1.8rem, 3.2vw, 2.6rem)', lineHeight: 1.08, letterSpacing: '-0.02em', color: 'var(--paper)', marginBottom: 22 }}>{featured.title}</h2>
                    <p style={{ color: 'var(--paper-dim)', fontSize: '1.02rem', lineHeight: 1.6, maxWidth: '38ch' }}>{featured.description}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 20, marginTop: 36, fontFamily: 'var(--font-spline-mono)', fontSize: '.68rem', letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--paper-faint)', alignItems: 'center' }}>
                    <span style={{ color: 'var(--paper-dim)' }}>{featured.readingTime}</span>
                    <span>·</span>
                    <span>{new Date(featured.publishedAt).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                </div>
                {/* Right: read-more */}
                <div style={{ padding: '52px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 12 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-inter)', fontWeight: 500, fontSize: '.98rem', color: 'var(--blue)' }}>
                    Read article →
                  </span>
                  {featured.tags.slice(0, 3).map(t => (
                    <span key={t} style={{ display: 'inline-block', fontFamily: 'var(--font-spline-mono)', fontSize: '.65rem', letterSpacing: '.12em', textTransform: 'uppercase', color: 'var(--paper-faint)', border: '1px solid var(--line)', borderRadius: 100, padding: '2px 9px', width: 'max-content' }}>{t}</span>
                  ))}
                </div>
              </Link>
            )}

            {/* Rest grid */}
            {rest.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 24 }}>
                {rest.map((post, i) => (
                  <Link key={post.slug} href={`/blog/${post.slug}`} style={{ textDecoration: 'none', background: 'var(--ink-panel)', border: '1px solid var(--line)', borderRadius: 16, padding: '38px 38px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 24, transition: 'border-color .2s', animationDelay: `${i * 80}ms` }}
                    className="post-card animate-fade-in-up">
                    <div>
                      <div style={{ fontFamily: 'var(--font-spline-mono)', fontSize: '.65rem', letterSpacing: '.18em', textTransform: 'uppercase', color: 'var(--blue)', marginBottom: 16 }}>{post.category}</div>
                      <h3 style={{ fontFamily: 'var(--font-fraunces)', fontWeight: 400, fontSize: '1.4rem', lineHeight: 1.12, letterSpacing: '-0.01em', color: 'var(--paper)', marginBottom: 14 }}>{post.title}</h3>
                      <p style={{ color: 'var(--paper-dim)', fontSize: '.94rem', lineHeight: 1.6 }}>{post.description}</p>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-spline-mono)', fontSize: '.65rem', letterSpacing: '.08em', color: 'var(--paper-faint)', borderTop: '1px solid var(--line)', paddingTop: 18 }}>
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
      <footer style={{ borderTop: '1px solid var(--line)', padding: '36px 0' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '0 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, fontFamily: 'var(--font-spline-mono)', fontSize: '.72rem', letterSpacing: '.1em', color: 'var(--paper-faint)' }}>
          <span>© {new Date().getFullYear()} COMPOSE · OPEN SOURCE · MIT LICENSED</span>
          <div style={{ display: 'flex', gap: 24 }}>
            <Link href="/security" style={{ color: 'var(--paper-faint)', textDecoration: 'none' }}>Security</Link>
            <a href="https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social.git" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--paper-faint)', textDecoration: 'none' }}>GitHub</a>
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
