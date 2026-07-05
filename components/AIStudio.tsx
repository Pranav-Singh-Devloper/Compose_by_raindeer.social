'use client';

import React, { useState, useEffect, useRef } from 'react';
import templatesData from '@/lib/frameworks/templates.json';
import { buildMessages, Template, StyleProfile, ChatMessage } from '@/lib/frameworks/engine';
import { getActiveKey, getActiveKeyId } from '@/lib/vault/vault';
import ModelPicker from './ModelPicker';
import TavilyResearch from './TavilyResearch';
import LimitMeter from './LimitMeter';

// We import the limits tracker to update snapshots after each request
import { updateRateLimitSnapshot } from '@/lib/limits/limits';
import { classifyAndEscalate429 } from '@/lib/limits/escalation';

interface AIStudioProps {
  onInsert: (text: string, frameworkId: string) => void;
  currentEditorText: string;
}

export default function AIStudio({ onInsert, currentEditorText }: AIStudioProps) {
  const [activeTemplate, setActiveTemplate] = useState<Template | null>(null);
  const [slotValues, setSlotValues] = useState<Record<string, string>>({});
  const [selectedModel, setSelectedModel] = useState<string>('');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedText, setGeneratedText] = useState('');
  const [error, setError] = useState('');
  
  // Ephemeral research context and style profile flags (wired in T7/T8)
  const [includeResearch, setIncludeResearch] = useState(false);
  const [researchSnippet, setResearchSnippet] = useState('');
  const [includeStyleProfile, setIncludeStyleProfile] = useState(false);
  const [styleProfileData, setStyleProfileData] = useState<StyleProfile | null>(null);

  // References for aborting streams
  const abortControllerRef = useRef<AbortController | null>(null);

  // Load Style Profile from API on mount
  useEffect(() => {
    async function fetchStyleProfile() {
      try {
        const res = await fetch('/api/style-profile');
        if (res.ok) {
          const data = await res.json();
          if (data && data.derived) {
            setStyleProfileData(data);
            setIncludeStyleProfile(true);
          }
        }
      } catch {
        // Fail silently, style profile optional
      }
    }
    fetchStyleProfile();
  }, []);

  // Handle slot value inputs
  const handleSlotChange = (slot: string, value: string) => {
    setSlotValues((prev) => ({ ...prev, [slot]: value }));
  };

  const handleCancelGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsGenerating(false);
    }
  };

  const runGeneration = async (messages: ChatMessage[], _frameworkId: string) => {
    void _frameworkId;
    setError('');
    setIsGenerating(true);
    setGeneratedText('');

    const keyId = await getActiveKeyId('groq');
    const apiKey = await getActiveKey('groq');
    if (!keyId || !apiKey) {
      setError('Please configure and select an active Groq API key in Settings.');
      setIsGenerating(false);
      return;
    }

    if (!selectedModel) {
      setError('Please select a Groq model.');
      setIsGenerating(false);
      return;
    }

    abortControllerRef.current = new AbortController();

    try {
      const res = await fetch('/api/proxy/groq', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: selectedModel,
          messages,
          stream: true,
        }),
        signal: abortControllerRef.current.signal,
      });

      // Parse headers for limits tracker (T9)
      await updateRateLimitSnapshot(keyId, selectedModel, res.headers);

      if (res.status === 429) {
        // Escalate 429 rate limit errors (T9)
        const errorBody = await res.json().catch(() => ({}));
        await classifyAndEscalate429(errorBody, res.headers, selectedModel, keyId);
        throw new Error('Rate limit reached (429). See escalation suggestions.');
      }

      if (!res.ok) {
        const errDetails = await res.json().catch(() => ({}));
        throw new Error(errDetails.error?.message || `API Error: ${res.statusText} (${res.status})`);
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error('Readable stream not supported by proxy response.');
      }

      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        
        // Save the last partial line back to the buffer
        buffer = lines.pop() || '';

        for (const line of lines) {
          const cleanLine = line.trim();
          if (!cleanLine) continue;

          if (cleanLine.startsWith('data: ')) {
            const dataStr = cleanLine.slice(6);
            if (dataStr === '[DONE]') {
              break;
            }
            try {
              const json = JSON.parse(dataStr);
              const textChunk = json.choices?.[0]?.delta?.content || '';
              setGeneratedText((prev) => prev + textChunk);
            } catch {
              // Ignore JSON parse errors on partial streams
            }
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        // Cancelled by user
        return;
      }
      const msg = err instanceof Error ? err.message : 'Failed to generate post';
      setError(msg);
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const handleGenerate = async () => {
    if (!activeTemplate) return;
    
    // Compile prompts using the engine
    const messages = buildMessages(
      activeTemplate,
      slotValues,
      includeStyleProfile ? styleProfileData : null,
      includeResearch ? researchSnippet : null
    );

    await runGeneration(messages, activeTemplate.id);
  };

  const handleRegenerateHook = async () => {
    if (!currentEditorText.trim()) {
      setError('Cannot regenerate hook on an empty editor.');
      return;
    }

    const messages: ChatMessage[] = [
      {
        role: 'system',
        content:
          'You are an expert LinkedIn ghostwriter. Rewrite ONLY the hook (the first 1-2 lines) of the LinkedIn post to make it more hooky, contrarian, or curiosity-inducing. Do NOT modify the rest of the post. Preserve the paragraphs, length, and content exactly. Return the entire post with the new hook. Do NOT use any markdown formatting.',
      },
      {
        role: 'user',
        content: `Current Post:\n---\n${currentEditorText}\n---`,
      },
    ];

    await runGeneration(messages, activeTemplate?.id || 'hook-tune');
  };

  return (
    <div className="flex flex-col gap-6 bg-[#0D1524] border border-[rgba(148,171,255,0.10)] rounded-xl p-5 text-sm h-full">
      <div className="flex justify-between items-center border-b border-[rgba(148,171,255,0.10)] pb-3">
        <h2 className="text-base font-bold font-display text-white">AI Generation Studio</h2>
      </div>

      {/* Model Picker */}
      <ModelPicker selectedModel={selectedModel} setSelectedModel={setSelectedModel} />

      {/* API Quota Meter */}
      <LimitMeter />

      {/* Tavily Research Panel */}
      <TavilyResearch
        onResearchGenerated={setResearchSnippet}
        includeResearch={includeResearch}
        setIncludeResearch={setIncludeResearch}
      />

      {/* Template Picker */}
      {!activeTemplate ? (
        <div className="space-y-4">
          <label className="text-xs font-semibold text-[#9CA3AF]">Choose a Framework</label>
          <div className="grid grid-cols-1 gap-3 max-h-[350px] overflow-y-auto pr-1">
            {templatesData.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setActiveTemplate(t as Template);
                  setSlotValues({});
                }}
                className="p-4 rounded-xl border border-[#22314D] bg-[#161F30] hover:border-[#38BDF8] text-left transition-all group"
              >
                <div className="font-bold text-xs text-white group-hover:text-[#38BDF8]">
                  {t.name}
                </div>
                <div className="text-[11px] text-[#9CA3AF] mt-1 line-clamp-2">
                  {t.description}
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="font-bold text-xs text-[#38BDF8]">{activeTemplate.name}</span>
            <button
              onClick={() => setActiveTemplate(null)}
              className="text-xs text-[#9CA3AF] hover:text-white transition"
            >
              ← Back to list
            </button>
          </div>

          {/* Slot Inputs */}
          <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
            {activeTemplate.slots.map((slot) => {
              const label = slot
                .split('_')
                .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                .join(' ');
              return (
                <div key={slot} className="space-y-1">
                  <label className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                    {label}
                  </label>
                  <textarea
                    rows={2}
                    value={slotValues[slot] || ''}
                    onChange={(e) => handleSlotChange(slot, e.target.value)}
                    placeholder={`Provide details for ${label.toLowerCase()}...`}
                    className="w-full bg-[#161F30] border border-[#22314D] rounded-lg p-2 text-xs text-[#F3F4F6] focus:border-[#38BDF8] outline-none resize-none"
                  />
                </div>
              );
            })}
          </div>

          {/* Style Profile Checkbox (if loaded) */}
          {styleProfileData && (
            <label className="flex items-center gap-2 text-xs text-[#9CA3AF] cursor-pointer">
              <input
                type="checkbox"
                checked={includeStyleProfile}
                onChange={(e) => setIncludeStyleProfile(e.target.checked)}
                className="rounded border-[#22314D] bg-[#161F30] text-[#38BDF8] outline-none"
              />
              Inject Style Profile ({styleProfileData.derived.avgSentenceLength.toFixed(0)}w avg)
            </label>
          )}

          {/* Action Row */}
          <div className="flex gap-2">
            {!isGenerating ? (
              <button
                onClick={handleGenerate}
                disabled={activeTemplate.slots.some((s) => !slotValues[s]?.trim())}
                className="flex-1 py-2 text-xs font-semibold bg-gradient-to-r from-[#0077B5] to-[#38BDF8] text-white rounded-lg hover:opacity-90 disabled:opacity-40 transition-opacity"
              >
                Generate Draft
              </button>
            ) : (
              <button
                onClick={handleCancelGeneration}
                className="flex-1 py-2 text-xs font-semibold bg-red-950/40 border border-red-900 text-red-400 rounded-lg hover:bg-red-950/60 transition-colors animate-pulse"
              >
                Stop Generating
              </button>
            )}
          </div>
        </div>
      )}

      {/* Generated Result Pane */}
      {(generatedText || isGenerating || error) && (
        <div className="border-t border-[rgba(148,171,255,0.10)] pt-4 mt-auto space-y-3">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-white">Result Pane</span>
            {selectedModel && activeTemplate && (
              <span className="text-[10px] text-[#9CA3AF] font-mono">
                {selectedModel} ({activeTemplate.id})
              </span>
            )}
          </div>

          {error && (
            <div className="p-3 bg-red-950/20 border border-red-900/50 text-red-400 rounded-lg text-xs">
              {error}
            </div>
          )}

          {generatedText && (
            <div className="bg-[#0B0F19] border border-[#22314D] rounded-lg p-3 text-xs font-sans text-[#F3F4F6] whitespace-pre-wrap max-h-[250px] overflow-y-auto leading-relaxed">
              {generatedText}
            </div>
          )}

          {generatedText && !isGenerating && (
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => onInsert(generatedText, activeTemplate?.id || 'raw')}
                className="py-1.5 text-[10px] font-semibold bg-[#22314D] hover:bg-[#38BDF8] text-white rounded transition-colors"
              >
                Insert Editor
              </button>
              <button
                onClick={handleGenerate}
                className="py-1.5 text-[10px] font-semibold bg-[#131D31] hover:bg-[#22314D] text-[#38BDF8] rounded border border-[#22314D] transition-colors"
              >
                Regenerate
              </button>
              <button
                onClick={handleRegenerateHook}
                className="py-1.5 text-[10px] font-semibold bg-[#131D31] hover:bg-[#22314D] text-[#38BDF8] rounded border border-[#22314D] transition-colors"
                title="Rewrite only the hook of the generated text"
              >
                Tune Hook
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
