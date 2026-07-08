'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Preview } from '@/components/Preview';
import {
  bold,
  italic,
  monospace,
  underline,
  strikethrough,
  unformat,
  LINE_SPACER,
  styledRatio,
} from '@/lib/formatter/unicode';
import { useMotionSafe } from '@/components/ui/MotionSafe';
import Link from 'next/link';
import AIStudio from '@/components/AIStudio';
import { suggest } from '@/lib/schedule/besttime';

interface ScheduledPost {
  id: string;
  scheduledAt: string | null;
}

function EditorPageInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const postId = searchParams.get('id');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);

  const [text, setText] = useState<string>('');
  const [firstComment, setFirstComment] = useState<string>('');
  const [framework, setFramework] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error' | 'idle'>('idle');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { reduceMotion } = useMotionSafe();

  // Publish Modal States
  const [isPublishModalOpen, setIsPublishModalOpen] = useState<boolean>(false);
  const [publishStatus, setPublishStatus] = useState<'idle' | 'publishing' | 'success' | 'failed'>('idle');
  const [publishUrn, setPublishUrn] = useState<string>('');
  const [publishCommentFailed, setPublishCommentFailed] = useState<boolean>(false);
  const [publishError, setPublishError] = useState<{ reason: string; detail?: string } | null>(null);

  // Scheduling Modal States
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState<boolean>(false);
  const [scheduleDate, setScheduleDate] = useState<string>('');
  const [isScheduling, setIsScheduling] = useState<boolean>(false);
  const [scheduleWarning, setScheduleWarning] = useState<string | null>(null);
  const [bestTimeSuggestions, setBestTimeSuggestions] = useState<import('@/lib/schedule/besttime').TimingResult | null>(null);
  const [geography, setGeography] = useState<string>('US');
  const [format, setFormat] = useState<string>('text');
  const [niche, setNiche] = useState<string>('Tech');
  const [frequencyWarning, setFrequencyWarning] = useState<string | null>(null);
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);

  // Custom states
  const [isAIStudioOpen, setIsAIStudioOpen] = useState<boolean>(true);
  const [showEmojiPicker, setShowEmojiPicker] = useState<boolean>(false);
  const [userInfo, setUserInfo] = useState<{ name: string; image?: string }>({
    name: 'LinkedIn Member',
  });
  const [copied, setCopied] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isWarningDismissed, setIsWarningDismissed] = useState<boolean>(false);

  // Undo/Redo History Stack
  const [history, setHistory] = useState<string[]>(['']);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // Load warning dismiss state per post
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isDismissed = postId ? localStorage.getItem(`warning-dismissed-${postId}`) === 'true' : false;
      Promise.resolve().then(() => {
        setIsWarningDismissed(isDismissed);
      });
    }
  }, [postId]);

  // Create new draft if no ID is provided
  useEffect(() => {
    if (!postId) {
      const createDraft = async () => {
        try {
          const res = await fetch('/api/posts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bodyRaw: '', bodyFormatted: '' }),
          });
          if (res.ok) {
            const data = await res.json();
            router.replace(`/app/editor?id=${data.id}`);
          } else {
            setSaveStatus('error');
          }
        } catch {
          setSaveStatus('error');
        }
      };
      createDraft();
    }
  }, [postId, router]);

  // Load existing draft details
  useEffect(() => {
    if (postId) {
      const fetchPost = async () => {
        setIsLoading(true);
        try {
          const res = await fetch(`/api/posts?id=${postId}`);
          if (res.ok) {
            const data = await res.json();
            setText(data.bodyRaw || '');
            setFirstComment(data.firstComment || '');
            setFramework(data.framework || null);
            if (data.geography) setGeography(data.geography);
            if (data.format) setFormat(data.format);
            if (data.niche) setNiche(data.niche);
            setSaveStatus('saved');
          } else {
            setSaveStatus('error');
          }
        } catch {
          setSaveStatus('error');
        } finally {
          setIsLoading(false);
        }
      };
      fetchPost();
    }
  }, [postId]);

  // Debounced Autosave (750ms)
  useEffect(() => {
    if (!postId || isLoading || saveStatus !== 'saving') return;

    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/posts', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: postId,
            bodyRaw: text,
            bodyFormatted: text,
            firstComment: firstComment || null,
            framework: framework,
            geography,
            format,
            niche,
          }),
        });

        if (res.ok) {
          setSaveStatus('saved');
        } else {
          setSaveStatus('error');
        }
      } catch {
        setSaveStatus('error');
      }
    }, 750);

    return () => clearTimeout(timer);
  }, [text, firstComment, framework, geography, format, niche, postId, isLoading, saveStatus]);

  // Helper to update text and push to history
  const updateTextAndHistory = (val: string) => {
    setText(val);
    if (!isLoading) {
      setSaveStatus('saving');
    }

    if (history[historyIndex] === val) return;
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(val);
    if (newHistory.length > 100) {
      newHistory.shift();
    }
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  // Handle inputs by user
  const handleTextChange = (val: string) => {
    updateTextAndHistory(val);
  };

  const handleCommentChange = (val: string) => {
    setFirstComment(val);
    if (!isLoading) {
      setSaveStatus('saving');
    }
  };

  const handleInsertAI = (
    aiText: string,
    frameworkId: string,
    blueprint?: { geography: string; format: string; niche: string }
  ) => {
    setFramework(frameworkId);
    if (blueprint) {
      if (blueprint.geography) setGeography(blueprint.geography);
      if (blueprint.format) setFormat(blueprint.format);
      if (blueprint.niche) setNiche(blueprint.niche);
    }
    updateTextAndHistory(aiText);
  };

  // Close emoji picker on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target as Node)) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Fetch session user details
  useEffect(() => {
    fetch('/api/auth/session')
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) {
          setUserInfo({
            name: data.user.name || 'LinkedIn Member',
            image: data.user.image || undefined,
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevText = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      setText(prevText);
      if (!isLoading) {
        setSaveStatus('saving');
      }
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextText = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      setText(nextText);
      if (!isLoading) {
        setSaveStatus('saving');
      }
    }
  };

  const getWordAtPosition = (str: string, pos: number) => {
    let start = pos;
    const isWordChar = (char: string | undefined) => {
      if (!char) return false;
      return !/[\s\p{Punctuation}\p{Separator}]/u.test(char);
    };

    while (start > 0 && isWordChar(str[start - 1])) {
      start--;
    }
    let end = pos;
    while (end < str.length && isWordChar(str[end])) {
      end++;
    }
    return { start, end };
  };

  // Helper: Apply formatting function to current textarea selection (or word under cursor)
  const applyFormatting = (formatFn: (s: string) => string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    let start = textarea.selectionStart;
    let end = textarea.selectionEnd;
    let selection = text.substring(start, end);

    // If nothing is selected, attempt to format the word under the cursor
    if (start === end) {
      const boundary = getWordAtPosition(text, start);
      if (boundary.start !== boundary.end) {
        start = boundary.start;
        end = boundary.end;
        selection = text.substring(start, end);
      }
    }

    if (start === end) return; // Still nothing selected/found

    const formatted = formatFn(selection);
    const newText = text.substring(0, start) + formatted + text.substring(end);
    
    updateTextAndHistory(newText);

    // Re-focus and set selection bounds
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start, start + formatted.length);
    }, 0);
  };

  // Helper: Insert text at current cursor position
  const insertAtCursor = (insertText: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    const newText = text.substring(0, start) + insertText + text.substring(end);
    updateTextAndHistory(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + insertText.length, start + insertText.length);
    }, 0);
  };

  const handleClearFormatting = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    
    if (start === end) {
      const cleaned = unformat(text);
      updateTextAndHistory(cleaned);
      return;
    }

    const selection = text.substring(start, end);
    const cleaned = unformat(selection);
    const newText = text.substring(0, start) + cleaned + text.substring(end);
    updateTextAndHistory(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start, start + cleaned.length);
    }, 0);
  };

  const formatList = (type: 'bullet' | 'number') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    
    if (start === end) {
      let lineStart = start;
      while (lineStart > 0 && text[lineStart - 1] !== '\n') {
        lineStart--;
      }
      const lineText = text.substring(lineStart, start);
      const cleanLine = lineText.replace(/^(•|▸|→|\d+\.)\s*/, '');
      const prefix = type === 'bullet' ? '• ' : '1. ';
      
      const newText = text.substring(0, lineStart) + prefix + cleanLine + text.substring(start);
      updateTextAndHistory(newText);
      
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(lineStart + prefix.length + cleanLine.length, lineStart + prefix.length + cleanLine.length);
      }, 0);
      return;
    }

    const lines = text.substring(start, end).split('\n');
    const formattedLines = lines.map((line, idx) => {
      const cleanLine = line.replace(/^(•|▸|→|\d+\.)\s*/, '');
      if (cleanLine.trim() === '') return line;
      return type === 'bullet' ? `• ${cleanLine}` : `${idx + 1}. ${cleanLine}`;
    });

    const formatted = formattedLines.join('\n');
    const newText = text.substring(0, start) + formatted + text.substring(end);
    updateTextAndHistory(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start, start + formatted.length);
    }, 0);
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast('Copied to clipboard!');
    } catch {
      showToast('Failed to copy text');
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handlePostNow = async () => {
    // Autosave first
    setSaveStatus('saving');
    try {
      await fetch('/api/posts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: postId,
          bodyRaw: text,
          bodyFormatted: text,
          firstComment: firstComment || null,
          framework: framework,
        }),
      });
      setSaveStatus('saved');
    } catch {
      setSaveStatus('error');
    }

    // Reset and open modal
    setPublishStatus('idle');
    setPublishUrn('');
    setPublishCommentFailed(false);
    setPublishError(null);
    setIsPublishModalOpen(true);
  };

  const handleConfirmPublish = async () => {
    setPublishStatus('publishing');
    setPublishError(null);

    // Save final details
    try {
      await fetch('/api/posts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: postId,
          bodyRaw: text,
          bodyFormatted: text,
          firstComment: firstComment || null,
          framework: framework,
        }),
      });
      setSaveStatus('saved');
    } catch {
      // ignore auto-save failure on confirm, proceed with publish
    }

    try {
      const res = await fetch(`/api/posts/${postId}/publish`, {
        method: 'POST',
      });

      const data = await res.json();

      if (res.ok && data.status === 'published') {
        setPublishStatus('success');
        setPublishUrn(data.urn);
        setPublishCommentFailed(data.commentFailed || false);
      } else {
        setPublishStatus('failed');
        setPublishError({
          reason: data.reason || 'unknown',
          detail: data.detail || data.error || 'Failed to publish post.',
        });
      }
    } catch (err: unknown) {
      setPublishStatus('failed');
      setPublishError({
        reason: 'unknown',
        detail: String(err),
      });
    }
  };

  const handleReconnect = () => {
    signIn('linkedin');
  };

  const checkFrequencyRules = (dateStr: string, list: ScheduledPost[]) => {
    if (!dateStr) {
      setFrequencyWarning(null);
      return;
    }
    const targetTime = new Date(dateStr).getTime();
    
    // 1. Spacing check: spacing < 24h
    const spacingCollision = list.find((post) => {
      if (post.id === postId) return false;
      const schedAt = post.scheduledAt;
      if (!schedAt) return false;
      const t = new Date(schedAt).getTime();
      return Math.abs(t - targetTime) < 24 * 60 * 60 * 1000;
    });

    if (spacingCollision) {
      const localCollTime = new Date(spacingCollision.scheduledAt!).toLocaleString([], {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
      setFrequencyWarning(
        `💡 Frequency Advisory: Spacing is under 24 hours. You already have a post scheduled for ${localCollTime}. The algorithm penalizes multiple posts in 24h.`
      );
      return;
    }

    // 2. Weekly density check: 3-5 posts per week
    const targetDate = new Date(dateStr);
    const dayOfWeek = targetDate.getDay();
    const weekStart = new Date(targetDate);
    weekStart.setDate(targetDate.getDate() - dayOfWeek);
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);

    const weekCount = list.filter((post) => {
      if (post.id === postId) return false;
      const schedAt = post.scheduledAt;
      if (!schedAt) return false;
      const t = new Date(schedAt).getTime();
      return t >= weekStart.getTime() && t < weekEnd.getTime();
    }).length;

    if (weekCount >= 5) {
      setFrequencyWarning(
        `💡 Frequency Advisory: You have ${weekCount} posts scheduled this week. We recommend a limit of 3-5 posts per week for optimal reach.`
      );
      return;
    }

    setFrequencyWarning(null);
  };

  const handleSchedule = async () => {
    const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const sugs = suggest(userTz, new Date(), { geography, format, niche });
    setBestTimeSuggestions(sugs);
    setScheduleWarning(null);
    setFrequencyWarning(null);
    setScheduleDate('');
    setIsScheduleModalOpen(true);

    try {
      const res = await fetch('/api/posts?status=scheduled');
      if (res.ok) {
        const postsData = (await res.json()) as ScheduledPost[];
        setScheduledPosts(postsData);
      }
    } catch {
      // Fail silently
    }
  };

  const handleConfirmSchedule = async () => {
    if (!scheduleDate) {
      showToast('Please select a date and time.');
      return;
    }

    const scheduledAt = new Date(scheduleDate);
    const minFuture = new Date(Date.now() + 5 * 60 * 1000);
    if (scheduledAt < minFuture) {
      showToast('Scheduled time must be at least 5 minutes in the future.');
      return;
    }

    setIsScheduling(true);
    setScheduleWarning(null);

    try {
      // 1. Auto-save current post content
      await fetch('/api/posts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: postId,
          bodyRaw: text,
          bodyFormatted: text,
          firstComment: firstComment || null,
          framework: framework,
        }),
      });
      setSaveStatus('saved');

      // 2. Schedule via API
      const res = await fetch(`/api/posts/${postId}/schedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scheduledAt: scheduledAt.toISOString() }),
      });

      const data = await res.json();

      if (res.ok && data.status === 'scheduled') {
        if (data.warning === 'token_expires_first') {
          setScheduleWarning("Your LinkedIn connection expires before this goes out — reconnect now or we'll remind you.");
          showToast('Scheduled with connection warnings.');
        } else {
          showToast('Post scheduled successfully!');
          setIsScheduleModalOpen(false);
          router.push('/app'); // Redirect to dashboard
        }
      } else {
        showToast(data.error || 'Failed to schedule post.');
      }
    } catch (err) {
      showToast('An error occurred while scheduling.');
      console.error(err);
    } finally {
      setIsScheduling(false);
    }
  };

  // Keyboard shortcuts (Cmd/Ctrl + B, Cmd/Ctrl + I, Cmd/Ctrl + U, Cmd/Ctrl + Shift + X)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;
      if (!isCmdOrCtrl) return;

      if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        applyFormatting(bold);
      } else if (e.key.toLowerCase() === 'i') {
        e.preventDefault();
        applyFormatting(italic);
      } else if (e.key.toLowerCase() === 'u') {
        e.preventDefault();
        applyFormatting(underline);
      } else if (e.shiftKey && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        applyFormatting(strikethrough);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  // Calculate Unicode code points count
  const charCount = [...text].length;

  if (isLoading && postId) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center text-paper-dim font-mono">
        <div className="text-center">Loading draft...</div>
      </div>
    );
  }

  return (
    <div
      style={{
        transition: reduceMotion ? 'none' : 'opacity 0.2s ease-in-out',
      }}
      className="min-h-screen bg-ink text-paper p-8 font-sans"
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Navigation & Status Header */}
        <div className="flex justify-between items-center border-b border-line pb-4">
          <div className="flex items-center gap-4">
            <Link
              href="/app"
              className="text-sm font-semibold text-paper-dim hover:text-paper transition flex items-center gap-1"
            >
              ← Dashboard
            </Link>
            <span className="text-line-strong">|</span>
            <Link
              href="/blog"
              target="_blank"
              className="text-sm font-semibold text-paper-dim hover:text-paper transition flex items-center gap-1"
            >
              Learn ↗
            </Link>
            <h1 className="text-xl font-bold font-sans tracking-tight text-paper">Post Editor</h1>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <button
              onClick={() => setIsAIStudioOpen(!isAIStudioOpen)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                isAIStudioOpen
                  ? 'bg-blue/10 text-blue border-blue'
                  : 'bg-ink-raised border-line text-paper-dim hover:text-paper'
              }`}
            >
              {isAIStudioOpen ? 'Hide AI Studio' : 'Show AI Studio'}
            </button>
            <div className="w-[1px] h-4 bg-line" />
            {saveStatus === 'saving' && (
              <span className="text-paper-dim font-mono text-xs">Saving...</span>
            )}
            {saveStatus === 'saved' && (
              <span className="text-green font-mono text-xs flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green shadow-[0_0_8px_var(--green)]" /> Saved
              </span>
            )}
            {saveStatus === 'error' && (
              <span className="text-red font-mono text-xs">● Error saving</span>
            )}
          </div>
        </div>

        {/* Workspace Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Left panel: AI Studio (collapsible) */}
          {isAIStudioOpen && (
            <div className="xl:col-span-4 flex flex-col gap-4">
              <AIStudio
                onInsert={handleInsertAI}
                currentEditorText={text}
                initialBlueprint={{ geography, format, niche }}
              />
            </div>
          )}

          {/* Middle panel: Editor */}
          <div className={`${isAIStudioOpen ? 'xl:col-span-4' : 'xl:col-span-6'} flex flex-col gap-4`}>
            {/* Integrated Editor Box */}
            <div className="flex flex-col bg-ink-panel border border-line rounded-xl focus-within:border-line-strong transition overflow-hidden">
              {/* Integrated Toolbar */}
              <div className="bg-ink-raised/40 border-b border-line p-2 flex flex-wrap items-center gap-1 text-sm select-none">
                {/* Bold */}
                <button
                  onClick={() => applyFormatting(bold)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-ink-raised text-xs font-bold transition text-paper hover:border-line border border-transparent cursor-pointer"
                  title="Bold (Cmd+B)"
                >
                  𝐁
                </button>
                {/* Italic */}
                <button
                  onClick={() => applyFormatting(italic)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-ink-raised text-xs italic transition text-paper hover:border-line border border-transparent cursor-pointer"
                  title="Italic (Cmd+I)"
                >
                  𝘐
                </button>
                {/* Underline */}
                <button
                  onClick={() => applyFormatting(underline)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-ink-raised text-xs underline transition text-paper hover:border-line border border-transparent cursor-pointer"
                  title="Underline (Cmd+U)"
                >
                  U̲
                </button>
                {/* Strikethrough */}
                <button
                  onClick={() => applyFormatting(strikethrough)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-ink-raised text-xs line-through transition text-paper hover:border-line border border-transparent cursor-pointer"
                  title="Strikethrough (Cmd+Shift+X)"
                >
                  S̶
                </button>
                {/* Monospace */}
                <button
                  onClick={() => applyFormatting(monospace)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-ink-raised text-xs font-mono transition text-paper hover:border-line border border-transparent cursor-pointer"
                  title="Monospace"
                >
                  𝙼
                </button>
                
                <div className="w-[1px] h-5 bg-line-strong mx-1" />
                
                {/* Emojis */}
                <div className="relative" ref={emojiPickerRef}>
                  <button
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-ink-raised border border-transparent hover:border-line text-xs transition cursor-pointer"
                    title="Insert emoji"
                  >
                    😃
                  </button>
                  {showEmojiPicker && (
                    <div className="absolute z-50 bottom-full mb-2 left-0 bg-ink-panel border border-line rounded-xl p-2 grid grid-cols-5 gap-1.5 shadow-2xl">
                      {['🚀', '🔥', '💡', '👏', '👇', '📝', '📈', '🎯', '🤝', '🤖', '💻', '🌟', '✅', '👀', '📌'].map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() => {
                            insertAtCursor(emoji);
                            setShowEmojiPicker(false);
                          }}
                          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-ink-raised text-base transition cursor-pointer"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                
                {/* Clear formatting */}
                <button
                  onClick={handleClearFormatting}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-ink-raised border border-transparent hover:border-line text-xs transition cursor-pointer"
                  title="Clear formatting"
                >
                  🧹
                </button>

                <div className="w-[1px] h-5 bg-line-strong mx-1" />

                {/* Undo */}
                <button
                  onClick={handleUndo}
                  disabled={historyIndex <= 0}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-ink-raised border border-transparent hover:border-line text-xs transition disabled:opacity-20 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
                  title="Undo"
                >
                  ↩
                </button>
                {/* Redo */}
                <button
                  onClick={handleRedo}
                  disabled={historyIndex >= history.length - 1}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-ink-raised border border-transparent hover:border-line text-xs transition disabled:opacity-20 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
                  title="Redo"
                >
                  ↪
                </button>

                <div className="w-[1px] h-5 bg-line-strong mx-1" />

                {/* Bullet list */}
                <button
                  onClick={() => formatList('bullet')}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-ink-raised border border-transparent hover:border-line text-xs transition cursor-pointer"
                  title="Bullet list"
                >
                  •⦙
                </button>
                {/* Numbered list */}
                <button
                  onClick={() => formatList('number')}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-ink-raised border border-transparent hover:border-line text-xs transition cursor-pointer"
                  title="Numbered list"
                >
                  1.⦙
                </button>

                <div className="w-[1px] h-5 bg-line-strong mx-1" />

                {/* Spacer */}
                <button
                  onClick={() => insertAtCursor(LINE_SPACER)}
                  className="px-2.5 h-8 flex items-center justify-center rounded-lg hover:bg-ink-raised border border-transparent hover:border-line text-[10px] font-mono transition text-paper-dim cursor-pointer"
                  title="Insert invisible line spacer (Braille blank)"
                >
                  [Spacer]
                </button>
              </div>

              {/* Textarea Input area */}
              <div className="p-4 flex flex-col gap-2">
                <textarea
                  ref={textareaRef}
                  value={text}
                  onChange={(e) => handleTextChange(e.target.value)}
                  placeholder="Write your LinkedIn post here... Select text or double-click words to apply styles."
                  className="bg-transparent border-none outline-none resize-y min-h-[350px] w-full text-base font-sans text-paper placeholder-paper-faint"
                />
                
                {/* Unicode Accessibility Warning */}
                {styledRatio(text) > 0.3 && !isWarningDismissed && (
                  <div className="bg-amber/10 border border-amber/30 rounded-lg p-3 flex justify-between items-start text-xs text-amber mt-2 mb-2">
                    <div className="flex-1 leading-relaxed">
                      <span>Heavy Unicode styling — screen readers can&apos;t read these characters and LinkedIn search can&apos;t index them. </span>
                      <Link href="/blog/how-linkedin-works-2026#why-sounds-like-ai-is-a-survival-problem-not-a-style-note" target="_blank" className="underline hover:text-paper font-semibold">Why this works &rarr;</Link>
                    </div>
                    <button 
                      onClick={() => {
                        setIsWarningDismissed(true);
                        if (postId) {
                          localStorage.setItem(`warning-dismissed-${postId}`, 'true');
                        }
                      }}
                      className="text-amber hover:text-paper ml-2 font-mono font-bold text-sm leading-none focus:outline-none cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                )}

                {/* Character Counter */}
                <div className="flex justify-between items-center border-t border-line pt-2 text-[10px] font-mono text-paper-dim">
                  <span>Unicode code points</span>
                  <span className={charCount > 3000 ? 'text-red font-bold' : ''}>
                    {charCount.toLocaleString()} / 3,000
                  </span>
                </div>
              </div>
            </div>

            {/* Optional First Comment Section */}
            <div className="bg-ink-panel border border-line rounded-xl p-4 flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-paper">First Comment (Optional)</label>
              <div className="text-xs text-paper-faint leading-relaxed mb-1">
                Optional. Drop your link or a follow-up here — you&apos;ll post it manually right after, to protect the post&apos;s reach.
              </div>
              <textarea
                value={firstComment}
                onChange={(e) => handleCommentChange(e.target.value)}
                placeholder="e.g. The repo + write-up are here: ..."
                className="bg-ink border border-line focus:border-line-strong outline-none rounded-lg p-3 text-sm resize-none h-20 text-paper placeholder-paper-faint"
              />
            </div>

            {/* Action Bar */}
            <div className="grid grid-cols-3 gap-4">
              <button
                onClick={handleCopyText}
                className="px-4 py-2.5 bg-ink hover:bg-ink-raised border border-line hover:border-line-strong text-xs font-semibold rounded-lg transition text-paper cursor-pointer"
              >
                {copied ? 'Copied!' : 'Copy text'}
              </button>
              <button
                onClick={handleSchedule}
                className="px-4 py-2.5 bg-amber/10 hover:bg-amber/20 border border-amber text-xs font-semibold rounded-lg transition text-amber cursor-pointer"
              >
                Schedule
              </button>
              <button
                onClick={handlePostNow}
                className="px-4 py-2.5 bg-gradient-to-r from-blue-deep to-blue hover:opacity-95 text-xs font-bold rounded-lg transition text-white cursor-pointer shadow-md shadow-blue-deep/20"
              >
                Post now
              </button>
            </div>
          </div>

          {/* Right panel: Preview */}
          <div className={`${isAIStudioOpen ? 'xl:col-span-4' : 'xl:col-span-6'} flex flex-col gap-4`}>
            <Preview text={text} userName={userInfo.name} avatarUrl={userInfo.image} />
          </div>
        </div>
      </div>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-ink-panel border border-line px-4 py-2.5 rounded-lg shadow-2xl text-xs font-mono text-paper z-50">
          {toastMessage}
        </div>
      )}

      {/* Schedule Confirmation Modal */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-ink-panel border border-line rounded-2xl w-full max-w-lg shadow-2xl text-paper p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-1 border-b border-line pb-4">
              <h2 className="text-lg font-bold text-paper">Schedule Publication</h2>
              <p className="text-xs text-paper-dim">Choose a recommended slot or specify your own time.</p>
            </div>

            {scheduleWarning && (
              <div className="bg-amber/10 border border-amber/30 rounded-xl p-4 flex flex-col gap-2">
                <span className="text-xs font-bold text-amber">⚠️ Connection Expiry Warning</span>
                <p className="text-xs text-paper leading-relaxed">{scheduleWarning}</p>
              </div>
            )}

            {!scheduleWarning && bestTimeSuggestions && (
              <>
                {/* Honest disclaimer notice */}
                <div className="bg-ink border border-line rounded-xl p-3 text-[11px] text-paper-dim leading-relaxed font-mono">
                  💡 Timing suggestions offer a modest edge (~10-20% boost in odds) by publishing when your audience is active, but they are never a guarantee. A strong post at an average time always beats a weak post at the perfect time.
                </div>

                {/* Audience Target Timezone Info */}
                <div className="text-xs font-semibold text-paper flex justify-between items-center bg-ink px-3 py-2 rounded-lg border border-line">
                  <span>Audience Target:</span>
                  <span className="font-mono text-blue">
                    {bestTimeSuggestions.isFallback
                      ? `Local Session Timezone (Coarse Fallback — ${bestTimeSuggestions.targetTz})`
                      : `${geography} (${bestTimeSuggestions.targetTz})`}
                  </span>
                </div>

                {/* Frequency Advisory Warning banner */}
                {frequencyWarning && (
                  <div className="bg-amber/10 border border-amber/30 rounded-xl p-3.5 text-xs text-amber leading-relaxed font-mono">
                    {frequencyWarning}
                  </div>
                )}

                {/* Heuristic suggestion chips */}
                <div className="flex flex-col gap-2.5">
                  <span className="text-xs font-bold text-paper-dim uppercase tracking-wider font-mono">Primary Recommendations</span>
                  <div className="flex flex-col gap-2">
                    {bestTimeSuggestions.primary.map((sug, idx) => {
                      const localStr = new Date(sug.datetime).toLocaleString([], {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      });
                      
                      const pad = (n: number) => String(n).padStart(2, '0');
                      const d = new Date(sug.datetime);
                      const localVal = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setScheduleDate(localVal);
                            checkFrequencyRules(localVal, scheduledPosts);
                          }}
                          className={`w-full text-left border rounded-xl p-3 flex flex-col gap-0.5 transition-all text-xs cursor-pointer group ${
                            scheduleDate === localVal
                              ? 'bg-blue/10 border-blue text-paper'
                              : 'bg-ink hover:bg-ink-raised border-line'
                          }`}
                        >
                          <span className="font-bold text-blue group-hover:text-paper font-mono">{localStr}</span>
                          <span className="text-[10px] text-paper-dim group-hover:text-paper font-mono">{sug.reason}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* A/B Alternative suggestion chip */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-paper-dim uppercase tracking-wider font-mono">A/B Alternative Slot</span>
                  {(() => {
                    const sug = bestTimeSuggestions.alternative;
                    const localStr = new Date(sug.datetime).toLocaleString([], {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    });
                    
                    const pad = (n: number) => String(n).padStart(2, '0');
                    const d = new Date(sug.datetime);
                    const localVal = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

                    return (
                      <button
                        type="button"
                        onClick={() => {
                          setScheduleDate(localVal);
                          checkFrequencyRules(localVal, scheduledPosts);
                        }}
                        className={`w-full text-left border rounded-xl p-3 flex flex-col gap-0.5 transition-all text-xs cursor-pointer group ${
                          scheduleDate === localVal
                            ? 'bg-blue/10 border-blue text-paper'
                            : 'bg-ink hover:bg-ink-raised border-line'
                        }`}
                      >
                        <span className="font-bold text-amber group-hover:text-paper font-mono">{localStr}</span>
                        <span className="text-[10px] text-paper-dim group-hover:text-paper font-mono">{sug.reason}</span>
                      </button>
                    );
                  })()}
                </div>

                {/* Custom Picker */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-paper-dim uppercase tracking-wider font-mono">Or Choose Custom Time</span>
                  <input
                    type="datetime-local"
                    value={scheduleDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setScheduleDate(val);
                      checkFrequencyRules(val, scheduledPosts);
                    }}
                    className="w-full bg-ink border border-line rounded-xl p-3 text-sm text-paper outline-none hover:border-line-strong focus:border-blue"
                  />
                </div>
              </>
            )}

            {/* Footer Buttons */}
            <div className="flex justify-end gap-3 border-t border-line pt-4 mt-2">
              {scheduleWarning ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsScheduleModalOpen(false);
                    router.push('/app');
                  }}
                  className="px-6 py-2.5 bg-gradient-to-r from-blue-deep to-blue text-white rounded-lg text-xs font-bold shadow-md transition cursor-pointer"
                >
                  Got it, view scheduled posts
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setIsScheduleModalOpen(false)}
                    disabled={isScheduling}
                    className="px-4 py-2 bg-ink hover:bg-ink-raised rounded-lg text-xs text-paper-dim font-semibold border border-line cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmSchedule}
                    disabled={isScheduling}
                    className="px-6 py-2.5 bg-gradient-to-r from-blue-deep to-blue hover:opacity-95 text-white rounded-lg text-xs font-bold shadow-md transition cursor-pointer disabled:opacity-50"
                  >
                    {isScheduling ? 'Scheduling...' : 'Confirm Schedule'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Publish Confirmation Modal */}
      {isPublishModalOpen && (
        <div className="fixed inset-0 z-50 bg-ink/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-ink-panel border border-line rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col shadow-2xl text-paper">
            {/* Modal Header */}
            <div className="flex justify-between items-center border-b border-line p-5">
              <h2 className="text-lg font-bold tracking-tight text-paper">
                Publish to LinkedIn
              </h2>
              {publishStatus !== 'publishing' && (
                <button
                  onClick={() => setIsPublishModalOpen(false)}
                  className="text-paper-dim hover:text-paper transition-all font-bold text-lg cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Modal Body */}
            <div className="p-6 flex flex-col gap-5">
              {publishStatus === 'idle' && (
                <>
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-semibold text-paper-dim uppercase tracking-wider font-mono">
                      Previewing post
                    </span>
                    <div className="border border-line rounded-xl overflow-hidden pointer-events-none scale-95 origin-top mb-[-1.5rem]">
                      <Preview text={text} userName={userInfo.name} avatarUrl={userInfo.image} />
                    </div>
                  </div>

                  {firstComment && (
                    <div className="bg-ink/40 border border-line rounded-lg p-3.5 flex flex-col gap-1.5 mt-2">
                      <span className="text-xs font-semibold text-blue uppercase tracking-wider flex items-center gap-1.5 font-mono">
                        💬 Auto-Comment Enabled
                      </span>
                      <p className="text-sm text-paper font-mono break-all line-clamp-2">
                        {firstComment}
                      </p>
                    </div>
                  )}
                </>
              )}

              {publishStatus === 'publishing' && (
                <div className="flex flex-col items-center justify-center gap-4 py-12">
                  <div className="w-12 h-12 border-4 border-blue border-t-transparent rounded-full animate-spin" />
                  <div className="flex flex-col items-center gap-1.5 text-center">
                    <h3 className="font-semibold text-paper">Publishing now...</h3>
                    <p className="text-xs text-paper-dim">
                      Sending your post to LinkedIn. This may take a few seconds.
                    </p>
                  </div>
                </div>
              )}

              {publishStatus === 'success' && (
                <div className="flex flex-col gap-6 items-center py-6 text-center">
                  <div className="w-16 h-16 bg-green/10 text-green rounded-full flex items-center justify-center text-3xl font-bold border border-green/20">
                    ✓
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-lg font-bold text-paper">Successfully Published!</h3>
                    <p className="text-sm text-paper-dim">
                      Your post is now live on LinkedIn.
                    </p>
                  </div>

                  <a
                    href={`https://www.linkedin.com/feed/update/${publishUrn}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-2.5 bg-gradient-to-r from-blue-deep to-blue hover:opacity-95 rounded-lg text-sm font-bold text-white shadow-md transition-all flex items-center gap-2"
                  >
                    🚀 View Post on LinkedIn ↗
                  </a>

                  {/* First 90 Minutes Playbook Nudge Card */}
                  <div className="w-full bg-ink border border-line rounded-xl p-5 text-left flex flex-col gap-3">
                    <span className="text-xs font-bold text-blue uppercase tracking-wider font-mono">🎯 The First-90-Minutes Playbook (Golden Window)</span>
                    <div className="text-[11px] text-paper-dim leading-relaxed flex flex-col gap-2 font-mono">
                      <p>
                        ⏱️ <strong>Stay Active for ~90 min:</strong> Reply to every comment with a question. Early reply velocity can drive ~30% more lifetime reach.
                      </p>
                      <p>
                        💬 <strong>Prime Early Comments:</strong> Reach out to 2-3 colleagues/peers to start genuine conversation on the post immediately.
                      </p>
                      <p>
                        🔗 <strong>Link in Comment 1:</strong> Keep external links in the first comment (Compose has already attempted to post this, check below if it failed).
                      </p>
                      <p>
                        ✏️ <strong>Do Not Edit:</strong> Avoid editing the post body in the first hour, as it can reset/disturb early algorithm distribution.
                      </p>
                    </div>
                  </div>

                  {publishCommentFailed && (
                    <div className="w-full bg-red/10 border border-red/20 rounded-xl p-4 flex flex-col gap-3 text-left">
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-semibold text-red font-mono">
                          ⚠️ Auto-Comment Failed
                        </span>
                        <p className="text-xs text-paper-dim">
                          The post succeeded but we couldn&apos;t automatically publish the first comment. Copy it below to paste it manually.
                        </p>
                      </div>
                      <div className="relative">
                        <textarea
                          readOnly
                          value={firstComment}
                          className="w-full bg-ink border border-line rounded-lg p-2.5 text-xs text-paper font-mono h-16 resize-none"
                        />
                        <button
                          onClick={async () => {
                            await navigator.clipboard.writeText(firstComment);
                            showToast('Comment copied to clipboard!');
                          }}
                          className="absolute right-2.5 bottom-2.5 px-3 py-1 bg-blue/10 text-blue hover:bg-blue/20 text-[10px] font-bold rounded border border-blue/20 transition cursor-pointer"
                        >
                          Copy Comment
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {publishStatus === 'failed' && publishError && (
                <div className="flex flex-col gap-5 py-4 text-left">
                  <div className="flex items-center gap-4 border-b border-line pb-4">
                    <div className="w-12 h-12 bg-red/10 text-red rounded-full flex items-center justify-center text-xl font-bold border border-red/20 flex-shrink-0">
                      ✕
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <h3 className="font-bold text-paper">Publishing Failed</h3>
                      <p className="text-xs text-red font-mono">
                        {publishError.reason === 'auth'
                          ? 'Authentication required. Please reconnect your account.'
                          : publishError.reason === 'rate_limited'
                          ? 'Rate limit exceeded. Try again in a minute.'
                          : publishError.reason === 'linkedin_4xx'
                          ? 'LinkedIn Validation Error.'
                          : 'An unexpected API error occurred.'}
                      </p>
                    </div>
                  </div>

                  {publishError.reason === 'auth' && (
                    <div className="bg-red/5 border border-red/10 rounded-xl p-4 flex flex-col gap-3">
                      <p className="text-xs text-paper-dim">
                        Your LinkedIn connection is invalid, expired, or doesn&apos;t have permissions (w_member_social). Reconnecting will trigger the login flow. Your draft will be saved.
                      </p>
                      <button
                        onClick={handleReconnect}
                        className="px-4 py-2.5 bg-blue hover:opacity-90 rounded-lg text-xs font-bold text-white shadow-md transition-all self-start cursor-pointer"
                      >
                        Reconnect LinkedIn
                      </button>
                    </div>
                  )}

                  {publishError.detail && (
                    <details className="w-full bg-ink border border-line rounded-lg p-3 text-xs font-mono text-paper-dim">
                      <summary className="cursor-pointer font-semibold select-none hover:text-paper">
                        Expand Raw Error Details
                      </summary>
                      <pre className="mt-2 whitespace-pre-wrap max-h-40 overflow-y-auto text-[10px] leading-relaxed">
                        {publishError.detail}
                      </pre>
                    </details>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-t border-line p-5 flex justify-end gap-3">
              {publishStatus === 'idle' && (
                <>
                  <button
                    onClick={() => setIsPublishModalOpen(false)}
                    className="px-4 py-2 bg-ink hover:bg-ink-raised border border-line rounded-lg text-xs font-semibold text-paper transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmPublish}
                    className="px-5 py-2 bg-gradient-to-r from-blue-deep to-blue hover:opacity-95 rounded-lg text-xs font-bold text-white shadow-md transition-all cursor-pointer"
                  >
                    Confirm & Publish
                  </button>
                </>
              )}

              {publishStatus === 'success' && (
                <button
                  onClick={() => setIsPublishModalOpen(false)}
                  className="px-5 py-2 bg-ink hover:bg-ink-raised border border-line rounded-lg text-xs font-semibold text-paper transition cursor-pointer"
                >
                  Close
                </button>
              )}

              {publishStatus === 'failed' && (
                <>
                  <button
                    onClick={() => setIsPublishModalOpen(false)}
                    className="px-4 py-2 bg-ink hover:bg-ink-raised border border-line rounded-lg text-xs font-semibold text-paper transition cursor-pointer"
                  >
                    Dismiss
                  </button>
                  {publishError?.reason !== 'auth' && (
                    <button
                      onClick={handleConfirmPublish}
                      className="px-5 py-2 bg-gradient-to-r from-blue-deep to-blue hover:opacity-95 rounded-lg text-xs font-bold text-white shadow-md transition-all cursor-pointer"
                    >
                      Retry
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-ink flex items-center justify-center text-paper-dim">
          <div className="text-center font-mono">Loading draft...</div>
        </div>
      }
    >
      <EditorPageInner />
    </Suspense>
  );
}
