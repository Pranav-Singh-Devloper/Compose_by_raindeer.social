'use client';

import React, { useState, useEffect } from 'react';
import { LINKEDIN_PREVIEW_THEMES, LINKEDIN_DEVICE_CONFIGS } from '@/lib/preview/constants';
import { measureFold } from '@/lib/preview/measure';
import { useMotionSafe } from '@/components/ui/MotionSafe';
import { Smartphone, Monitor, Sun, Moon } from 'lucide-react';

interface PreviewProps {
  text: string;
  userName?: string;
  avatarUrl?: string;
}

export const Preview: React.FC<PreviewProps> = ({
  text,
  userName = 'LinkedIn Member',
  avatarUrl,
}) => {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('preview-theme');
      if (savedTheme === 'light' || savedTheme === 'dark') {
        return savedTheme;
      }
    }
    return 'light';
  });
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const { reduceMotion } = useMotionSafe();

  // Local state for dynamically loaded preview configuration (defaults to file fallbacks)
  const [configData, setConfigData] = useState({
    deviceConfigs: LINKEDIN_DEVICE_CONFIGS,
    themes: LINKEDIN_PREVIEW_THEMES,
  });

  useEffect(() => {
    let active = true;
    async function loadConfig() {
      try {
        const res = await fetch('/api/remote-config');
        if (res.ok && active) {
          const data = await res.json();
          if (data && data.deviceConfigs && data.themes) {
            setConfigData({
              deviceConfigs: data.deviceConfigs,
              themes: data.themes,
            });
          }
        }
      } catch {
        // Silently fallback to compiled defaults
      }
    }
    loadConfig();
    return () => {
      active = false;
    };
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('preview-theme', newTheme);
  };

  const config = configData.deviceConfigs[device];
  const themeColors = configData.themes[theme];

  const { truncated, foldIndex } = measureFold(text, device, config);

  const displayPostText = truncated && !isExpanded
    ? text.slice(0, foldIndex)
    : text;

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Controls toolbar */}
      <div className="flex justify-between items-center bg-ink-panel border border-line p-3 rounded-xl text-sm text-paper-dim">
        <span className="font-semibold text-paper font-sans">Live preview</span>
        <div className="flex items-center gap-1.5">
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-lg hover:bg-ink-raised border border-transparent hover:border-line text-paper-dim hover:text-paper transition cursor-pointer"
            title={theme === 'light' ? 'Switch to Dark Preview' : 'Switch to Light Preview'}
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          
          <div className="w-[1px] h-4 bg-line-strong mx-1" />
          
          {/* Device selectors */}
          <button
            onClick={() => { setDevice('mobile'); setIsExpanded(false); }}
            className={`p-1.5 rounded-lg border transition cursor-pointer ${device === 'mobile' ? 'bg-blue/10 text-blue border-blue' : 'bg-ink-raised border-line text-paper-dim hover:text-paper'}`}
            title="Mobile preview"
          >
            <Smartphone className="w-4 h-4" />
          </button>
          <button
            onClick={() => { setDevice('desktop'); setIsExpanded(false); }}
            className={`p-1.5 rounded-lg border transition cursor-pointer ${device === 'desktop' ? 'bg-blue/10 text-blue border-blue' : 'bg-ink-raised border-line text-paper-dim hover:text-paper'}`}
            title="Desktop preview"
          >
            <Monitor className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Preview Device Wrapper */}
      <div 
        style={{
          backgroundColor: themeColors.canvas,
          transition: reduceMotion ? 'none' : 'background-color 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="flex justify-center items-start p-6 border border-line rounded-xl overflow-hidden min-h-[400px]"
      >
        {/* Frame container */}
        <div
          style={{
            width: `${config.widthPx}px`,
            backgroundColor: themeColors.canvas,
            transition: reduceMotion ? 'none' : 'all 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className={`rounded-xl border ${theme === 'light' ? 'border-gray-200' : 'border-neutral-800'} p-4 flex flex-col font-sans shadow-2xl overflow-hidden`}
        >
          {/* Card body */}
          <div
            style={{
              backgroundColor: themeColors.card,
              color: themeColors.text,
            }}
            className="rounded-lg p-4 flex flex-col gap-3"
          >
            {/* Header / Profile info */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-neutral-300 overflow-hidden flex-shrink-0">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-neutral-400 flex items-center justify-center text-white font-bold text-sm">
                      {userName[0]}
                    </div>
                  )}
                </div>

                <div className="flex flex-col text-left">
                  <span className="font-semibold text-sm leading-tight">{userName}</span>
                  <span style={{ color: themeColors.text2 }} className="text-[11px] leading-tight mt-0.5">
                    LinkedIn Member · Now · 🌐
                  </span>
                </div>
              </div>

              {/* Platform Badge */}
              <div className="text-[11px] font-semibold text-[#0a66c2] flex items-center gap-1">
                <span>in Post</span>
              </div>
            </div>

            {/* Post content */}
            <div
              style={{
                fontFamily: config.fontStack,
                fontSize: `${config.fontSizePx}px`,
                lineHeight: `${config.lineHeightPx}px`,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
              className="text-left"
              suppressHydrationWarning
            >
              {displayPostText || <span className="text-gray-400 italic">Start writing and your post will appear here...</span>}
              {truncated && !isExpanded && (
                <button
                  onClick={() => setIsExpanded(true)}
                  style={{
                    color: themeColors.link,
                  }}
                  className="font-semibold ml-1 hover:underline focus:outline-none"
                >
                  ...see more
                </button>
              )}
              {truncated && isExpanded && (
                <button
                  onClick={() => setIsExpanded(false)}
                  style={{
                    color: themeColors.link,
                  }}
                  className="font-semibold ml-1 hover:underline focus:outline-none block mt-1"
                >
                  Show less
                </button>
              )}
            </div>

            {/* Footer Divider / Interaction Bar */}
            <div style={{ borderColor: themeColors.divider }} className="border-t pt-2 flex justify-around text-xs font-semibold select-none mt-2">
              <span style={{ color: themeColors.text2 }} className="flex items-center gap-1 p-2 rounded cursor-pointer hover:bg-neutral-500/10 transition">
                👍 Like
              </span>
              <span style={{ color: themeColors.text2 }} className="flex items-center gap-1 p-2 rounded cursor-pointer hover:bg-neutral-500/10 transition">
                💬 Comment
              </span>
              <span style={{ color: themeColors.text2 }} className="flex items-center gap-1 p-2 rounded cursor-pointer hover:bg-neutral-500/10 transition">
                🔁 Repost
              </span>
              <span style={{ color: themeColors.text2 }} className="flex items-center gap-1 p-2 rounded cursor-pointer hover:bg-neutral-500/10 transition">
                📨 Send
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="text-[11px] font-mono text-paper-faint text-center mt-1 leading-relaxed">
        This is exactly where LinkedIn cuts to &quot;…see more&quot; on desktop. Toggle mobile to check the tighter fold.
      </div>
    </div>
  );
};
