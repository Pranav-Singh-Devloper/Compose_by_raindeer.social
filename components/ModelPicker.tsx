'use client';

import React, { useState, useEffect } from 'react';
import { getActiveKey, getActiveKeyId } from '@/lib/vault/vault';

// Client-side cache wrapper to comply with purity rules
const modelCache = {
  list: null as string[] | null,
  expiry: 0,
  get(): string[] | null {
    if (typeof window === 'undefined') return null;
    const now = Date.now();
    if (this.list && now < this.expiry) {
      return this.list;
    }
    return null;
  },
  set(list: string[]) {
    if (typeof window === 'undefined') return;
    this.list = list;
    this.expiry = Date.now() + 5 * 60 * 1000;
  }
};

interface ModelPickerProps {
  onModelSelect?: (modelId: string) => void;
  selectedModel?: string;
  setSelectedModel?: (modelId: string) => void;
}

export default function ModelPicker({
  onModelSelect,
  selectedModel: externalSelectedModel,
  setSelectedModel: externalSetSelectedModel,
}: ModelPickerProps) {
  const [models, setModels] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');

  // Determine active model from props or state
  const activeModel = externalSelectedModel !== undefined ? externalSelectedModel : selected;

  useEffect(() => {
    let active = true;

    async function loadModels() {
      setError('');
      setWarning('');

      const activeKeyId = await getActiveKeyId('groq');
      if (!activeKeyId) {
        if (active) setError('Please add a Groq API key in Settings.');
        return;
      }

      const rawKey = await getActiveKey('groq');
      if (!rawKey) {
        if (active) setError('Active Groq key is unavailable. Please verify your passphrase.');
        return;
      }

      // 1. Check client-side cache
      const cached = modelCache.get();
      if (cached) {
        if (active) {
          setModels(cached);
          await loadSavedModel(cached, activeKeyId);
        }
        return;
      }

      if (active) setLoading(true);
      try {
        const res = await fetch('/app/api/proxy/groq/models', {
          headers: { 'Authorization': `Bearer ${rawKey}` },
        });

        if (!res.ok) {
          throw new Error(`Failed to fetch models from Groq (${res.status})`);
        }

        const data = await res.json();
        const rawList = data.data || [];
        
        // Filter out non-chat models (graceful fallback)
        const chatModels = rawList
          .map((m: { id: string }) => m.id)
          .filter((id: string) => {
            const lower = id.toLowerCase();
            return !lower.includes('whisper') && !lower.includes('embed') && !lower.includes('guard');
          });

        if (chatModels.length === 0) {
          throw new Error('No chat-capable models returned from Groq');
        }

        modelCache.set(chatModels);

        if (active) {
          setModels(chatModels);
          await loadSavedModel(chatModels, activeKeyId);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error fetching models';
        if (active) setError(msg);
      } finally {
        if (active) setLoading(false);
      }
    }

    async function loadSavedModel(modelsList: string[], keyId: string) {
      const savedModelKey = `selectedModelId_${keyId}`;
      const saved = localStorage.getItem(savedModelKey);

      const updateSelection = (val: string) => {
        if (externalSetSelectedModel) {
          externalSetSelectedModel(val);
        } else {
          setSelected(val);
        }
        if (onModelSelect) {
          onModelSelect(val);
        }
      };

      if (saved) {
        if (modelsList.includes(saved)) {
          updateSelection(saved);
        } else {
          if (active) {
            setWarning(`Previously selected model "${saved}" is no longer available. Fell back to "${modelsList[0]}".`);
          }
          updateSelection(modelsList[0]);
          localStorage.setItem(savedModelKey, modelsList[0]);
        }
      } else {
        updateSelection(modelsList[0]);
        localStorage.setItem(savedModelKey, modelsList[0]);
      }
    }

    loadModels();

    return () => {
      active = false;
    };
  }, [externalSetSelectedModel, onModelSelect]);

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    
    if (externalSetSelectedModel) {
      externalSetSelectedModel(val);
    } else {
      setSelected(val);
    }
    if (onModelSelect) {
      onModelSelect(val);
    }
    
    // Persist chosen model next to the key
    getActiveKeyId('groq').then((keyId) => {
      if (keyId) {
        localStorage.setItem(`selectedModelId_${keyId}`, val);
      }
    });
  };

  return (
    <div className="flex flex-col gap-2 w-full max-w-sm">
      <div className="flex justify-between items-center">
        <label className="text-xs font-semibold text-[#9CA3AF]">Groq Model</label>
        {loading && (
          <span className="text-[10px] text-[#38BDF8] animate-pulse">Loading live models...</span>
        )}
      </div>

      <div className="relative">
        <select
          value={activeModel}
          onChange={handleChange}
          disabled={loading || models.length === 0}
          className="w-full bg-[#161F30] border border-[#22314D] rounded-xl px-4 py-2.5 text-xs text-[#F3F4F6] focus:border-[#38BDF8] outline-none appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {models.length === 0 ? (
            <option>No models available</option>
          ) : (
            models.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))
          )}
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-[#9CA3AF]">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {warning && (
        <span className="text-[10px] text-amber-500 font-medium leading-normal">{warning}</span>
      )}
      {error && (
        <span className="text-[10px] text-red-500 font-medium leading-normal">{error}</span>
      )}
    </div>
  );
}
