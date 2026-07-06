'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Preview } from '@/components/Preview';
import {
  bold,
  italic,
  monospace,
  underline,
  strikethrough,
  unformat,
  LINE_SPACER,
} from '@/lib/formatter/unicode';
import { useMotionSafe } from '@/components/ui/MotionSafe';
import Link from 'next/link';
import AIStudio from '@/components/AIStudio';

export default function EditorPage() {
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

  // Custom states
  const [isAIStudioOpen, setIsAIStudioOpen] = useState<boolean>(true);
  const [showEmojiPicker, setShowEmojiPicker] = useState<boolean>(false);
  const [userInfo, setUserInfo] = useState<{ name: string; image?: string }>({
    name: 'LinkedIn Member',
  });
  const [copied, setCopied] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Undo/Redo History Stack
  const [history, setHistory] = useState<string[]>(['']);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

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

  const handleInsertAI = (aiText: string, frameworkId: string) => {
    setFramework(frameworkId);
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
    showToast('Draft saved! LinkedIn publishing is in Phase 2.');
  };

  const handleSchedule = async () => {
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
    showToast('Draft saved! Scheduling is in Phase 3.');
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
            <button
              onClick={() => setIsAIStudioOpen(!isAIStudioOpen)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border border-[rgba(148,171,255,0.10)] transition-all ${
                isAIStudioOpen
                  ? 'bg-[#1E3A8A]/30 text-[#4D8DFF] border-[#4D8DFF]/30'
                  : 'bg-[#131D31] text-[#93A5C4] hover:text-[#E8EDF7]'
              }`}
            >
              {isAIStudioOpen ? 'Hide AI Studio' : 'Show AI Studio'}
            </button>
            <div className="w-[1px] h-4 bg-[rgba(148,171,255,0.10)]" />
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
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Left panel: AI Studio (collapsible) */}
          {isAIStudioOpen && (
            <div className="xl:col-span-4 flex flex-col gap-4">
              <AIStudio onInsert={handleInsertAI} currentEditorText={text} />
            </div>
          )}

          {/* Middle panel: Editor */}
          <div className={`${isAIStudioOpen ? 'xl:col-span-4' : 'xl:col-span-6'} flex flex-col gap-4`}>
            {/* Integrated Editor Box */}
            <div className="flex flex-col bg-[#0D1524] border border-[rgba(148,171,255,0.10)] rounded-xl focus-within:border-[rgba(148,171,255,0.22)] transition overflow-hidden">
              {/* Integrated Toolbar */}
              <div className="bg-[#131D31]/40 border-b border-[rgba(148,171,255,0.10)] p-2 flex flex-wrap items-center gap-1 text-sm select-none">
                {/* Bold */}
                <button
                  onClick={() => applyFormatting(bold)}
                  className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#1E3A8A]/30 text-xs font-bold transition text-[#E8EDF7]"
                  title="Bold (Cmd+B)"
                >
                  𝐁
                </button>
                {/* Italic */}
                <button
                  onClick={() => applyFormatting(italic)}
                  className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#1E3A8A]/30 text-xs italic transition text-[#E8EDF7]"
                  title="Italic (Cmd+I)"
                >
                  𝘐
                </button>
                {/* Underline */}
                <button
                  onClick={() => applyFormatting(underline)}
                  className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#1E3A8A]/30 text-xs underline transition text-[#E8EDF7]"
                  title="Underline (Cmd+U)"
                >
                  U̲
                </button>
                {/* Strikethrough */}
                <button
                  onClick={() => applyFormatting(strikethrough)}
                  className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#1E3A8A]/30 text-xs line-through transition text-[#E8EDF7]"
                  title="Strikethrough (Cmd+Shift+X)"
                >
                  S̶
                </button>
                {/* Monospace */}
                <button
                  onClick={() => applyFormatting(monospace)}
                  className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#1E3A8A]/30 text-xs font-mono transition text-[#E8EDF7]"
                  title="Monospace"
                >
                  𝙼
                </button>
                
                <div className="w-[1px] h-5 bg-[rgba(148,171,255,0.10)] mx-1" />
                
                {/* Emojis */}
                <div className="relative" ref={emojiPickerRef}>
                  <button
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#1E3A8A]/30 text-xs transition"
                    title="Insert emoji"
                  >
                    😃
                  </button>
                  {showEmojiPicker && (
                    <div className="absolute z-50 bottom-full mb-2 left-0 bg-[#131D31] border border-[rgba(148,171,255,0.22)] rounded-lg p-2 grid grid-cols-5 gap-1.5 shadow-2xl">
                      {['🚀', '🔥', '💡', '👏', '👇', '📝', '📈', '🎯', '🤝', '🤖', '💻', '🌟', '✅', '👀', '📌'].map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() => {
                            insertAtCursor(emoji);
                            setShowEmojiPicker(false);
                          }}
                          className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#1E3A8A]/40 text-base transition"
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
                  className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#1E3A8A]/30 text-xs transition"
                  title="Clear formatting"
                >
                  🧹
                </button>

                <div className="w-[1px] h-5 bg-[rgba(148,171,255,0.10)] mx-1" />

                {/* Undo */}
                <button
                  onClick={handleUndo}
                  disabled={historyIndex <= 0}
                  className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#1E3A8A]/30 text-xs transition disabled:opacity-30 disabled:hover:bg-transparent"
                  title="Undo"
                >
                  ↩
                </button>
                {/* Redo */}
                <button
                  onClick={handleRedo}
                  disabled={historyIndex >= history.length - 1}
                  className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#1E3A8A]/30 text-xs transition disabled:opacity-30 disabled:hover:bg-transparent"
                  title="Redo"
                >
                  ↪
                </button>

                <div className="w-[1px] h-5 bg-[rgba(148,171,255,0.10)] mx-1" />

                {/* Bullet list */}
                <button
                  onClick={() => formatList('bullet')}
                  className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#1E3A8A]/30 text-xs transition"
                  title="Bullet list"
                >
                  •⦙
                </button>
                {/* Numbered list */}
                <button
                  onClick={() => formatList('number')}
                  className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#1E3A8A]/30 text-xs transition"
                  title="Numbered list"
                >
                  1.⦙
                </button>

                <div className="w-[1px] h-5 bg-[rgba(148,171,255,0.10)] mx-1" />

                {/* Spacer */}
                <button
                  onClick={() => insertAtCursor(LINE_SPACER)}
                  className="px-2 h-8 flex items-center justify-center rounded hover:bg-[#1E3A8A]/30 text-[10px] font-mono transition text-[#93A5C4]"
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
                  className="bg-transparent border-none outline-none resize-y min-h-[350px] w-full text-base font-sans text-[#E8EDF7] placeholder-[#93A5C4]/40"
                />
                
                {/* Character Counter */}
                <div className="flex justify-between items-center border-t border-[rgba(148,171,255,0.10)] pt-2 text-[10px] font-mono text-[#93A5C4]">
                  <span>Unicode code points</span>
                  <span className={charCount > 3000 ? 'text-[#F87171] font-bold' : ''}>
                    {charCount.toLocaleString()} / 3,000
                  </span>
                </div>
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

            {/* Action Bar */}
            <div className="grid grid-cols-3 gap-4">
              <button
                onClick={handleCopyText}
                className="px-4 py-2.5 bg-[#131D31] hover:bg-[#1E3A8A]/30 border border-[rgba(148,171,255,0.10)] hover:border-[rgba(148,171,255,0.22)] text-xs font-semibold rounded-lg transition text-[#E8EDF7]"
              >
                {copied ? 'Copied!' : 'Copy text'}
              </button>
              <button
                onClick={handleSchedule}
                className="px-4 py-2.5 bg-[#FBBF24]/10 hover:bg-[#FBBF24]/20 border border-[#FBBF24]/30 text-xs font-semibold rounded-lg transition text-[#FBBF24]"
              >
                Schedule
              </button>
              <button
                onClick={handlePostNow}
                className="px-4 py-2.5 bg-gradient-to-r from-[#1E40AF] to-[#3B82F6] hover:from-[#2563EB] hover:to-[#4D8DFF] text-xs font-bold rounded-lg transition text-white"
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
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-[#131D31] border border-[rgba(148,171,255,0.22)] px-4 py-2.5 rounded-lg shadow-2xl text-xs font-mono text-[#E8EDF7] z-50 animate-in fade-in slide-in-from-bottom-4 duration-200">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
