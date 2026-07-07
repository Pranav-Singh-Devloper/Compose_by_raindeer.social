'use client';

import React, { useState } from 'react';
import SettingsKeys from '@/components/SettingsKeys';
import StyleProfileSettings from '@/components/StyleProfileSettings';
import { signOut } from 'next-auth/react';
import Link from 'next/link';

export default function SettingsPage() {
  const [deleteInput, setDeleteInput] = useState('');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExport = async () => {
    try {
      window.location.href = '/api/account/export';
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteInput !== 'DELETE') return;
    setIsDeleting(true);
    setError(null);

    try {
      const res = await fetch('/api/account', {
        method: 'DELETE',
      });

      if (res.ok) {
        // Trigger client-side sign out and redirect to marketing page
        await signOut({ callbackUrl: '/' });
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to delete account.');
        setIsDeleting(false);
      }
    } catch (err) {
      setError('An error occurred during account deletion.');
      setIsDeleting(false);
      console.error(err);
    }
  };

  return (
    <main className="min-h-screen bg-[#070B14] py-8 text-[#E8EDF7]">
      <div className="max-w-4xl mx-auto px-4 space-y-8">
        {/* Navigation & Header */}
        <div className="flex justify-between items-center border-b border-[rgba(148,171,255,0.10)] pb-4">
          <div>
            <Link
              href="/app"
              className="text-sm font-semibold text-[#93A5C4] hover:text-[#E8EDF7] transition flex items-center gap-1 mb-2"
            >
              ← Dashboard
            </Link>
            <h1 className="text-3xl font-extrabold font-sans text-white tracking-tight">
              Settings
            </h1>
            <p className="text-sm text-[#93A5C4] mt-1">
              Manage your API keys, voice style profiles, and account settings.
            </p>
          </div>
        </div>

        {/* API Key management section */}
        <SettingsKeys />

        {/* Style profile settings section */}
        <StyleProfileSettings />

        {/* Account Management section */}
        <div className="bg-[#0D1524] border border-[rgba(148,171,255,0.10)] rounded-xl p-6 space-y-6">
          <div>
            <h2 className="text-xl font-bold font-sans text-white">Account Management</h2>
            <p className="text-xs text-[#93A5C4] mt-1">
              Export your data or permanently delete your account.
            </p>
          </div>

          <div className="flex flex-wrap gap-4 pt-2">
            {/* Export data */}
            <button
              onClick={handleExport}
              className="px-4 py-2 bg-[#131D31] hover:bg-[#1E3A8A]/30 border border-[rgba(148,171,255,0.10)] hover:border-[rgba(148,171,255,0.22)] text-xs font-semibold rounded-lg transition text-[#E8EDF7]"
            >
              Export Data (JSON)
            </button>

            {/* Hard delete trigger */}
            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className="px-4 py-2 bg-[#F87171]/10 hover:bg-[#F87171]/20 border border-[#F87171]/30 text-xs font-semibold rounded-lg transition text-[#F87171]"
            >
              Delete Account
            </button>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-[#0D1524] border border-[#F87171]/30 max-w-md w-full rounded-xl p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
              <h3 className="text-lg font-bold font-sans text-[#F87171]">Delete Account Permanently</h3>
              
              <div className="text-xs text-[#93A5C4] space-y-2 leading-relaxed">
                <p className="font-semibold text-white">Warning: This action is irreversible.</p>
                <p>All your draft and published posts, AI style profiles, audit logs, and LinkedIn connection tokens will be deleted immediately.</p>
                <p>Any active scheduled LinkedIn posts will be cancelled in Upstash QStash and will not be published.</p>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#93A5C4]">
                  Please type <span className="text-white font-mono font-bold">DELETE</span> to confirm:
                </label>
                <input
                  type="text"
                  value={deleteInput}
                  onChange={(e) => setDeleteInput(e.target.value)}
                  placeholder="Type DELETE"
                  className="w-full bg-[#131D31] border border-[rgba(148,171,255,0.10)] focus:border-[#F87171]/40 outline-none rounded-lg px-3 py-2 text-sm text-[#E8EDF7] font-mono tracking-wider"
                />
              </div>

              {error && (
                <div className="text-xs text-[#F87171] bg-[#F87171]/10 border border-[#F87171]/20 rounded p-2.5">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => {
                    setIsDeleteModalOpen(false);
                    setDeleteInput('');
                    setError(null);
                  }}
                  disabled={isDeleting}
                  className="px-3.5 py-2 bg-[#131D31] border border-[rgba(148,171,255,0.10)] hover:border-[rgba(148,171,255,0.22)] text-xs font-semibold rounded-lg transition text-[#93A5C4] hover:text-[#E8EDF7] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAccount}
                  disabled={deleteInput !== 'DELETE' || isDeleting}
                  className="px-3.5 py-2 bg-[#F87171]/20 border border-[#F87171]/40 hover:bg-[#F87171]/30 text-xs font-semibold rounded-lg transition text-[#F87171] disabled:opacity-35 disabled:hover:bg-[#F87171]/20"
                >
                  {isDeleting ? 'Deleting...' : 'Delete permanently'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
