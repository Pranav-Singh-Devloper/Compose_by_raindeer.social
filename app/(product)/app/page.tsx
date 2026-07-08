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
  liPostUrn?: string | null;
  failReason?: string | null;
  failDetail?: string | null;
  scheduledAt?: string | null;
  qstashMessageId?: string | null;
}

/* ── Status badge ─────────────────────────── */
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    draft:      { label: 'Draft',      cls: 'bg-blue/10 text-blue border-blue/20' },
    scheduled:  { label: 'Scheduled',  cls: 'bg-amber/10 text-amber border-amber/20' },
    publishing: { label: 'Publishing', cls: 'bg-blue/10 text-blue border-blue/20' },
    published:  { label: 'Published',  cls: 'bg-green/10 text-green border-green/20' },
    failed:     { label: 'Failed',     cls: 'bg-red/10 text-red border-red/20' },
  };
  const s = map[status] ?? { label: status, cls: 'bg-ink-raised text-paper-dim border-line' };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono text-[10px] uppercase tracking-wider font-semibold ${s.cls}`}>
      {status === 'publishing' && (
        <span className="w-1.5 h-1.5 border border-t-transparent rounded-full animate-spin" />
      )}
      {s.label}
    </span>
  );
}

/* ── Post Row ────────────────────────────── */
interface PostRowProps {
  post: Post;
  retryingIds: Record<string, boolean>;
  onRetry: (id: string, e: React.MouseEvent) => void;
  onCancelSchedule: (id: string, e: React.MouseEvent) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  reduceMotion: boolean;
}

function PostRow({ post, retryingIds, onRetry, onCancelSchedule, onDelete, reduceMotion }: PostRowProps) {
  const gcalUrl = post.scheduledAt ? (() => {
    const toGCalDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const start = toGCalDate(new Date(post.scheduledAt!));
    const end = toGCalDate(new Date(new Date(post.scheduledAt!).getTime() + 30 * 60 * 1000));
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Publish post to LinkedIn')}&dates=${start}/${end}&details=${encodeURIComponent(post.bodyRaw || '')}`;
  })() : null;

  return (
    <div
      className="group bg-ink-panel hover:bg-ink-raised border border-line hover:border-line-strong rounded-xl p-5 flex justify-between items-center gap-4 transition-all duration-200"
      style={{ transition: reduceMotion ? 'none' : undefined }}
    >
      {/* Left: content */}
      <div className="flex flex-col gap-2 min-w-0 flex-1">
        <p className="text-sm text-paper font-sans truncate leading-snug">
          {post.bodyRaw || (
            <span className="text-paper-faint italic font-mono">Empty draft</span>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={post.status} />

          {post.status === 'scheduled' && post.scheduledAt && (
            <span className="font-mono text-amber text-[11px]">
              🕒 {new Date(post.scheduledAt).toLocaleString([], {
                weekday: 'short', month: 'short', day: 'numeric',
                hour: 'numeric', minute: '2-digit',
              })}
            </span>
          )}

          {post.status === 'published' && post.liPostUrn && (
            <a
              href={`https://www.linkedin.com/feed/update/${post.liPostUrn}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-green hover:text-green/80 flex items-center gap-1 font-semibold text-[11px] font-mono transition"
              onClick={(e) => e.stopPropagation()}
            >
              View Live Post ↗
            </a>
          )}

          {post.status === 'failed' && post.failReason && (
            <span
              className="text-red/70 text-[11px] font-mono cursor-help underline decoration-dotted"
              title={post.failDetail || 'Click retry to publish again.'}
            >
              ({post.failReason === 'auth' ? 'Auth expired' : post.failReason === 'rate_limited' ? 'Rate limited' : 'API error'})
            </span>
          )}

          {post.status === 'scheduled' && gcalUrl && (
            <a
              href={gcalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue hover:text-blue/80 flex items-center gap-1 font-semibold text-[11px] font-mono transition"
              onClick={(e) => e.stopPropagation()}
            >
              📅 Add to Calendar ↗
            </a>
          )}

          <span className="font-mono text-paper-faint text-[11px]">
            Updated {new Date(post.updatedAt).toLocaleDateString()}
          </span>
        </div>
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {post.status === 'failed' && (
          <button
            type="button"
            onClick={(e) => onRetry(post.id, e)}
            disabled={retryingIds[post.id]}
            className="px-3 py-1.5 bg-blue/10 hover:bg-blue/20 text-blue rounded-lg text-xs font-semibold border border-blue/20 transition cursor-pointer disabled:opacity-50"
          >
            {retryingIds[post.id] ? 'Retrying…' : 'Retry'}
          </button>
        )}
        {post.status === 'scheduled' && (
          <button
            type="button"
            onClick={(e) => onCancelSchedule(post.id, e)}
            className="px-3 py-1.5 bg-transparent hover:bg-red/10 text-red rounded-lg text-xs font-semibold border border-red/20 hover:border-red/40 transition cursor-pointer"
          >
            Cancel
          </button>
        )}
        {post.status !== 'published' && post.status !== 'publishing' && (
          <Link
            href={`/app/editor?id=${post.id}`}
            className="px-3 py-1.5 bg-ink hover:bg-ink-raised text-paper rounded-lg text-xs font-semibold border border-line hover:border-line-strong transition"
          >
            {post.status === 'scheduled' ? 'Reschedule' : 'Edit'}
          </Link>
        )}
        {post.status !== 'publishing' && (
          <button
            type="button"
            onClick={(e) => onDelete(post.id, e)}
            className="px-3 py-1.5 bg-transparent hover:bg-red/10 text-red rounded-lg text-xs font-semibold border border-red/20 hover:border-red/40 transition cursor-pointer"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}

/* ── Schedule view ───────────────────────── */
interface ScheduleViewProps {
  posts: Post[];
  retryingIds: Record<string, boolean>;
  onRetry: (id: string, e: React.MouseEvent) => void;
  onCancelSchedule: (id: string, e: React.MouseEvent) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  reduceMotion: boolean;
}

function ScheduleView({ posts, retryingIds, onRetry, onCancelSchedule, onDelete, reduceMotion }: ScheduleViewProps) {
  const scheduledPosts = posts
    .filter((p) => p.status === 'scheduled' && p.scheduledAt)
    .sort((a, b) => new Date(a.scheduledAt!).getTime() - new Date(b.scheduledAt!).getTime());

  if (scheduledPosts.length === 0) {
    return (
      <div className="bg-ink-panel border border-line rounded-xl p-16 text-center flex flex-col items-center gap-4">
        <div className="text-4xl opacity-40">📅</div>
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold text-paper">No scheduled posts</h3>
          <p className="text-sm text-paper-dim max-w-xs">
            Set a recommended time on your drafts to automate publishing.
          </p>
        </div>
        <Link
          href="/app/editor"
          className="mt-2 px-5 py-2 bg-gradient-to-r from-blue-deep to-blue text-white rounded-lg text-sm font-bold shadow-md transition hover:opacity-90"
        >
          + New Post
        </Link>
      </div>
    );
  }

  const groups: Record<string, Post[]> = {};
  scheduledPosts.forEach((post) => {
    const dayKey = new Date(post.scheduledAt!).toLocaleDateString([], {
      weekday: 'long', month: 'short', day: 'numeric', year: 'numeric',
    });
    if (!groups[dayKey]) groups[dayKey] = [];
    groups[dayKey].push(post);
  });

  return (
    <div className="flex flex-col gap-8">
      {Object.entries(groups).map(([dayKey, dayPosts]) => (
        <div key={dayKey} className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs uppercase tracking-wider text-blue font-semibold">{dayKey}</span>
            <div className="flex-1 h-px bg-line" />
          </div>
          <div className="flex flex-col gap-3">
            {dayPosts.map((post) => (
              <PostRow
                key={post.id}
                post={post}
                retryingIds={retryingIds}
                onRetry={onRetry}
                onCancelSchedule={onCancelSchedule}
                onDelete={onDelete}
                reduceMotion={reduceMotion}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Dashboard page ──────────────────────── */
export default function DashboardPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [retryingIds, setRetryingIds] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<'all' | 'schedule'>('all');
  const { reduceMotion } = useMotionSafe();

  const handleCancelSchedule = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('Are you sure you want to cancel the schedule for this post?')) return;
    try {
      const res = await fetch(`/api/posts/${id}/schedule`, { method: 'DELETE' });
      if (res.ok) {
        setPosts((prev) =>
          prev.map((post) =>
            post.id === id ? { ...post, status: 'draft', scheduledAt: null, qstashMessageId: null } : post
          )
        );
      } else {
        alert('Failed to cancel schedule');
      }
    } catch {
      alert('Error cancelling schedule');
    }
  };

  const handleRetryPublish = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setRetryingIds((prev) => ({ ...prev, [id]: true }));
    try {
      const res = await fetch(`/api/posts/${id}/publish`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.status === 'published') {
        setPosts((prev) =>
          prev.map((post) =>
            post.id === id
              ? { ...post, status: 'published', liPostUrn: data.urn, failReason: null, failDetail: null }
              : post
          )
        );
      } else {
        setPosts((prev) =>
          prev.map((post) =>
            post.id === id
              ? { ...post, status: 'failed', failReason: data.reason || 'unknown', failDetail: data.detail || data.error || 'Failed' }
              : post
          )
        );
        alert(`Publish failed: ${data.detail || data.error || 'unknown error'}`);
      }
    } catch (err: unknown) {
      alert(`Error retrying publish: ${String(err)}`);
    } finally {
      setRetryingIds((prev) => ({ ...prev, [id]: false }));
    }
  };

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
    return () => { active = false; };
  }, []);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    if (!confirm('Are you sure you want to delete this draft?')) return;
    try {
      const res = await fetch(`/api/posts?id=${id}`, { method: 'DELETE' });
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
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-6 h-6 border-2 border-blue border-t-transparent rounded-full animate-spin" />
          <span className="text-paper-dim font-mono text-sm">Loading…</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-ink text-paper font-sans flex flex-col items-center w-full"
      style={{ transition: reduceMotion ? 'none' : 'opacity 0.2s ease-in-out' }}
    >
      <div className="w-full max-w-4xl px-6 py-10 flex flex-col gap-8">

        {/* ── Header ──────────────────────────── */}
        <div className="flex justify-between items-center pb-6 border-b border-line">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold tracking-tight text-paper">
              Compose{' '}
              <span className="text-paper-dim font-normal text-base">by raindeer.social</span>
            </h1>
            <p className="text-sm text-paper-dim">Your BYOK LinkedIn content studio</p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/blog"
              target="_blank"
              className="px-4 py-2 bg-ink-panel hover:bg-ink-raised border border-line hover:border-line-strong rounded-lg text-sm font-semibold text-paper-dim hover:text-paper transition-all"
            >
              Learn ↗
            </Link>
            <Link
              href="/app/settings"
              className="px-4 py-2 bg-ink-panel hover:bg-ink-raised border border-line hover:border-line-strong rounded-lg text-sm font-semibold text-paper transition-all"
            >
              Settings
            </Link>
            <Link
              href="/app/editor"
              className="px-4 py-2.5 bg-gradient-to-r from-blue-deep to-blue hover:opacity-90 rounded-lg text-sm font-bold text-white shadow-md transition-all"
            >
              + New Post
            </Link>
          </div>
        </div>

        {/* ── Tabs ────────────────────────────── */}
        <div className="flex border-b border-line gap-6 text-sm font-semibold -mb-2">
          {(['all', 'schedule'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`pb-3 transition relative cursor-pointer ${
                activeTab === tab ? 'text-paper' : 'text-paper-dim hover:text-paper'
              }`}
            >
              {tab === 'all' ? 'All Posts & Drafts' : 'Upcoming Schedule'}
              {activeTab === tab && (
                <span className="absolute bottom-0 left-0 right-0 h-px bg-blue" />
              )}
            </button>
          ))}
        </div>

        {/* ── Content ─────────────────────────── */}
        {error ? (
          <div className="bg-red/5 border border-red/20 rounded-xl p-5 text-red text-sm font-mono text-center">
            {error}
          </div>
        ) : activeTab === 'schedule' ? (
          <ScheduleView
            posts={posts}
            retryingIds={retryingIds}
            onRetry={handleRetryPublish}
            onCancelSchedule={handleCancelSchedule}
            onDelete={handleDelete}
            reduceMotion={reduceMotion}
          />
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-paper-faint uppercase tracking-wider font-mono">
                Your Posts & Drafts
              </h2>
              <span className="text-xs text-paper-faint font-mono">{posts.length} total</span>
            </div>

            {posts.length === 0 ? (
              <div className="bg-ink-panel border border-line rounded-xl p-16 text-center flex flex-col items-center gap-4">
                <div className="text-4xl opacity-40">✍️</div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-semibold text-paper">No posts yet</h3>
                  <p className="text-sm text-paper-dim">Start writing your first LinkedIn post.</p>
                </div>
                <Link
                  href="/app/editor"
                  className="mt-2 px-5 py-2 bg-gradient-to-r from-blue-deep to-blue text-white rounded-lg text-sm font-bold shadow-md hover:opacity-90 transition"
                >
                  + New Post
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {posts.map((post) => (
                  <PostRow
                    key={post.id}
                    post={post}
                    retryingIds={retryingIds}
                    onRetry={handleRetryPublish}
                    onCancelSchedule={handleCancelSchedule}
                    onDelete={handleDelete}
                    reduceMotion={reduceMotion}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
