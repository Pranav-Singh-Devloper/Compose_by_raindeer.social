'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Preview } from '@/components/Preview';
import { bold, italic, boldItalic, monospace, BULLETS, LINE_SPACER } from '@/lib/formatter/unicode';
import { useMotionSafe } from '@/components/ui/MotionSafe';
import Link from 'next/link';
import AIStudio from '@/components/AIStudio';

export default function EditorPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const postId = searchParams.get('id');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [text, setText] = useState<string>('');
  const [firstComment, setFirstComment] = useState<string>('');
  const [framework, setFramework] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error' | 'idle'>('idle');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { reduceMotion } = useMotionSafe();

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
  }, [text, firstComment, framework, postId, isLoading, saveStatus]);

  // Handle inputs by user, triggering saving status
  const handleTextChange = (val: string) => {
    setText(val);
    if (!isLoading) {
      setSaveStatus('saving');
    }
  };

  const handleCommentChange = (val: string) => {
    setFirstComment(val);
    if (!isLoading) {
      setSaveStatus('saving');
    }
  };

  const handleInsertAI = (aiText: string, frameworkId: string) => {
    setText(aiText);
    setFramework(frameworkId);
    if (!isLoading) {
      setSaveStatus('saving');
    }
  };

  // Helper: Apply formatting function to current textarea selection
  const applyFormatting = (formatFn: (s: string) => string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selection = text.substring(start, end);

    if (start === end) return; // Nothing selected

    const formatted = formatFn(selection);
    const newText = text.substring(0, start) + formatted + text.substring(end);
    
    handleTextChange(newText);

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
    handleTextChange(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + insertText.length, start + insertText.length);
    }, 0);
  };

  // Keyboard shortcuts (Cmd/Ctrl + B, Cmd/Ctrl + I)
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
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  // Calculate Unicode code points count
  const charCount = [...text].length;

  if (isLoading && postId) {
    return (
      <div className="min-h-screen bg-[#070B14] flex items-center justify-center text-[#93A5C4]">
        <div className="text-center font-mono">Loading draft...</div>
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
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Navigation & Status Header */}
        <div className="flex justify-between items-center border-b border-[rgba(148,171,255,0.10)] pb-4">
          <div className="flex items-center gap-4">
            <Link
              href="/app"
              className="text-sm font-semibold text-[#93A5C4] hover:text-[#E8EDF7] transition flex items-center gap-1"
            >
              ← Dashboard
            </Link>
            <h1 className="text-xl font-bold font-sans tracking-tight">Post Editor</h1>
          </div>

          <div className="flex items-center gap-4 text-sm">
            {saveStatus === 'saving' && (
              <span className="text-[#93A5C4] font-mono">Saving...</span>
            )}
            {saveStatus === 'saved' && (
              <span className="text-[#34D399] font-mono">● Saved</span>
            )}
            {saveStatus === 'error' && (
              <span className="text-[#F87171] font-mono">● Error saving</span>
            )}
          </div>
        </div>

        {/* Workspace Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
          {/* Left panel: AI Studio */}
          <div className="xl:col-span-4 flex flex-col gap-4">
            <AIStudio onInsert={handleInsertAI} currentEditorText={text} />
          </div>

          {/* Middle panel: Editor */}
          <div className="xl:col-span-4 flex flex-col gap-4">
            {/* Formatting Toolbar */}
            <div className="bg-[#0D1524] border border-[rgba(148,171,255,0.10)] rounded-lg p-2 flex flex-wrap gap-2 text-sm">
              <button
                onClick={() => applyFormatting(bold)}
                className="px-2.5 py-1 rounded bg-[#131D31] hover:bg-[#1E3A8A]/30 text-xs font-bold transition"
                title="Bold (Cmd+B)"
              >
                𝐀
              </button>
              <button
                onClick={() => applyFormatting(italic)}
                className="px-2.5 py-1 rounded bg-[#131D31] hover:bg-[#1E3A8A]/30 text-xs italic transition"
                title="Italic (Cmd+I)"
              >
                𝐴
              </button>
              <button
                onClick={() => applyFormatting(boldItalic)}
                className="px-2.5 py-1 rounded bg-[#131D31] hover:bg-[#1E3A8A]/30 text-xs font-bold italic transition"
                title="Bold Italic"
              >
                𝑨
              </button>
              <button
                onClick={() => applyFormatting(monospace)}
                className="px-2.5 py-1 rounded bg-[#131D31] hover:bg-[#1E3A8A]/30 text-xs font-mono transition"
                title="Monospace"
              >
                𝙰
              </button>
              <div className="w-[1px] bg-[rgba(148,171,255,0.10)] my-1" />
              <button
                onClick={() => insertAtCursor(BULLETS.bullet + ' ')}
                className="px-2.5 py-1 rounded bg-[#131D31] hover:bg-[#1E3A8A]/30 text-xs transition"
                title="Bullet point"
              >
                • Bullet
              </button>
              <button
                onClick={() => insertAtCursor(BULLETS.triangle + ' ')}
                className="px-2.5 py-1 rounded bg-[#131D31] hover:bg-[#1E3A8A]/30 text-xs transition"
                title="Triangle bullet"
              >
                ▸ Triangle
              </button>
              <button
                onClick={() => insertAtCursor(BULLETS.arrow + ' ')}
                className="px-2.5 py-1 rounded bg-[#131D31] hover:bg-[#1E3A8A]/30 text-xs transition"
                title="Arrow bullet"
              >
                → Arrow
              </button>
              <button
                onClick={() => insertAtCursor(LINE_SPACER)}
                className="px-2.5 py-1 rounded bg-[#131D31] hover:bg-[#1E3A8A]/30 text-xs transition font-mono"
                title="Insert invisible line spacer"
              >
                [Spacer]
              </button>
            </div>

            {/* Input area */}
            <div className="flex flex-col gap-2 bg-[#0D1524] border border-[rgba(148,171,255,0.10)] rounded-lg p-4 focus-within:border-[rgba(148,171,255,0.22)] transition">
              <textarea
                ref={textareaRef}
                value={text}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="Write your LinkedIn post here... Select text to apply formatting."
                className="bg-transparent border-none outline-none resize-y min-h-[300px] w-full text-base font-sans text-[#E8EDF7] placeholder-[#93A5C4]/50"
              />
              
              {/* Character Counter */}
              <div className="flex justify-between items-center border-t border-[rgba(148,171,255,0.10)] pt-2 text-xs font-mono text-[#93A5C4]">
                <span>Unicode code points</span>
                <span className={charCount > 3000 ? 'text-[#F87171] font-bold' : ''}>
                  {charCount.toLocaleString()} / 3,000
                </span>
              </div>
            </div>

            {/* Optional First Comment Section */}
            <div className="bg-[#0D1524] border border-[rgba(148,171,255,0.10)] rounded-lg p-4 flex flex-col gap-2">
              <label className="text-sm font-semibold text-[#93A5C4]">First Comment (Auto-Publishes after post)</label>
              <textarea
                value={firstComment}
                onChange={(e) => handleCommentChange(e.target.value)}
                placeholder="Add an optional first comment (e.g. link to your site)..."
                className="bg-[#131D31] border border-[rgba(148,171,255,0.10)] focus:border-[rgba(148,171,255,0.22)] outline-none rounded-lg p-3 text-sm resize-none h-20 text-[#E8EDF7] placeholder-[#93A5C4]/40"
              />
            </div>
          </div>

          {/* Right panel: Preview */}
          <div className="xl:col-span-4 flex flex-col gap-4">
            <h2 className="text-sm font-semibold text-[#93A5C4] uppercase tracking-wider">Live LinkedIn Preview</h2>
            <Preview text={text} />
          </div>
        </div>
      </div>
    </div>
  );
}
