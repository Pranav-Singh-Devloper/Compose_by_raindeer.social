import React from 'react';
import Link from 'next/link';
import DotGrid from '@/components/DotGrid';

export default function MarketingPage() {
  return (
    <main className="relative min-h-screen bg-[#070B14] overflow-hidden flex flex-col justify-between text-[#E8EDF7]">
      
      {/* Background Animation */}
      <DotGrid />

      {/* Hero Header */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex justify-between items-center border-b border-[rgba(148,171,255,0.06)] bg-[#070B14]/40 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#1E40AF] to-[#4D8DFF] flex items-center justify-center font-bold text-white tracking-tighter">
            C
          </div>
          <span className="font-bold text-lg tracking-tight font-sans text-white">Compose</span>
        </div>
        <nav className="flex items-center gap-6">
          <Link href="/blog" className="text-xs font-semibold text-[#93A5C4] hover:text-white transition">
            Blog
          </Link>
          <Link href="/security" className="text-xs font-semibold text-[#93A5C4] hover:text-white transition">
            Security &amp; Trust
          </Link>
          <Link
            href="/app"
            className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-[#1E40AF] to-[#3B82F6] hover:from-[#2563EB] hover:to-[#4D8DFF] text-xs font-bold text-white transition shadow-lg shadow-blue-500/10"
          >
            Launch App
          </Link>
        </nav>
      </header>

      {/* Main Content */}
      <section className="relative z-10 flex-1 max-w-5xl mx-auto px-6 flex flex-col justify-center items-center text-center py-20 space-y-8">
        
        {/* Trust Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1E3A8A]/10 border border-[#3B82F6]/20 text-xs font-semibold text-[#4D8DFF] tracking-wide uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] animate-pulse" />
          100% Client-Side Credentials
        </div>

        {/* Headline */}
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-3xl leading-[1.1] font-sans">
          Publish on LinkedIn, <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#60A5FA] via-[#3B82F6] to-[#1D4ED8]">without losing your privacy.</span>
        </h1>

        {/* Sub-headline */}
        <p className="text-sm sm:text-base text-[#93A5C4] max-w-xl leading-relaxed">
          Compose is a BYOK (Bring-Your-Own-Key) content studio. We don&apos;t store your AI credentials in a database, and we log absolutely nothing. Zero-trust by design.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-wrap justify-center gap-4 pt-4">
          <Link
            href="/app"
            className="px-6 py-3 bg-gradient-to-r from-[#1E40AF] to-[#3B82F6] hover:from-[#2563EB] hover:to-[#4D8DFF] text-sm font-bold text-white rounded-lg transition-all shadow-xl shadow-blue-500/15 hover:scale-[1.01]"
          >
            Launch Studio
          </Link>
          <Link
            href="/security"
            className="px-6 py-3 bg-[#131D31] hover:bg-[#1E3A8A]/20 border border-[rgba(148,171,255,0.10)] hover:border-[rgba(148,171,255,0.22)] text-sm font-semibold text-[#E8EDF7] rounded-lg transition"
          >
            Verify Our Claims
          </Link>
        </div>

        {/* Key Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-16 w-full text-left">
          
          <div className="bg-[#0D1524]/60 border border-[rgba(148,171,255,0.08)] rounded-xl p-5 space-y-2">
            <div className="text-[#60A5FA] font-bold text-sm tracking-wide uppercase font-mono">01. BYOK Vault</div>
            <h3 className="text-base font-bold text-white">Client-Side Storage Only</h3>
            <p className="text-xs text-[#93A5C4] leading-relaxed">
              Your Groq and Tavily keys reside in your browser&apos;s IndexedDB, encrypted locally via WebCrypto PBKDF2/AES-GCM. We have no keys database to breach.
            </p>
          </div>

          <div className="bg-[#0D1524]/60 border border-[rgba(148,171,255,0.08)] rounded-xl p-5 space-y-2">
            <div className="text-[#3B82F6] font-bold text-sm tracking-wide uppercase font-mono">02. stateless Proxy</div>
            <h3 className="text-base font-bold text-white">Zero-Logs Edge Relay</h3>
            <p className="text-xs text-[#93A5C4] leading-relaxed">
              Requests pass through a stateless proxy to bypass CORS. By construction, it holds no logs, stores no cache, and collects zero telemetry data.
            </p>
          </div>

          <div className="bg-[#0D1524]/60 border border-[rgba(148,171,255,0.08)] rounded-xl p-5 space-y-2">
            <div className="text-[#1D4ED8] font-bold text-sm tracking-wide uppercase font-mono">03. Calibration</div>
            <h3 className="text-base font-bold text-white">Pixel-Accurate Preview</h3>
            <p className="text-xs text-[#93A5C4] leading-relaxed">
              Verify where your post will truncate on LinkedIn desktop and mobile viewports. Prevent &quot;…see more&quot; breaks from hiding your hook.
            </p>
          </div>

        </div>

      </section>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 border-t border-[rgba(148,171,255,0.06)] flex flex-col sm:flex-row justify-between items-center gap-4 bg-[#070B14]/40 backdrop-blur-md text-[11px] text-[#93A5C4]">
        <span>&copy; {new Date().getFullYear()} Compose — by raindeer.social. MIT Licensed.</span>
        <div className="flex gap-4">
          <Link href="/security" className="hover:text-white transition">Security Details</Link>
          <a href="https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social.git" target="_blank" rel="noopener noreferrer" className="hover:text-white transition">GitHub</a>
        </div>
      </footer>

    </main>
  );
}
