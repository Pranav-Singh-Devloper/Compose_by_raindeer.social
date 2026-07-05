'use client';

import React, { useState } from 'react';
import { LINKEDIN_PREVIEW_THEMES, LINKEDIN_DEVICE_CONFIGS } from '@/lib/preview/constants';
import { measureFold } from '@/lib/preview/measure';
import { useMotionSafe } from '@/components/ui/MotionSafe';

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

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('preview-theme', newTheme);
  };

  const config = LINKEDIN_DEVICE_CONFIGS[device];
  const themeColors = LINKEDIN_PREVIEW_THEMES[theme];

  const { truncated, foldIndex } = measureFold(text, device);

  const displayPostText = truncated && !isExpanded
    ? text.slice(0, foldIndex)
    : text;

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Controls toolbar */}
      <div className="flex justify-between items-center bg-[#0D1524] border border-[rgba(148,171,255,0.10)] p-3 rounded-lg text-sm text-[#93A5C4]">
        <div className="flex gap-2">
          <button
            onClick={() => { setDevice('desktop'); setIsExpanded(false); }}
            className={`px-3 py-1.5 rounded transition ${device === 'desktop' ? 'bg-[#2563EB] text-[#E8EDF7]' : 'hover:text-[#E8EDF7]'}`}
          >
            Desktop
          </button>
          <button
            onClick={() => { setDevice('mobile'); setIsExpanded(false); }}
            className={`px-3 py-1.5 rounded transition ${device === 'mobile' ? 'bg-[#2563EB] text-[#E8EDF7]' : 'hover:text-[#E8EDF7]'}`}
          >
            Mobile
          </button>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={toggleTheme}
            className="px-3 py-1.5 rounded bg-[#131D31] hover:text-[#E8EDF7] border border-[rgba(148,171,255,0.22)] transition"
          >
            Preview Theme: {theme === 'light' ? 'Light' : 'Dark'}
          </button>
        </div>
      </div>

      {/* Preview Device Wrapper */}
      <div className="flex justify-center items-start p-6 bg-[#070B14] border border-[rgba(148,171,255,0.10)] rounded-xl overflow-hidden min-h-[400px]">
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
                    <div className="w-full h-full bg-neutral-400 flex items-center justify-center text-white font-bold">
                      {userName[0]}
                    </div>
                  )}
                </div>

                <div className="flex flex-col">
                  <span className="font-semibold text-sm leading-tight">{userName}</span>
                  <span style={{ color: themeColors.text2 }} className="text-[11px] leading-tight">
                    Author · Now
                  </span>
                </div>
              </div>

              {/* Platform Chip */}
              <div className="flex items-center gap-1 bg-[#0A66C2]/10 text-[#0A66C2] px-2 py-0.5 rounded-full text-xs font-semibold">
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.779-1.75-1.75s.784-1.75 1.75-1.75 1.75.779 1.75 1.75-.784 1.75-1.75 1.75zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                </svg>
                <span>LinkedIn</span>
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
            >
              {displayPostText}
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
              <span style={{ color: themeColors.text2 }} className="flex items-center gap-1 p-2 rounded cursor-pointer transition">
                Like
              </span>
              <span style={{ color: themeColors.text2 }} className="flex items-center gap-1 p-2 rounded cursor-pointer transition">
                Comment
              </span>
              <span style={{ color: themeColors.text2 }} className="flex items-center gap-1 p-2 rounded cursor-pointer transition">
                Repost
              </span>
              <span style={{ color: themeColors.text2 }} className="flex items-center gap-1 p-2 rounded cursor-pointer transition">
                Send
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
