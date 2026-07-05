'use client';

import React, { useState, useEffect } from 'react';
import {
  getStorageMode,
  setStorageMode,
  addKey,
  getKeysMetadata,
  deleteKey,
  setActiveKey,
  getActiveKeyId,
  getRawKeyById,
  KeyMetadata
} from '@/lib/vault/vault';
import { MotionSafe } from './ui/MotionSafe';

export default function SettingsKeys() {
  const [mode, setMode] = useState<'standard' | 'passphrase' | 'session'>('standard');
  const [passphrase, setPassphrase] = useState('');
  const [showPassphrasePrompt, setShowPassphrasePrompt] = useState(false);
  
  // Groq keys state
  const [groqKeys, setGroqKeys] = useState<KeyMetadata[]>([]);
  const [activeGroqId, setActiveGroqId] = useState<string | null>(null);
  const [groqLabel, setGroqLabel] = useState('');
  const [groqKeyInput, setGroqKeyInput] = useState('');
  const [groqError, setGroqError] = useState('');
  const [groqSuccess, setGroqSuccess] = useState('');
  
  // Tavily keys state
  const [tavilyKeys, setTavilyKeys] = useState<KeyMetadata[]>([]);
  const [activeTavilyId, setActiveTavilyId] = useState<string | null>(null);
  const [tavilyLabel, setTavilyLabel] = useState('');
  const [tavilyKeyInput, setTavilyKeyInput] = useState('');
  const [tavilyError, setTavilyError] = useState('');
  const [tavilySuccess, setTavilySuccess] = useState('');

  // Status mapping for validation feedback
  const [validationStatus, setValidationStatus] = useState<Record<string, 'idle' | 'validating' | 'valid' | 'invalid'>>({});

  useEffect(() => {
    loadVaultData();
  }, []);

  async function loadVaultData() {
    try {
      const currentMode = await getStorageMode();
      setMode(currentMode);
      
      const gk = await getKeysMetadata('groq');
      const tk = await getKeysMetadata('tavily');
      setGroqKeys(gk);
      setTavilyKeys(tk);
      
      setActiveGroqId(await getActiveKeyId('groq'));
      setActiveTavilyId(await getActiveKeyId('tavily'));
    } catch (e) {
      console.error('Failed to load vault data:', e);
    }
  }

  const handleModeChangeClick = (targetMode: 'standard' | 'passphrase' | 'session') => {
    if (targetMode === 'passphrase') {
      setShowPassphrasePrompt(true);
    } else {
      confirmModeChange(targetMode);
    }
  };

  const confirmModeChange = async (targetMode: 'standard' | 'passphrase' | 'session', pass?: string) => {
    try {
      await setStorageMode(targetMode, pass);
      setMode(targetMode);
      setShowPassphrasePrompt(false);
      setPassphrase('');
      await loadVaultData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to switch storage mode';
      alert(msg);
    }
  };

  const handleAddKey = async (provider: 'groq' | 'tavily') => {
    const label = provider === 'groq' ? groqLabel.trim() : tavilyLabel.trim();
    const rawKey = provider === 'groq' ? groqKeyInput.trim() : tavilyKeyInput.trim();
    const setSuccess = provider === 'groq' ? setGroqSuccess : setTavilySuccess;
    const setError = provider === 'groq' ? setGroqError : setTavilyError;

    setError('');
    setSuccess('');

    if (!label || !rawKey) {
      setError('Please provide both a label and the API key.');
      return;
    }

    try {
      await addKey(provider, label, rawKey);
      setSuccess('Key added successfully.');
      if (provider === 'groq') {
        setGroqLabel('');
        setGroqKeyInput('');
      } else {
        setTavilyLabel('');
        setTavilyKeyInput('');
      }
      await loadVaultData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to add key.';
      setError(msg);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to remove this key?')) {
      await deleteKey(id);
      await loadVaultData();
    }
  };

  const handleSetActive = async (provider: 'groq' | 'tavily', id: string) => {
    await setActiveKey(provider, id);
    if (provider === 'groq') {
      setActiveGroqId(id);
    } else {
      setActiveTavilyId(id);
    }
    await loadVaultData();
  };

  const handleValidateKey = async (id: string, provider: 'groq' | 'tavily') => {
    setValidationStatus(prev => ({ ...prev, [id]: 'validating' }));
    
    const rawKey = await getRawKeyById(id);
    if (!rawKey) {
      setValidationStatus(prev => ({ ...prev, [id]: 'invalid' }));
      return;
    }

    try {
      let ok = false;
      if (provider === 'groq') {
        const res = await fetch('/api/proxy/groq/models', {
          headers: { 'Authorization': `Bearer ${rawKey}` }
        });
        ok = res.ok;
      } else {
        const res = await fetch('/api/proxy/tavily/search', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${rawKey}`
          },
          body: JSON.stringify({ query: 'ping', max_results: 1 })
        });
        ok = res.ok;
      }

      setValidationStatus(prev => ({ ...prev, [id]: ok ? 'valid' : 'invalid' }));
    } catch {
      setValidationStatus(prev => ({ ...prev, [id]: 'invalid' }));
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto p-6 text-[#F3F4F6] font-sans">
      <MotionSafe>
        <div className="border border-[#22314D] bg-[#161F30] rounded-2xl p-6 space-y-6">
          <h2 className="text-2xl font-bold font-display tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-[#0077B5] to-[#38BDF8]">
            Key Storage Configuration
          </h2>
          
          <div className="space-y-4">
            <p className="text-sm text-[#9CA3AF]">
              Select where and how your API keys are stored. They never transit our database.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => handleModeChangeClick('standard')}
                className={`p-4 rounded-xl text-left border transition-all ${
                  mode === 'standard'
                    ? 'bg-[#22314D] border-[#38BDF8] text-white shadow-lg'
                    : 'bg-[#0B0F19] border-[#22314D] text-[#9CA3AF] hover:border-[#38BDF8]'
                }`}
              >
                <div className="font-bold text-sm">Standard (Default)</div>
                <div className="text-xs mt-1">Saved plaintext in IndexedDB. Retained across browser reloads.</div>
              </button>

              <button
                onClick={() => handleModeChangeClick('passphrase')}
                className={`p-4 rounded-xl text-left border transition-all ${
                  mode === 'passphrase'
                    ? 'bg-[#22314D] border-[#38BDF8] text-white shadow-lg'
                    : 'bg-[#0B0F19] border-[#22314D] text-[#9CA3AF] hover:border-[#38BDF8]'
                }`}
              >
                <div className="font-bold text-sm">Passphrase Protected</div>
                <div className="text-xs mt-1">AES-GCM encrypted in IndexedDB. Prompts for passphrase once per session.</div>
              </button>

              <button
                onClick={() => handleModeChangeClick('session')}
                className={`p-4 rounded-xl text-left border transition-all ${
                  mode === 'session'
                    ? 'bg-[#22314D] border-[#38BDF8] text-white shadow-lg'
                    : 'bg-[#0B0F19] border-[#22314D] text-[#9CA3AF] hover:border-[#38BDF8]'
                }`}
              >
                <div className="font-bold text-sm">Session Only</div>
                <div className="text-xs mt-1">Kept purely in active tab memory. Deleted immediately on tab close or reload.</div>
              </button>
            </div>
          </div>
        </div>
      </MotionSafe>

      {/* Passphrase prompt modal/section */}
      {showPassphrasePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#161F30] border border-[#22314D] rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold">Enter Vault Passphrase</h3>
            <p className="text-xs text-[#9CA3AF]">
              Provide a passphrase to derive the PBKDF2/AES key. Keys will be encrypted before storage.
            </p>
            <input
              type="password"
              placeholder="Min 8 characters passphrase"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              className="w-full bg-[#0B0F19] border border-[#22314D] rounded-xl px-4 py-2 text-sm text-[#F3F4F6] focus:border-[#38BDF8] outline-none"
            />
            <div className="flex justify-end gap-2 text-xs font-medium">
              <button
                onClick={() => {
                  setShowPassphrasePrompt(false);
                  setPassphrase('');
                }}
                className="px-4 py-2 border border-[#22314D] rounded-lg text-[#9CA3AF] hover:bg-[#22314D] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => confirmModeChange('passphrase', passphrase)}
                disabled={passphrase.length < 8}
                className="px-4 py-2 bg-gradient-to-r from-[#0077B5] to-[#38BDF8] rounded-lg text-white font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                Enable Encryption
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Groq section */}
      <MotionSafe>
        <div className="border border-[#22314D] bg-[#161F30] rounded-2xl p-6 space-y-6">
          <h3 className="text-xl font-bold font-display text-white">Groq API Keys</h3>
          <p className="text-xs text-[#9CA3AF] -mt-4">
            Used for LinkedIn post draft generation and hook tuning.
          </p>

          {/* Add Key Form */}
          <div className="bg-[#0B0F19] border border-[#22314D] rounded-xl p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-[#9CA3AF]">Key Label</label>
                <input
                  type="text"
                  placeholder="e.g. Work Groq Key, Backup Key"
                  value={groqLabel}
                  onChange={(e) => setGroqLabel(e.target.value)}
                  className="w-full bg-[#161F30] border border-[#22314D] rounded-lg px-3 py-2 text-xs outline-none focus:border-[#38BDF8]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#9CA3AF]">API Key (gsk_...)</label>
                <input
                  type="password"
                  placeholder="Paste gsk_ key"
                  value={groqKeyInput}
                  onChange={(e) => setGroqKeyInput(e.target.value)}
                  className="w-full bg-[#161F30] border border-[#22314D] rounded-lg px-3 py-2 text-xs outline-none focus:border-[#38BDF8] font-mono text-[#38BDF8]"
                />
              </div>
            </div>
            {groqKeys.length > 0 && (
              <p className="text-xs text-amber-500 font-medium">
                ⚠️ Heads up: keys from the same Groq account share the same limits — use a different account for fresh limits.
              </p>
            )}
            <p className="text-[10px] text-[#9CA3AF]">
              Stored only in this browser. Our servers never save it — verify in the source.
            </p>
            <div className="flex justify-between items-center">
              <span className="text-xs text-red-500">{groqError}</span>
              <span className="text-xs text-green-500">{groqSuccess}</span>
              <button
                onClick={() => handleAddKey('groq')}
                className="px-4 py-2 text-xs font-semibold bg-gradient-to-r from-[#0077B5] to-[#38BDF8] text-white rounded-lg hover:opacity-90 transition-opacity"
              >
                Add Key
              </button>
            </div>
          </div>

          {/* Key List */}
          <div className="space-y-2">
            {groqKeys.map((key) => (
              <div
                key={key.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border bg-[#0B0F19] transition-all ${
                  activeGroqId === key.id
                    ? 'border-[#38BDF8]'
                    : 'border-[#22314D]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{key.label}</span>
                    {activeGroqId === key.id && (
                      <span className="px-2 py-0.5 text-[10px] bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/40 rounded-full font-semibold">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-[#9CA3AF]">{key.maskedKey}</div>
                </div>
                
                <div className="flex items-center gap-2 mt-4 sm:mt-0 text-xs">
                  <button
                    onClick={() => handleSetActive('groq', key.id)}
                    disabled={activeGroqId === key.id}
                    className={`px-3 py-1.5 rounded-lg border transition-colors ${
                      activeGroqId === key.id
                        ? 'border-transparent text-[#9CA3AF] cursor-not-allowed'
                        : 'border-[#22314D] hover:border-[#38BDF8] text-white'
                    }`}
                  >
                    Set Active
                  </button>
                  <button
                    onClick={() => handleValidateKey(key.id, 'groq')}
                    className="px-3 py-1.5 rounded-lg border border-[#22314D] hover:border-[#38BDF8] text-white transition-colors"
                  >
                    {validationStatus[key.id] === 'validating'
                      ? 'Validating...'
                      : validationStatus[key.id] === 'valid'
                      ? '✓ Valid'
                      : validationStatus[key.id] === 'invalid'
                      ? '✗ Invalid'
                      : 'Validate'}
                  </button>
                  <button
                    onClick={() => handleDelete(key.id)}
                    className="px-3 py-1.5 rounded-lg border border-red-900/50 text-red-400 hover:bg-red-950/30 transition-colors"
                  >
                    Wipe
                  </button>
                </div>
              </div>
            ))}
            {groqKeys.length === 0 && (
              <p className="text-xs text-[#9CA3AF] text-center py-4 bg-[#0B0F19] rounded-xl border border-[#22314D] border-dashed">
                No Groq API keys added yet. Add a key above to start generating posts.
              </p>
            )}
          </div>
        </div>
      </MotionSafe>

      {/* Tavily section */}
      <MotionSafe>
        <div className="border border-[#22314D] bg-[#161F30] rounded-2xl p-6 space-y-6">
          <h3 className="text-xl font-bold font-display text-white">Tavily API Keys</h3>
          <p className="text-xs text-[#9CA3AF] -mt-4">
            Used for real-time web research and URL text extraction inputs.
          </p>

          {/* Add Key Form */}
          <div className="bg-[#0B0F19] border border-[#22314D] rounded-xl p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-[#9CA3AF]">Key Label</label>
                <input
                  type="text"
                  placeholder="e.g. Personal Tavily Key"
                  value={tavilyLabel}
                  onChange={(e) => setTavilyLabel(e.target.value)}
                  className="w-full bg-[#161F30] border border-[#22314D] rounded-lg px-3 py-2 text-xs outline-none focus:border-[#38BDF8]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#9CA3AF]">API Key (tvly-...)</label>
                <input
                  type="password"
                  placeholder="Paste tvly- key"
                  value={tavilyKeyInput}
                  onChange={(e) => setTavilyKeyInput(e.target.value)}
                  className="w-full bg-[#161F30] border border-[#22314D] rounded-lg px-3 py-2 text-xs outline-none focus:border-[#38BDF8] font-mono text-[#38BDF8]"
                />
              </div>
            </div>
            <p className="text-[10px] text-[#9CA3AF]">
              Stored only in this browser. Our servers never save it — verify in the source.
            </p>
            <div className="flex justify-between items-center">
              <span className="text-xs text-red-500">{tavilyError}</span>
              <span className="text-xs text-green-500">{tavilySuccess}</span>
              <button
                onClick={() => handleAddKey('tavily')}
                className="px-4 py-2 text-xs font-semibold bg-gradient-to-r from-[#0077B5] to-[#38BDF8] text-white rounded-lg hover:opacity-90 transition-opacity"
              >
                Add Key
              </button>
            </div>
          </div>

          {/* Key List */}
          <div className="space-y-2">
            {tavilyKeys.map((key) => (
              <div
                key={key.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border bg-[#0B0F19] transition-all ${
                  activeTavilyId === key.id
                    ? 'border-[#38BDF8]'
                    : 'border-[#22314D]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{key.label}</span>
                    {activeTavilyId === key.id && (
                      <span className="px-2 py-0.5 text-[10px] bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/40 rounded-full font-semibold">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-[#9CA3AF]">{key.maskedKey}</div>
                </div>
                
                <div className="flex items-center gap-2 mt-4 sm:mt-0 text-xs">
                  <button
                    onClick={() => handleSetActive('tavily', key.id)}
                    disabled={activeTavilyId === key.id}
                    className={`px-3 py-1.5 rounded-lg border transition-colors ${
                      activeTavilyId === key.id
                        ? 'border-transparent text-[#9CA3AF] cursor-not-allowed'
                        : 'border-[#22314D] hover:border-[#38BDF8] text-white'
                    }`}
                  >
                    Set Active
                  </button>
                  <button
                    onClick={() => handleValidateKey(key.id, 'tavily')}
                    className="px-3 py-1.5 rounded-lg border border-[#22314D] hover:border-[#38BDF8] text-white transition-colors"
                  >
                    {validationStatus[key.id] === 'validating'
                      ? 'Validating...'
                      : validationStatus[key.id] === 'valid'
                      ? '✓ Valid'
                      : validationStatus[key.id] === 'invalid'
                      ? '✗ Invalid'
                      : 'Validate'}
                  </button>
                  <button
                    onClick={() => handleDelete(key.id)}
                    className="px-3 py-1.5 rounded-lg border border-red-900/50 text-red-400 hover:bg-red-950/30 transition-colors"
                  >
                    Wipe
                  </button>
                </div>
              </div>
            ))}
            {tavilyKeys.length === 0 && (
              <p className="text-xs text-[#9CA3AF] text-center py-4 bg-[#0B0F19] rounded-xl border border-[#22314D] border-dashed">
                No Tavily API keys added yet. Add a key above to research live articles.
              </p>
            )}
          </div>
        </div>
      </MotionSafe>
    </div>
  );
}
