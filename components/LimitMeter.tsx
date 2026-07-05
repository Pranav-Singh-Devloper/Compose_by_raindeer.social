'use client';

import React, { useState, useEffect } from 'react';
import { getActiveKey, getActiveKeyId } from '@/lib/vault/vault';
import { getRateLimitSnapshot, updateRateLimitSnapshot, RateLimitSnapshot } from '@/lib/limits/limits';

export default function LimitMeter() {
  const [snapshot, setSnapshot] = useState<RateLimitSnapshot | null>(null);
  const [activeKeyId, setActiveKeyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Timer states
  const [countdownStr, setCountdownStr] = useState('');
  const [freshnessStr, setFreshnessStr] = useState('');

  useEffect(() => {
    async function loadLimitStatus() {
      try {
        const keyId = await getActiveKeyId('groq');
        setActiveKeyId(keyId);
        if (keyId) {
          const snap = await getRateLimitSnapshot(keyId);
          setSnapshot(snap);
        } else {
          setSnapshot(null);
        }
      } catch {
        // Silent catch during page transition
      }
    }

    loadLimitStatus();
    // Listen for key selection changes by checking every 2 seconds
    const interval = setInterval(loadLimitStatus, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!snapshot) return;

    const interval = setInterval(() => {
      // 1. Update countdown timer
      const now = Date.now();
      const diffMs = snapshot.rpdResetMs - now;
      if (diffMs > 0) {
        const hours = Math.floor(diffMs / 3600000);
        const mins = Math.floor((diffMs % 3600000) / 60000);
        const secs = Math.floor((diffMs % 60000) / 1000);
        setCountdownStr(`Resets in ${hours}h ${mins}m ${secs}s`);
      } else {
        setCountdownStr('Reset imminent');
      }

      // 2. Update freshness
      const freshDiff = Math.floor((now - snapshot.freshness) / 1000);
      if (freshDiff < 60) {
        setFreshnessStr('Just now');
      } else {
        const mins = Math.floor(freshDiff / 60);
        setFreshnessStr(`${mins}m ago`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [snapshot]);

  const handleProbe = async () => {
    setError('');
    setLoading(true);

    try {
      const keyId = await getActiveKeyId('groq');
      const apiKey = await getActiveKey('groq');

      if (!keyId || !apiKey) {
        throw new Error('Please configure a Groq API key in Settings.');
      }

      // Fire a 1-token dry-run request to Groq proxy to refresh headers
      const res = await fetch('/api/proxy/groq', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 1,
        }),
      });

      if (!res.ok) {
        throw new Error(`Probe failed (${res.status})`);
      }

      await updateRateLimitSnapshot(keyId, 'llama-3.3-70b-versatile', res.headers);
      const freshSnap = await getRateLimitSnapshot(keyId);
      setSnapshot(freshSnap);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Probe failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (!activeKeyId) {
    return null;
  }

  // Fallback defaults if no snapshot exists yet
  const rpdLimit = snapshot?.rpdLimit || 14400;
  const rpdRemaining = snapshot?.rpdRemaining !== undefined ? snapshot.rpdRemaining : 14400;
  const rpdPercent = Math.max(0, Math.min(100, (rpdRemaining / rpdLimit) * 100));

  const tpmLimit = snapshot?.tpmLimit || 40000;
  const tpmRemaining = snapshot?.tpmRemaining !== undefined ? snapshot.tpmRemaining : 40000;

  return (
    <div className="border border-[#22314D] bg-[#111827] rounded-xl p-3.5 space-y-3 text-[#F3F4F6] text-xs">
      <div className="flex justify-between items-center">
        <span className="font-semibold text-white">Groq API Quota Meter</span>
        <div className="flex items-center gap-2">
          {snapshot && (
            <span className="text-[10px] text-[#9CA3AF]">
              Freshness: {freshnessStr}
            </span>
          )}
          <button
            onClick={handleProbe}
            disabled={loading}
            className="px-2 py-0.5 text-[9px] font-bold bg-[#1F2937] hover:bg-[#374151] border border-[#374151] text-[#38BDF8] rounded uppercase transition disabled:opacity-50"
          >
            {loading ? 'Probing...' : 'Check Status'}
          </button>
        </div>
      </div>

      {error && (
        <div className="text-[10px] text-red-400 font-medium leading-none">{error}</div>
      )}

      {/* RPD Bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-[10px] text-[#9CA3AF]">
          <span>Requests Daily (RPD)</span>
          <span className="font-mono text-white">
            {rpdRemaining.toLocaleString()} / {rpdLimit.toLocaleString()}
          </span>
        </div>
        <div className="w-full h-1.5 bg-[#1F2937] rounded-full overflow-hidden">
          <div
            style={{ width: `${rpdPercent}%` }}
            className={`h-full transition-all duration-500 ${
              rpdPercent < 20 ? 'bg-red-500' : rpdPercent < 55 ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
          />
        </div>
        {countdownStr && (
          <div className="text-[9px] text-[#9CA3AF] text-right">{countdownStr}</div>
        )}
      </div>

      {/* TPM Burst Chip */}
      <div className="flex justify-between items-center text-[10px] border-t border-[#1F2937] pt-2">
        <span className="text-[#9CA3AF]">Tokens Minute (TPM)</span>
        <span className="px-2 py-0.5 rounded-full bg-[#1E293B] border border-[#334155] font-mono font-semibold text-white">
          {(tpmRemaining / 1000).toFixed(1)}K / {(tpmLimit / 1000).toFixed(0)}K
        </span>
      </div>
    </div>
  );
}
