'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useMotionSafe } from '@/components/ui/MotionSafe';

interface Post {
  id: string;
  bodyRaw: string;
  bodyFormatted: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export default function DashboardPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { reduceMotion } = useMotionSafe();

  useEffect(() => {
    let active = true;

    const fetchPosts = async () => {
      try {
        const res = await fetch('/api/posts');
        if (res.ok) {
          const data = await res.json();
          if (active) setPosts(data);
        } else {
          if (active) setError('Failed to fetch posts');
        }
      } catch {
        if (active) setError('An error occurred while loading posts');
      } finally {
        if (active) setIsLoading(false);
      }
    };

    fetchPosts();

    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    if (!confirm('Are you sure you want to delete this draft?')) return;

    try {
      const res = await fetch(`/api/posts?id=${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setPosts((prev) => prev.filter((post) => post.id !== id));
      } else {
        alert('Failed to delete post');
      }
    } catch {
      alert('Error deleting post');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#070B14] flex items-center justify-center text-[#93A5C4] font-mono">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div
      style={{
        transition: reduceMotion ? 'none' : 'opacity 0.2s ease-in-out',
      }}
      className="min-h-screen bg-[#070B14] text-[#E8EDF7] p-8"
    >
      <div className="max-w-5xl mx-auto flex flex-col gap-8">
        {/* Header Section */}
        <div className="flex justify-between items-center border-b border-[rgba(148,171,255,0.10)] pb-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold tracking-tight font-sans">
              Compose <span className="text-[#93A5C4] text-base font-normal">by raindeer.social</span>
            </h1>
            <p className="text-sm text-[#93A5C4]">Your BYOK LinkedIn content studio</p>
          </div>

          <Link
            href="/app/editor"
            className="px-4 py-2 bg-gradient-to-r from-[#1E40AF] to-[#3B82F6] hover:from-[#2563EB] hover:to-[#4D8DFF] rounded-lg text-sm font-semibold text-white shadow-md hover:shadow-[#4D8DFF]/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            + New Post
          </Link>
        </div>

        {/* Dashboard Grid / Main Content */}
        {error ? (
          <div className="bg-[#131D31] border border-[#F87171]/20 p-4 rounded-lg text-[#F87171] text-center text-sm font-mono">
            {error}
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-[#0D1524] border border-[rgba(148,171,255,0.10)] rounded-xl p-12 text-center flex flex-col items-center justify-center gap-4">
            <div className="text-4xl text-[#93A5C4]">📝</div>
            <div className="flex flex-col gap-1">
              <h3 className="font-semibold text-base">No posts yet</h3>
              <p className="text-sm text-[#93A5C4]">Write your first draft — takes less than 2 minutes.</p>
            </div>
            <Link
              href="/app/editor"
              className="mt-2 px-4 py-2 bg-[#131D31] hover:bg-[#1E3A8A]/30 border border-[rgba(148,171,255,0.22)] rounded-lg text-sm font-semibold transition"
            >
              Create Draft
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <h2 className="text-sm font-semibold text-[#93A5C4] uppercase tracking-wider">Your Drafts</h2>
            <div className="grid grid-cols-1 gap-4">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="bg-[#0D1524] hover:bg-[#131D31] border border-[rgba(148,171,255,0.10)] hover:border-[rgba(148,171,255,0.22)] p-5 rounded-xl flex justify-between items-center transition duration-200"
                >
                  <div className="flex flex-col gap-2 min-w-0 pr-8">
                    <p className="text-sm text-[#E8EDF7] font-sans truncate max-w-xl">
                      {post.bodyRaw || <span className="text-[#93A5C4]/40 italic">Empty draft</span>}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-[#93A5C4]">
                      <span className="bg-[#1E3A8A]/30 text-[#4D8DFF] px-2 py-0.5 rounded-full font-semibold uppercase font-mono tracking-wider">
                        {post.status}
                      </span>
                      <span className="font-mono">
                        Updated {new Date(post.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/app/editor?id=${post.id}`}
                      className="px-3.5 py-1.5 bg-[#131D31] hover:bg-[#2563EB] text-[#E8EDF7] rounded-lg text-xs font-semibold border border-[rgba(148,171,255,0.15)] transition"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={(e) => handleDelete(post.id, e)}
                      className="px-3.5 py-1.5 bg-transparent hover:bg-[#F87171]/10 text-[#F87171] rounded-lg text-xs font-semibold border border-[#F87171]/20 hover:border-[#F87171]/50 transition"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
