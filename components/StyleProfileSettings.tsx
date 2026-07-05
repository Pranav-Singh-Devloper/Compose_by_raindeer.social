'use client';

import React, { useState, useEffect } from 'react';
import { StyleProfile } from '@/lib/frameworks/engine';
import { MotionSafe } from './ui/MotionSafe';

export default function StyleProfileSettings() {
  const [samples, setSamples] = useState<string[]>(['', '', '']);
  const [derived, setDerived] = useState<StyleProfile['derived'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    async function fetchProfile() {
      setIsLoading(true);
      try {
        const res = await fetch('/api/style-profile');
        if (res.ok) {
          const data = await res.json();
          if (data) {
            setSamples(data.samples || ['', '', '']);
            setDerived(data.derived || null);
          }
        }
      } catch {
        setError('Failed to load style profile.');
      } finally {
        setIsLoading(false);
      }
    }
    fetchProfile();
  }, []);

  const handleSampleChange = (index: number, val: string) => {
    setSamples((prev) => {
      const copy = [...prev];
      copy[index] = val;
      return copy;
    });
  };

  const handleAddSampleField = () => {
    if (samples.length < 5) {
      setSamples((prev) => [...prev, '']);
    }
  };

  const handleRemoveSampleField = (index: number) => {
    if (samples.length > 3) {
      setSamples((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');
    setIsSaving(true);

    const nonEmptySamples = samples.map((s) => s.trim()).filter(Boolean);
    if (nonEmptySamples.length < 3) {
      setError('Please provide at least 3 sample posts to build your profile.');
      setIsSaving(false);
      return;
    }

    try {
      const res = await fetch('/api/style-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ samples: nonEmptySamples }),
      });

      if (!res.ok) {
        const errDetails = await res.json().catch(() => ({}));
        throw new Error(errDetails.error || 'Failed to update style profile.');
      }

      const data = await res.json();
      setSamples(data.samples || ['', '', '']);
      setDerived(data.derived || null);
      setSuccess('Style profile computed and saved successfully!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error saving profile';
      setError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete your style profile?')) return;

    setError('');
    setSuccess('');
    setIsSaving(true);

    try {
      const res = await fetch('/api/style-profile', { method: 'DELETE' });
      if (res.ok) {
        setSamples(['', '', '']);
        setDerived(null);
        setSuccess('Style profile deleted.');
      } else {
        throw new Error('Failed to delete profile.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error deleting profile';
      setError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="border border-[#22314D] bg-[#161F30] rounded-2xl p-6 text-center text-[#9CA3AF] text-xs font-mono animate-pulse">
        Loading style profile data...
      </div>
    );
  }

  return (
    <MotionSafe>
      <div className="border border-[#22314D] bg-[#161F30] rounded-2xl p-6 space-y-6 text-[#F3F4F6] font-sans">
        <div className="space-y-1">
          <h3 className="text-xl font-bold font-display text-white">LinkedIn Style Profile</h3>
          <p className="text-xs text-[#9CA3AF]">
            Saved to your account so generations match your voice — delete anytime.
          </p>
        </div>

        {/* Form area */}
        <div className="space-y-4">
          <div className="space-y-3">
            {samples.map((sample, index) => (
              <div key={index} className="space-y-1">
                <div className="flex justify-between items-center text-xs text-[#9CA3AF]">
                  <span>Post Sample #{index + 1}</span>
                  {samples.length > 3 && (
                    <button
                      onClick={() => handleRemoveSampleField(index)}
                      className="text-red-400 hover:text-red-300 transition"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <textarea
                  rows={4}
                  value={sample}
                  onChange={(e) => handleSampleChange(index, e.target.value)}
                  placeholder="Paste a past LinkedIn post that captures your writing style..."
                  className="w-full bg-[#0B0F19] border border-[#22314D] rounded-xl p-3 text-xs text-[#F3F4F6] focus:border-[#38BDF8] outline-none resize-y"
                  maxLength={10000}
                />
              </div>
            ))}
          </div>

          {samples.length < 5 && (
            <button
              onClick={handleAddSampleField}
              className="text-xs text-[#38BDF8] hover:text-[#0077B5] font-semibold transition"
            >
              + Add another past post (max 5)
            </button>
          )}
        </div>

        {/* Display computed derived traits */}
        {derived && (
          <div className="bg-[#0B0F19] border border-[#22314D] rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
              Derived Voice Metrics
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div className="space-y-1">
                <span className="text-[#9CA3AF] block text-[10px]">Avg Sentence Length</span>
                <span className="font-bold text-white font-mono">{derived.avgSentenceLength.toFixed(1)} words</span>
              </div>
              <div className="space-y-1">
                <span className="text-[#9CA3AF] block text-[10px]">Emoji Frequency</span>
                <span className="font-bold text-white font-mono">{(derived.emojiFrequency).toFixed(1)} per sentence</span>
              </div>
              <div className="space-y-1">
                <span className="text-[#9CA3AF] block text-[10px]">First Person Ratio</span>
                <span className="font-bold text-white font-mono">{(derived.firstPersonRatio * 100).toFixed(0)}%</span>
              </div>
              <div className="space-y-1 text-right">
                <span className="text-[#9CA3AF] block text-[10px]">Break Rhythm</span>
                <span className="font-bold text-[#38BDF8]">{derived.lineBreakRhythm}</span>
              </div>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex justify-between items-center text-xs">
          <div className="flex flex-col">
            {error && <span className="text-red-500 font-medium">{error}</span>}
            {success && <span className="text-green-500 font-medium">{success}</span>}
          </div>

          <div className="flex items-center gap-3">
            {derived && (
              <button
                onClick={handleDelete}
                disabled={isSaving}
                className="px-4 py-2 border border-red-900/50 text-red-400 rounded-lg hover:bg-red-950/20 disabled:opacity-50 transition-all"
              >
                Delete Profile
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-5 py-2 font-semibold bg-gradient-to-r from-[#0077B5] to-[#38BDF8] text-white rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {isSaving ? 'Calculating...' : 'Compute Voice Profile'}
            </button>
          </div>
        </div>
      </div>
    </MotionSafe>
  );
}
