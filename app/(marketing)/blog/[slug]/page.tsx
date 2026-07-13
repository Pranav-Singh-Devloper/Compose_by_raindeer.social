import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { getPostBySlug, getAllPosts } from '@/lib/blog';
import { blogMdxComponents } from '@/components/blog/MarkdownRenderer';
import CaretLogo from '@/components/CaretLogo';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const posts = getAllPosts();
  return posts.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  const title = `${post.frontmatter.title} | Compose`;
  const url = `https://compose.raindeer.social/blog/${slug}`;

  return {
    title,
    description: post.frontmatter.description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description: post.frontmatter.description,
      url,
      type: 'article',
      publishedTime: post.frontmatter.publishedAt,
      authors: [post.frontmatter.author],
      tags: post.frontmatter.tags,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: post.frontmatter.description,
    },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  const articleUrl = `https://compose.raindeer.social/blog/${slug}`;

  // Structured schemas
  const authorSchema = {
    '@type': 'Person',
    'name': 'Pranav Singh',
    'jobTitle': 'Founder & CEO',
    'worksFor': {
      '@type': 'Organization',
      'name': 'raindeer.social',
      'url': 'https://compose.raindeer.social'
    },
    'sameAs': 'https://www.linkedin.com/in/pranav-singh-6126639b/'
  };

  const orgSchema = {
    '@type': 'Organization',
    'name': 'raindeer.social',
    'url': 'https://compose.raindeer.social',
    'logo': {
      '@type': 'ImageObject',
      'url': 'https://compose.raindeer.social/favicon.ico'
    }
  };

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    'mainEntityOfPage': {
      '@type': 'WebPage',
      '@id': articleUrl
    },
    'headline': post.frontmatter.title,
    'description': post.frontmatter.description,
    'datePublished': post.frontmatter.publishedAt,
    'dateModified': post.frontmatter.updatedAt || post.frontmatter.publishedAt,
    'author': authorSchema,
    'publisher': orgSchema
  };

  // FAQ Schema (1:1 with visible on-page FAQs)
  let faqSchema: Record<string, unknown> | null = null;
  if (slug === 'how-linkedin-works-2026') {
    faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      'mainEntity': [
        {
          '@type': 'Question',
          'name': 'Does posting time actually matter?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Yes, but timing is a tiebreaker, not magic. A strong post at an average time beats a weak post at the perfect time. Tuesday through Thursday mornings are typically recommended.'
          }
        },
        {
          '@type': 'Question',
          'name': 'Is Unicode formatting bad for reach?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Yes. Heavy styling can trigger spam classification gates and is completely unreadable by screen readers. Use bold or italics sparingly.'
          }
        },
        {
          '@type': 'Question',
          'name': 'How does the first ninety minutes impact my post?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'The first 60–90 minutes is the golden velocity window. Roughly 70 percent of a post\'s total reach is decided by how fast early readers engage.'
          }
        }
      ]
    };
  } else if (slug === 'why-company-pages-dont-grow-2026') {
    faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      'mainEntity': [
        {
          '@type': 'Question',
          'name': 'Why isn\'t my company page growing organically?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'LinkedIn page reach is capped to about 1.6 percent of page followers. The platform structurally deprioritizes page accounts in favor of personal peer-to-peer updates.'
          }
        },
        {
          '@type': 'Question',
          'name': 'Should I ask employees to copy-paste posts?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'No. Sharing identical copy-paste updates is actively suppressed by feed filters and reduces employee advocacy participation rates. Focus on helpful, unique personal reshare angles.'
          }
        },
        {
          '@type': 'Question',
          'name': 'What should we actually post from the page?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Use company pages as a credibility and trust foundation. Share Case Studies, product updates, milestones, and high-value materials optimized for saves.'
          }
        }
      ]
    };
  }

  return (
    <main style={{ background: 'var(--ink)', color: 'var(--paper)', minHeight: '100vh', fontFamily: 'var(--font-inter)' }}>

      {/* Structured Schema output */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}

      {/* Reading Progress Bar — compositor-only CSS scroll timeline */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 2, background: 'var(--hairline)', zIndex: 60 }}>
        <div
          style={{
            height: '100%',
            background: 'var(--editor-red)',
            transformOrigin: 'left',
            animationTimeline: 'scroll(root)' as string,
            animationName: 'progress',
            animationTimingFunction: 'linear',
            animationFillMode: 'both',
          }}
        />
      </div>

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
            <Link href="/blog" style={{ color: 'var(--editor-red)', textDecoration: 'none', fontSize: '.92rem' }}>← Blog</Link>
            <Link href="/security" style={{ color: 'var(--graphite)', textDecoration: 'none', fontSize: '.92rem' }} className="hover:text-ink">Security</Link>
            <Link href="/app" style={{ color: 'var(--graphite)', textDecoration: 'none', fontSize: '.92rem' }} className="hover:text-ink">Launch app</Link>
          </div>
        </div>
      </nav>

      {/* ── ARTICLE HERO */}
      <header style={{ padding: '80px 0 52px', borderBottom: '1px solid var(--hairline)' }}>
        <div style={{ maxWidth: 800, margin: '0 auto', padding: '0 40px' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.74rem', letterSpacing: '.05em', textTransform: 'uppercase', color: 'var(--editor-red)', fontWeight: 500, marginBottom: 24 }}>
            ¶ {post.frontmatter.category} · {post.frontmatter.readingTime}
          </div>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontWeight: 400, fontSize: 'clamp(2.1rem, 5vw, 3.8rem)', lineHeight: 1.05, letterSpacing: '-0.025em', color: 'var(--ink)', marginBottom: 28 }}>
            {post.frontmatter.title}
          </h1>
          <p style={{ color: 'var(--graphite)', fontSize: '1.18rem', lineHeight: 1.6, maxWidth: '58ch', marginBottom: 34 }}>
            {post.frontmatter.description}
          </p>
          <div style={{ display: 'flex', gap: 24, fontFamily: 'var(--font-mono)', fontSize: '.72rem', letterSpacing: '.04em', textTransform: 'uppercase', color: 'var(--graphite)', opacity: 0.8, alignItems: 'center' }}>
            <span>
              By{' '}
              <a href="https://www.linkedin.com/in/pranav-singh-6126639b/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ink)', textDecoration: 'underline' }}>
                {post.frontmatter.author}
              </a>
            </span>
            <span>·</span>
            <span>{new Date(post.frontmatter.publishedAt).toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
          </div>
        </div>
      </header>

      {/* ── ARTICLE BODY */}
      <article style={{ maxWidth: 800, margin: '0 auto', padding: '72px 40px 100px' }}>
        {/* MDX Body — compiled at build-time */}
        <div style={{
          fontSize: '1.08rem', lineHeight: 1.78,
          color: 'var(--ink)',
        }} className="blog-prose">
          <MDXRemote source={post.content} components={blogMdxComponents} />
        </div>

        {/* Compose CTA callout */}
        <div style={{
          marginTop: 80,
          background: 'var(--ink-panel)',
          border: '1px solid var(--hairline)',
          borderRadius: 12,
          padding: '40px 44px',
          display: 'flex', flexDirection: 'column', gap: 20,
        }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '.74rem', letterSpacing: '.05em', textTransform: 'uppercase', color: 'var(--editor-red)', fontWeight: 500 }}>¶ Try it yourself</div>
          <h4 style={{ fontFamily: 'var(--font-serif)', fontWeight: 400, fontSize: '1.6rem', letterSpacing: '-0.015em', lineHeight: 1.12, marginTop: 0, color: 'var(--ink)' }}>
            Optimize your posts without losing your credentials.
          </h4>
          <p style={{ color: 'var(--graphite)', fontSize: '1rem', lineHeight: 1.6, maxWidth: '44ch' }}>
            Compose is the free, zero-trust LinkedIn content studio. All API keys stay in your browser — nothing stored, nothing logged.
          </p>
          <Link href="/app" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'var(--editor-red)', color: 'var(--paper)',
            borderRadius: 6, padding: '12px 24px',
            fontWeight: 600, fontSize: '.95rem', textDecoration: 'none',
            width: 'max-content',
            transition: 'background 0.2s',
          }} className="hover:bg-[rgba(158,51,39,0.9)]">Launch the studio →</Link>
        </div>
      </article>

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
        .blog-prose h2, .blog-prose h3, .blog-prose h4 {
          font-family: var(--font-serif) !important;
          font-weight: 400;
          letter-spacing: -0.015em;
          color: var(--ink);
        }
        .blog-prose h2 { font-size: 1.9rem; margin: 2.4em 0 .8em; }
        .blog-prose h3 { font-size: 1.4rem; margin: 2em 0 .6em; }
        .blog-prose p  { margin-bottom: 1.4em; }
        .blog-prose a  { color: var(--editor-red); text-decoration: underline; }
        .blog-prose strong { color: var(--ink); }
        .blog-prose code { font-family: var(--font-mono); font-size: .9em; color: var(--ink); background: rgba(32,29,24,0.05); padding: 2px 6px; border-radius: 4px; }
        .blog-prose pre { background: var(--ink-panel); border: 1px solid var(--hairline); border-radius: 10px; padding: 22px 28px; overflow-x: auto; margin: 1.8em 0; }
        .blog-prose blockquote { border-left: 3px solid var(--editor-red); padding-left: 22px; color: var(--graphite); margin: 1.8em 0; font-style: italic; }
        .blog-prose ul, .blog-prose ol { padding-left: 1.6em; margin-bottom: 1.4em; }
        .blog-prose li { margin-bottom: .4em; }
      `}</style>
    </main>
  );
}
