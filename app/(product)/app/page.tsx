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
      const res = await fetch(`/api/posts/${id}/schedule`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setPosts((prev) =>
          prev.map((post) =>
            post.id === id
              ? {
                  ...post,
                  status: 'draft',
                  scheduledAt: null,
                  qstashMessageId: null,
                }
              : post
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
      const res = await fetch(`/api/posts/${id}/publish`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok && data.status === 'published') {
        setPosts((prev) =>
          prev.map((post) =>
            post.id === id
              ? {
                  ...post,
                  status: 'published',
                  liPostUrn: data.urn,
                  failReason: null,
                  failDetail: null,
                }
              : post
          )
        );
      } else {
        setPosts((prev) =>
          prev.map((post) =>
            post.id === id
              ? {
                  ...post,
                  status: 'failed',
                  failReason: data.reason || 'unknown',
                  failDetail: data.detail || data.error || 'Failed',
                }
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

          <div className="flex items-center gap-3">
            <Link
              href="/blog"
              target="_blank"
              className="px-4 py-2 bg-[#131D31] hover:bg-[#1E3A8A]/30 border border-[rgba(148,171,255,0.10)] hover:border-[rgba(148,171,255,0.22)] rounded-lg text-sm font-semibold text-[#93A5C4] hover:text-[#E8EDF7] transition-all"
            >
              Learn ↗
            </Link>
            <Link
              href="/app/settings"
              className="px-4 py-2 bg-[#131D31] hover:bg-[#1E3A8A]/30 border border-[rgba(148,171,255,0.10)] hover:border-[rgba(148,171,255,0.22)] rounded-lg text-sm font-semibold text-[#E8EDF7] transition-all"
            >
              Settings
            </Link>
            <Link
              href="/app/editor"
              className="px-4 py-2 bg-gradient-to-r from-[#1E40AF] to-[#3B82F6] hover:from-[#2563EB] hover:to-[#4D8DFF] rounded-lg text-sm font-semibold text-white shadow-md hover:shadow-[#4D8DFF]/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              + New Post
            </Link>
          </div>
        </div>

        {/* Tabs switcher */}
        <div className="flex border-b border-[rgba(148,171,255,0.06)] gap-6 text-sm font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`pb-3 transition relative cursor-pointer ${
              activeTab === 'all' ? 'text-[#4D8DFF]' : 'text-[#93A5C4] hover:text-[#E8EDF7]'
            }`}
          >
            All Posts & Drafts
            {activeTab === 'all' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#4D8DFF]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('schedule')}
            className={`pb-3 transition relative cursor-pointer ${
              activeTab === 'schedule' ? 'text-[#4D8DFF]' : 'text-[#93A5C4] hover:text-[#E8EDF7]'
            }`}
          >
            Upcoming Schedule
            {activeTab === 'schedule' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#4D8DFF]" />
            )}
          </button>
        </div>

        {/* Dashboard Grid / Main Content */}
        {error ? (
          <div className="bg-[#131D31] border border-[#F87171]/20 p-4 rounded-lg text-[#F87171] text-center text-sm font-mono">
            {error}
          </div>
        ) : activeTab === 'schedule' ? (
          (() => {
            const scheduledPosts = posts
              .filter((post) => post.status === 'scheduled' && post.scheduledAt)
              .sort((a, b) => new Date(a.scheduledAt!).getTime() - new Date(b.scheduledAt!).getTime());

            if (scheduledPosts.length === 0) {
              return (
                <div className="bg-[#0D1524] border border-[rgba(148,171,255,0.10)] rounded-xl p-12 text-center flex flex-col items-center justify-center gap-4">
                  <div className="text-4xl text-[#93A5C4]">📅</div>
                  <div className="flex flex-col gap-1">
                    <h3 className="font-semibold text-base">No scheduled posts</h3>
                    <p className="text-sm text-[#93A5C4]">Set a recommended time on your drafts to automate them.</p>
                  </div>
                </div>
              );
            }

            // Group by day key
            const groups: Record<string, typeof posts> = {};
            scheduledPosts.forEach((post) => {
              const date = new Date(post.scheduledAt!);
              const dayKey = date.toLocaleDateString([], {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              if (!groups[dayKey]) {
                groups[dayKey] = [];
              }
              groups[dayKey].push(post);
            });

            return (
              <div className="flex flex-col gap-8">
                {Object.entries(groups).map(([dayKey, dayPosts]) => (
                  <div key={dayKey} className="flex flex-col gap-3">
                    <h3 className="text-sm font-bold text-[#4D8DFF] uppercase tracking-wider border-b border-[rgba(148,171,255,0.06)] pb-2">
                      {dayKey}
                    </h3>
                    <div className="grid grid-cols-1 gap-4">
                      {dayPosts.map((post) => {
                        const toGCalDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
                        const start = toGCalDate(new Date(post.scheduledAt!));
                        const end = toGCalDate(new Date(new Date(post.scheduledAt!).getTime() + 30 * 60 * 1000));
                        const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Publish post to LinkedIn')}&dates=${start}/${end}&details=${encodeURIComponent(post.bodyRaw || '')}`;

                        return (
                          <div
                            key={post.id}
                            className="bg-[#0D1524] hover:bg-[#131D31] border border-[rgba(148,171,255,0.10)] hover:border-[rgba(148,171,255,0.22)] p-5 rounded-xl flex justify-between items-center transition duration-200"
                          >
                            <div className="flex flex-col gap-2 min-w-0 pr-8">
                              <p className="text-sm text-[#E8EDF7] font-sans truncate max-w-xl">
                                {post.bodyRaw || <span className="text-[#93A5C4]/40 italic">Empty scheduled post</span>}
                              </p>
                              <div className="flex flex-wrap items-center gap-3 text-xs text-[#93A5C4]">
                                <span className="bg-[#FBBF24]/10 text-[#FBBF24] px-2.5 py-0.5 rounded-full font-semibold uppercase font-mono tracking-wider text-[10px]">
                                  scheduled
                                </span>
                                <span className="font-mono text-[#FBBF24]/95 font-semibold">
                                  🕒 Runs {new Date(post.scheduledAt!).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                                </span>
                                <a
                                  href={gcalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#4D8DFF] hover:underline hover:text-[#2563EB] flex items-center gap-1 font-semibold text-[11px] transition"
                                >
                                  📅 Add to Calendar ↗
                                </a>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/app/editor?id=${post.id}`}
                                className="px-3.5 py-1.5 bg-[#131D31] hover:bg-[#2563EB] text-[#E8EDF7] rounded-lg text-xs font-semibold border border-[rgba(148,171,255,0.15)] transition"
                              >
                                Reschedule
                              </Link>
                              <button
                                type="button"
                                onClick={(e) => handleCancelSchedule(post.id, e)}
                                className="px-3.5 py-1.5 bg-transparent hover:bg-[#F87171]/10 text-[#F87171] rounded-lg text-xs font-semibold border border-[#F87171]/20 hover:border-[#F87171]/50 transition"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()
        ) : (
          <div className="flex flex-col gap-4">
            <h2 className="text-sm font-semibold text-[#93A5C4] uppercase tracking-wider">Your Posts & Drafts</h2>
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
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#93A5C4]">
                      {post.status === 'draft' && (
                        <span className="bg-[#1E3A8A]/30 text-[#4D8DFF] px-2.5 py-0.5 rounded-full font-semibold uppercase font-mono tracking-wider text-[10px]">
                          draft
                        </span>
                      )}
                      {post.status === 'scheduled' && (
                        <span className="bg-[#FBBF24]/10 text-[#FBBF24] px-2.5 py-0.5 rounded-full font-semibold uppercase font-mono tracking-wider text-[10px]">
                          scheduled
                        </span>
                      )}
                      {post.status === 'publishing' && (
                        <span className="bg-[#3B82F6]/10 text-[#60A5FA] px-2.5 py-0.5 rounded-full font-semibold uppercase font-mono tracking-wider text-[10px] flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 border border-t-transparent rounded-full animate-spin border-[#60A5FA]" />
                          publishing
                        </span>
                      )}
                      {post.status === 'published' && (
                        <span className="bg-[#10B981]/15 text-[#34D399] px-2.5 py-0.5 rounded-full font-semibold uppercase font-mono tracking-wider text-[10px]">
                          published
                        </span>
                      )}
                      {post.status === 'failed' && (
                        <span className="bg-[#EF4444]/15 text-[#F87171] px-2.5 py-0.5 rounded-full font-semibold uppercase font-mono tracking-wider text-[10px]">
                          failed
                        </span>
                      )}

                      {post.status === 'scheduled' && post.scheduledAt && (
                        <span className="font-mono text-[#FBBF24]/95 font-semibold">
                          🕒 Runs {new Date(post.scheduledAt).toLocaleString([], {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </span>
                      )}

                      {post.status === 'scheduled' && post.scheduledAt && (() => {
                        const toGCalDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
                        const start = toGCalDate(new Date(post.scheduledAt));
                        const end = toGCalDate(new Date(new Date(post.scheduledAt).getTime() + 30 * 60 * 1000));
                        const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Publish post to LinkedIn')}&dates=${start}/${end}&details=${encodeURIComponent(post.bodyRaw || '')}`;
                        return (
                          <a
                            href={gcalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#4D8DFF] hover:underline hover:text-[#2563EB] flex items-center gap-1 font-semibold text-[11px] transition"
                          >
                            📅 Add to Calendar ↗
                          </a>
                        );
                      })()}

                      {post.status === 'published' && post.liPostUrn && (
                        <a
                          href={`https://www.linkedin.com/feed/update/${post.liPostUrn}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#34D399] hover:underline hover:text-[#10B981] flex items-center gap-1 font-semibold text-[11px] transition"
                        >
                          View Live Post ↗
                        </a>
                      )}

                      {post.status === 'failed' && post.failReason && (
                        <span
                          className="text-[#F87171]/80 text-[11px] font-mono cursor-help underline decoration-dotted"
                          title={post.failDetail || 'Click retry to publish again.'}
                        >
                          (Error: {post.failReason === 'auth' ? 'Auth Credentials' : post.failReason === 'rate_limited' ? 'Rate Limited' : 'LinkedIn Validation'})
                        </span>
                      )}

                      <span className="font-mono">
                        Updated {new Date(post.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {post.status === 'failed' && (
                      <button
                        type="button"
                        onClick={(e) => handleRetryPublish(post.id, e)}
                        disabled={retryingIds[post.id]}
                        className="px-3.5 py-1.5 bg-[#1E3A8A]/40 hover:bg-[#2563EB] text-[#4D8DFF] hover:text-white rounded-lg text-xs font-semibold border border-[#4D8DFF]/20 hover:border-transparent transition disabled:opacity-50"
                      >
                        {retryingIds[post.id] ? 'Retrying...' : 'Retry Publish'}
                      </button>
                    )}
                    {post.status === 'scheduled' && (
                      <button
                        type="button"
                        onClick={(e) => handleCancelSchedule(post.id, e)}
                        className="px-3.5 py-1.5 bg-transparent hover:bg-[#F87171]/10 text-[#F87171] rounded-lg text-xs font-semibold border border-[#F87171]/20 hover:border-[#F87171]/50 transition"
                      >
                        Cancel
                      </button>
                    )}
                    {post.status !== 'published' && post.status !== 'publishing' && (
                      <Link
                        href={`/app/editor?id=${post.id}`}
                        className="px-3.5 py-1.5 bg-[#131D31] hover:bg-[#2563EB] text-[#E8EDF7] rounded-lg text-xs font-semibold border border-[rgba(148,171,255,0.15)] transition"
                      >
                        {post.status === 'scheduled' ? 'Reschedule' : 'Edit'}
                      </Link>
                    )}
                    {post.status !== 'publishing' && (
                      <button
                        type="button"
                        onClick={(e) => handleDelete(post.id, e)}
                        className="px-3.5 py-1.5 bg-transparent hover:bg-[#F87171]/10 text-[#F87171] rounded-lg text-xs font-semibold border border-[#F87171]/20 hover:border-[#F87171]/50 transition"
                      >
                        Delete
                      </button>
                    )}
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
