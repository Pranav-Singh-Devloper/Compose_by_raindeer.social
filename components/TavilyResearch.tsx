'use client';

import React, { useState, useEffect } from 'react';
import { getActiveKey } from '@/lib/vault/vault';
import paramsSchema from '@/lib/tavily/params.json';

interface TavilyResearchProps {
  onResearchGenerated: (snippet: string) => void;
  includeResearch: boolean;
  setIncludeResearch: (val: boolean) => void;
}

export default function TavilyResearch({
  onResearchGenerated,
  includeResearch,
  setIncludeResearch,
}: TavilyResearchProps) {
  const [hasKey, setHasKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Search parameters state
  const [query, setQuery] = useState('');
  const [searchDepth, setSearchDepth] = useState(paramsSchema.searchDepth.default);
  const [topic, setTopic] = useState(paramsSchema.topic.default);
  const [maxResults, setMaxResults] = useState(paramsSchema.maxResults.default);
  const [includeAnswers, setIncludeAnswers] = useState(paramsSchema.includeAnswers.default);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // URL extraction state
  const [urlToExtract, setUrlToExtract] = useState('');

  useEffect(() => {
    async function checkTavilyKey() {
      const key = await getActiveKey('tavily');
      setHasKey(!!key);
    }
    checkTavilyKey();
  }, []);

  const handleSearch = async () => {
    setError('');
    setSuccess('');
    if (!query.trim()) {
      setError('Please enter a search query.');
      return;
    }

    const apiKey = await getActiveKey('tavily');
    if (!apiKey) {
      setError('Please add a Tavily API key in Settings.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/app/api/proxy/tavily/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          query,
          search_depth: searchDepth,
          topic,
          max_results: maxResults,
          include_answer: includeAnswers,
        }),
      });

      if (!res.ok) {
        throw new Error(`Tavily search failed (${res.status})`);
      }

      const data = await res.json();
      
      let compiled = '';
      if (data.answer) {
        compiled += `AI Answer Summary: ${data.answer}\n\n`;
      }
      
      const resultsList = data.results || [];
      if (resultsList.length > 0) {
        compiled += `Search Results:\n`;
        resultsList.forEach((r: { title: string; url: string; content: string }, i: number) => {
          compiled += `\n[Source #${i + 1}] Title: ${r.title}\nURL: ${r.url}\nExcerpt: ${r.content}\n`;
        });
      }

      if (!compiled) {
        throw new Error('No results or answer returned from Tavily.');
      }

      onResearchGenerated(compiled);
      setSuccess('Search results generated and injected into prompt context!');
      setIncludeResearch(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error executing search';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleExtract = async () => {
    setError('');
    setSuccess('');
    if (!urlToExtract.trim()) {
      setError('Please enter a URL.');
      return;
    }

    const apiKey = await getActiveKey('tavily');
    if (!apiKey) {
      setError('Please add a Tavily API key in Settings.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/app/api/proxy/tavily/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          urls: [urlToExtract],
        }),
      });

      if (!res.ok) {
        throw new Error(`Tavily extraction failed (${res.status})`);
      }

      const data = await res.json();
      const resultsList = data.results || [];
      
      if (resultsList.length === 0 || !resultsList[0].raw_content) {
        throw new Error('Could not extract text from the provided URL.');
      }

      const raw = resultsList[0].raw_content;
      // Cap at 4,000 characters to prevent prompt bloating
      const cleanText = raw.substring(0, 4000) + (raw.length > 4000 ? '... [Truncated]' : '');
      const compiled = `Extracted Content from URL (${urlToExtract}):\n${cleanText}`;

      onResearchGenerated(compiled);
      setSuccess('URL content extracted and injected into prompt context!');
      setIncludeResearch(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error extracting URL';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (!hasKey) {
    return (
      <div className="bg-[#161F30]/40 border border-[#22314D] rounded-xl p-3 text-xs text-[#9CA3AF]">
        💡 Want to back your posts with live research? Add a <span className="font-semibold text-white">Tavily API key</span> in settings.
      </div>
    );
  }

  return (
    <div className="border border-[#22314D] bg-[#161F30] rounded-xl p-4 space-y-4">
      <div className="flex justify-between items-center">
        <label className="text-xs font-bold text-white uppercase tracking-wider">Tavily Research Assistant</label>
        <label className="flex items-center gap-1.5 text-xs text-[#9CA3AF] cursor-pointer">
          <input
            type="checkbox"
            checked={includeResearch}
            onChange={(e) => setIncludeResearch(e.target.checked)}
            className="rounded border-[#22314D] bg-[#0B0F19] text-[#38BDF8] outline-none"
          />
          Active
        </label>
      </div>

      {/* Tabs / Switcher */}
      <div className="space-y-3">
        {/* Search Input */}
        <div className="space-y-1">
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search topic or news..."
              className="flex-1 bg-[#0B0F19] border border-[#22314D] rounded-lg px-3 py-1.5 text-xs text-[#F3F4F6] focus:border-[#38BDF8] outline-none"
            />
            <button
              onClick={handleSearch}
              disabled={loading}
              className="px-4 py-1.5 text-xs font-semibold bg-[#22314D] hover:bg-[#38BDF8] text-white rounded-lg transition-colors"
            >
              Search
            </button>
          </div>
        </div>

        {/* Collapsible Advanced parameters */}
        <div>
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-[10px] text-[#38BDF8] hover:underline"
          >
            {showAdvanced ? 'Hide Advanced Options' : 'Show Advanced Options'}
          </button>

          {showAdvanced && (
            <div className="grid grid-cols-2 gap-3 mt-2 p-3 bg-[#0B0F19] border border-[#22314D] rounded-lg text-xs">
              <div className="space-y-1">
                <span className="text-[#9CA3AF] text-[10px] block">Depth</span>
                <select
                  value={searchDepth}
                  onChange={(e) => setSearchDepth(e.target.value)}
                  className="w-full bg-[#161F30] border border-[#22314D] rounded px-2 py-1 outline-none text-[#F3F4F6]"
                >
                  <option value="basic">Basic</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div className="space-y-1">
                <span className="text-[#9CA3AF] text-[10px] block">Topic</span>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full bg-[#161F30] border border-[#22314D] rounded px-2 py-1 outline-none text-[#F3F4F6]"
                >
                  <option value="general">General</option>
                  <option value="news">News</option>
                </select>
              </div>

              <div className="space-y-1">
                <span className="text-[#9CA3AF] text-[10px] block">Max Results: {maxResults}</span>
                <input
                  type="range"
                  min="1"
                  max="15"
                  value={maxResults}
                  onChange={(e) => setMaxResults(parseInt(e.target.value))}
                  className="w-full h-1 bg-[#161F30] rounded-lg appearance-none cursor-pointer accent-[#38BDF8]"
                />
              </div>

              <div className="flex items-center gap-2 pt-4">
                <input
                  type="checkbox"
                  checked={includeAnswers}
                  onChange={(e) => setIncludeAnswers(e.target.checked)}
                  className="rounded border-[#22314D] bg-[#161F30] text-[#38BDF8]"
                />
                <span className="text-[#9CA3AF] text-[10px]">Include Answer</span>
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="h-[1px] bg-[#22314D] my-2" />

        {/* URL Extractor */}
        <div className="space-y-1">
          <span className="text-[10px] text-[#9CA3AF] uppercase block">URL Content Extractor</span>
          <div className="flex gap-2">
            <input
              type="url"
              value={urlToExtract}
              onChange={(e) => setUrlToExtract(e.target.value)}
              placeholder="Paste article / doc URL..."
              className="flex-1 bg-[#0B0F19] border border-[#22314D] rounded-lg px-3 py-1.5 text-xs text-[#F3F4F6] focus:border-[#38BDF8] outline-none"
            />
            <button
              onClick={handleExtract}
              disabled={loading}
              className="px-4 py-1.5 text-xs font-semibold bg-[#22314D] hover:bg-[#38BDF8] text-white rounded-lg transition-colors"
            >
              Extract
            </button>
          </div>
        </div>
      </div>

      {/* Status Indicators */}
      {loading && (
        <span className="text-[10px] text-[#38BDF8] animate-pulse block">Researching in background...</span>
      )}
      {error && <span className="text-[10px] text-red-500 font-medium block leading-normal">{error}</span>}
      {success && <span className="text-[10px] text-green-500 font-medium block leading-normal">{success}</span>}
    </div>
  );
}
