'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import DotGrid from '@/components/DotGrid';
import SplitText from '@/components/reactbits/SplitText';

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
    // Load posts dynamically on client side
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
      } catch (err) {
        console.error('Failed to load blog posts', err);
      } finally {
        setLoading(false);
      }
    };
    loadPosts();
  }, []);

  const filteredPosts = selectedCategory === 'All'
    ? posts
    : posts.filter(p => p.category === selectedCategory);

  return (
    <main className="relative min-h-screen bg-[#070B14] overflow-hidden flex flex-col justify-between text-[#E8EDF7]">
      <DotGrid />

      {/* Hero Header */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex justify-between items-center border-b border-[rgba(148,171,255,0.06)] bg-[#070B14]/40 backdrop-blur-md">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#1E40AF] to-[#4D8DFF] flex items-center justify-center font-bold text-white tracking-tighter">
            C
          </div>
          <span className="font-bold text-lg tracking-tight font-sans text-white">Compose</span>
        </Link>
        <nav className="flex items-center gap-6">
          <Link href="/" className="text-xs font-semibold text-[#93A5C4] hover:text-white transition">
            Home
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

      {/* Main Section */}
      <section className="relative z-10 flex-1 max-w-5xl mx-auto px-6 py-16 w-full space-y-10">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white font-sans">
            <SplitText text="Research & Strategy Hub" />
          </h1>
          <p className="text-sm sm:text-base text-[#93A5C4] max-w-2xl leading-relaxed">
            Data-backed LinkedIn algorithm benchmarks, original strategy research, and practical playbooks. Written honestly, with zero guarantees.
          </p>
        </div>

        {/* Categories / Tabs Filter */}
        <div className="flex flex-wrap gap-2 border-b border-[rgba(148,171,255,0.06)] pb-4">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg border transition ${
                selectedCategory === cat
                  ? 'bg-[#1E3A8A]/25 border-[#3B82F6] text-white shadow-sm'
                  : 'bg-[#0D1524]/60 border-[rgba(148,171,255,0.08)] text-[#93A5C4] hover:text-white hover:border-[rgba(148,171,255,0.15)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Posts Grid */}
        {loading ? (
          <div className="text-[#93A5C4] font-mono text-xs">Loading articles...</div>
        ) : filteredPosts.length === 0 ? (
          <div className="text-[#93A5C4] font-sans text-sm">No articles published under this category yet.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredPosts.map((post) => (
              <Link
                href={`/blog/${post.slug}`}
                key={post.slug}
                className="group p-6 bg-[#0D1524]/60 hover:bg-[#131D31]/80 border border-[rgba(148,171,255,0.08)] hover:border-[rgba(148,171,255,0.20)] rounded-xl flex flex-col justify-between gap-6 transition duration-200"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-[10px] font-mono text-[#93A5C4] uppercase tracking-wider">
                    <span className="text-[#4D8DFF] font-semibold">{post.category}</span>
                    <span>&bull;</span>
                    <span>{post.readingTime}</span>
                  </div>
                  <h3 className="text-lg font-bold text-white group-hover:text-[#4D8DFF] transition duration-150 font-sans">
                    {post.title}
                  </h3>
                  <p className="text-xs text-[#93A5C4] leading-relaxed">
                    {post.description}
                  </p>
                </div>

                <div className="flex justify-between items-center border-t border-[rgba(148,171,255,0.06)] pt-4 mt-2 text-[10px] font-mono text-[#93A5C4]">
                  <span>By {post.author}</span>
                  <span>{new Date(post.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 border-t border-[rgba(148,171,255,0.06)] flex flex-col sm:flex-row justify-between items-center gap-4 bg-[#070B14]/40 backdrop-blur-md text-[11px] text-[#93A5C4]">
        <span>&copy; {new Date().getFullYear()} Compose — by raindeer.social. MIT Licensed.</span>
        <div className="flex gap-4">
          <Link href="/security" className="hover:text-white transition">Security Details</Link>
          <a href="https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social.git" target="_blank" rel="noopener noreferrer" className="hover:text-white transition">GitHub</a>
        </div>
      </footer>
    </main>
  );
}
