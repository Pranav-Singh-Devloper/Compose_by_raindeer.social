'use client';

import React from 'react';
import SettingsKeys from '@/components/SettingsKeys';
import StyleProfileSettings from '@/components/StyleProfileSettings';

export default function SettingsPage() {
  return (
    <main className="min-h-screen bg-[#0B0F19] py-8">
      <div className="max-w-4xl mx-auto px-4 space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold font-display text-white tracking-tight">
            Settings
          </h1>
          <p className="text-sm text-[#9CA3AF] mt-1">
            Manage your API keys, security preferences, and voice style profiles.
          </p>
        </div>
        
        {/* API Key management section */}
        <SettingsKeys />
        
        {/* Style profile settings section */}
        <StyleProfileSettings />
      </div>
    </main>
  );
}
