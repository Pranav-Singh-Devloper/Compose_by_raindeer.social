'use client';

import React, { Suspense } from 'react';
import { useSearchParams, notFound } from 'next/navigation';
import { Preview } from '@/components/Preview';

function TestPreviewInner() {
  const searchParams = useSearchParams();
  const text = searchParams.get('text') || '';
  return (
    <div className="p-8 bg-[#070B14] min-h-screen flex items-center justify-center">
      <div className="w-full max-w-2xl bg-[#0D1524] border border-[rgba(148,171,255,0.10)] p-6 rounded-xl">
        <Preview text={text} userName="Fixture Tester" />
      </div>
    </div>
  );
}

export default function TestPreviewPage() {
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }

  return (
    <Suspense fallback={<div>Loading test preview...</div>}>
      <TestPreviewInner />
    </Suspense>
  );
}
