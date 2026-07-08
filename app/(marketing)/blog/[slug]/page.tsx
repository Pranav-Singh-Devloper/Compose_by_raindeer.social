import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { getPostBySlug, getAllPosts } from '@/lib/blog';
import { blogMdxComponents } from '@/components/blog/MarkdownRenderer';
import DotGrid from '@/components/DotGrid';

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

  // HowTo Schema (for company pages growth guide steps)
  let howToSchema: Record<string, unknown> | null = null;
  if (slug === 'why-company-pages-dont-grow-2026') {
    howToSchema = {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      'name': 'How to Grow a LinkedIn Brand Presence with the 3-Layer Growth Model',
      'description': 'A step-by-step B2B LinkedIn growth guide leveraging page infrastructure, employee advocacy, and thought leader ads.',
      'step': [
        {
          '@type': 'HowToStep',
          'name': 'Build the Page Foundation',
          'text': 'Use tagline keywords, fill every page field, categorization, and Services landing page to establish trust and win Bing/Google search.',
          'url': `${articleUrl}#layer-1-build-the-page-to-be-found-not-to-go-viral`
        },
        {
          '@type': 'HowToStep',
          'name': 'Empower Employee Advocacy Engine',
          'text': 'Provide raw material and optional story prompts for executives and employees instead of suppressed identical copy-paste posts.',
          'url': `${articleUrl}#layer-2-your-people-are-the-actual-engine`
        },
        {
          '@type': 'HowToStep',
          'name': 'Multiply with Paid thought leader ads',
          'text': 'Sponsor high-performing organic updates authored by employees and connection members to expand reach.',
          'url': `${articleUrl}#layer-3-paid-amplification-and-the-clever-2026-lever`
        }
      ]
    };
  }

  return (
    <main className="relative min-h-screen bg-[#070B14] overflow-hidden flex flex-col justify-between text-[#E8EDF7]">
      <DotGrid />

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
      {howToSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
        />
      )}

      {/* Reading Progress Bar (Compositor-only) */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-[#1E3A8A] z-50">
        <div
          className="h-full bg-gradient-to-r from-[#60A5FA] to-[#3B82F6] origin-left animate-[progress_linear_both]"
          style={{
            animationTimeline: 'scroll(root)',
          }}
        />
      </div>

      {/* Hero Header */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex justify-between items-center border-b border-[rgba(148,171,255,0.06)] bg-[#070B14]/40 backdrop-blur-md">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#1E40AF] to-[#4D8DFF] flex items-center justify-center font-bold text-white tracking-tighter">
            C
          </div>
          <span className="font-bold text-lg tracking-tight font-sans text-white">Compose</span>
        </Link>
        <nav className="flex items-center gap-6">
          <Link href="/blog" className="text-xs font-semibold text-[#4D8DFF] hover:text-[#60A5FA] transition">
            Blog Index
          </Link>
          <Link href="/security" className="text-xs font-semibold text-[#93A5C4] hover:text-white transition">
            Security &amp; Trust
          </Link>
          <Link
            href="/app"
            className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-[#1E40AF] to-[#3B82F6] hover:from-[#2563EB] hover:to-[#4D8DFF] text-xs font-bold text-white transition shadow-lg shadow-blue-500/10"
          >
            Launch App
          </Link>
        </nav>
      </header>

      {/* Content wrapper */}
      <article className="relative z-10 flex-1 max-w-3xl mx-auto px-6 py-16 w-full prose prose-invert font-sans">
        {/* Post title & metadata header */}
        <div className="space-y-4 mb-10 pb-8 border-b border-[rgba(148,171,255,0.10)]">
          <div className="flex items-center gap-3 text-xs font-mono text-[#93A5C4] uppercase">
            <span className="text-[#4D8DFF] font-semibold">{post.frontmatter.category}</span>
            <span>&bull;</span>
            <span>{post.frontmatter.readingTime}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight font-sans">
            {post.frontmatter.title}
          </h1>
          <div className="flex justify-between items-center text-xs text-[#93A5C4] font-mono pt-2">
            <span>By <a href="https://www.linkedin.com/in/pranav-singh-6126639b/" target="_blank" rel="noopener noreferrer" className="underline hover:text-white transition">{post.frontmatter.author}</a></span>
            <span>Published {new Date(post.frontmatter.publishedAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</span>
          </div>
        </div>

        {/* MDX Body contents compiled at build-time */}
        <div className="space-y-6 max-w-none text-[#93A5C4] font-sans text-sm sm:text-base leading-relaxed">
          <MDXRemote source={post.content} components={blogMdxComponents} />
        </div>

        {/* Dynamic Compose CTA callout */}
        <div className="bg-[#0D1524] border border-[rgba(148,171,255,0.12)] p-6 rounded-xl relative overflow-hidden flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mt-12 shadow-md shadow-[#070B14]">
          <div className="space-y-2">
            <h4 className="text-sm font-bold text-white">Optimize your post strategy, without losing your credentials</h4>
            <p className="text-xs text-[#93A5C4] max-w-md">
              Compose is the free, zero-trust B2B LinkedIn content studio. All API keys remain safely in your browser. Engineered odds, not guarantees.
            </p>
          </div>
          <Link
            href="/app"
            className="px-4 py-2 bg-gradient-to-r from-[#1E40AF] to-[#3B82F6] hover:from-[#2563EB] hover:to-[#4D8DFF] rounded-lg text-xs font-bold text-white transition whitespace-nowrap"
          >
            Launch Studio
          </Link>
        </div>
      </article>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 border-t border-[rgba(148,171,255,0.06)] flex flex-col sm:flex-row justify-between items-center gap-4 bg-[#070B14]/40 backdrop-blur-md text-[11px] text-[#93A5C4]">
        <span>&copy; {new Date().getFullYear()} Compose — by raindeer.social. MIT Licensed.</span>
        <div className="flex gap-4">
          <Link href="/security" className="hover:text-white transition">Security Details</Link>
          <a href="https://github.com/raindeer-social/compose" target="_blank" rel="noopener noreferrer" className="hover:text-white transition">GitHub</a>
        </div>
      </footer>
    </main>
  );
}
