import React from 'react';
import Link from 'next/link';

export default function SecurityPage() {
  return (
    <main className="min-h-screen bg-[#070B14] py-16 px-4 sm:px-6 lg:px-8 text-[#E8EDF7]">
      <div className="max-w-4xl mx-auto space-y-12">
        
        {/* Header */}
        <div className="space-y-4 border-b border-[rgba(148,171,255,0.10)] pb-8">
          <Link
            href="/"
            className="text-xs font-semibold text-[#93A5C4] hover:text-[#4D8DFF] transition flex items-center gap-1"
          >
            ← Back to home
          </Link>
          <h1 className="text-4xl sm:text-5xl font-extrabold font-sans text-white tracking-tight">
            Security &amp; Trust
          </h1>
          <p className="text-sm sm:text-base text-[#93A5C4] max-w-2xl">
            Compose is built on a &quot;verify, don&apos;t trust&quot; philosophy. Since you bring your own API keys, we engineered the platform so we can never access or store them. All claims are open-source and verifiable directly from the codebase.
          </p>
        </div>

        {/* Verifiable Claims Sections */}
        <div className="space-y-10">
          
          {/* Claim 1: Vault */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white">1. Where Your API Keys Live</h2>
            <p className="text-sm text-[#93A5C4] leading-relaxed">
              Your Groq and Tavily API keys are never sent to our servers for storage. They are encrypted using WebCrypto (AES-GCM 256-bit with PBKDF2 derivation from your master passphrase) and stored solely inside your browser&apos;s local database (IndexedDB).
            </p>
            <div className="text-xs font-mono text-[#4D8DFF] hover:underline">
              <a 
                href="https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social/blob/main/lib/vault/vault.ts#L1-L631" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                Source: lib/vault/vault.ts (Lines 1-631)
              </a>
            </div>
          </section>

          {/* Claim 2: Zero-Log Proxy */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white">2. The Zero-Log stateless Proxy</h2>
            <p className="text-sm text-[#93A5C4] leading-relaxed">
              To bypass CORS limitations, your browser-direct AI requests go through a stateless proxy on our server. This proxy forwards your request body verbatim, performs local Upstash rate limiting, and returns the stream immediately. By construction, it logs absolutely nothing: no consoles, no request/response bodies, and no tracing headers.
            </p>
            <div className="text-xs font-mono text-[#4D8DFF] space-y-1">
              <div>
                <a 
                  href="https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social/blob/main/lib/proxyHelper.ts#L13-L107" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  Source: lib/proxyHelper.ts (Lines 13-107)
                </a>
              </div>
              <div>
                <a 
                  href="https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social/blob/main/eslint.config.mjs#L16-L21" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  Source: eslint.config.mjs (Lines 16-21 — strict no-console build enforce)
                </a>
              </div>
            </div>
          </section>

          {/* Claim 3: Encrypted LinkedIn Tokens */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white">3. Encrypted LinkedIn Connections</h2>
            <p className="text-sm text-[#93A5C4] leading-relaxed">
              When you authenticate with LinkedIn, the system encrypts your OAuth access and refresh tokens at the application layer using AES-256-GCM with a unique 96-bit random initialization vector per encryption. The master key lives strictly in server environment variables and is never committed or visible to any database users.
            </p>
            <div className="text-xs font-mono text-[#4D8DFF] hover:underline">
              <a 
                href="https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social/blob/main/lib/crypto.ts#L19-L55" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                Source: lib/crypto.ts (Lines 19-55)
              </a>
            </div>
          </section>

          {/* Claim 4: Absent api_keys table */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white">4. No AI Keys Table</h2>
            <p className="text-sm text-[#93A5C4] leading-relaxed">
              We have completely omitted an AI keys table or credentials column from our database schemas. There is no server storage surface where your keys could be collected or stolen during a database breach.
            </p>
            <div className="text-xs font-mono text-[#4D8DFF] hover:underline">
              <a 
                href="https://github.com/Pranav-Singh-Devloper/Compose_by_raindeer.social/blob/main/lib/db/schema.ts#L1-L101" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                Source: lib/db/schema.ts (Lines 1-101)
              </a>
            </div>
          </section>

          {/* Claim 5: Deletion & export */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-white">5. Transparent Deletion &amp; Export</h2>
            <p className="text-sm text-[#93A5C4] leading-relaxed">
              You own your data. You can download a complete JSON export of all your draft/published posts, profiles, and audit log history at any time. When you choose to delete your account, we synchronously purge all your database rows from Postgres, cancel all pending scheduled publish requests in Upstash QStash, and immediately sign you out.
            </p>
          </section>

          {/* Claim 6: Unicode Accessibility warning anchor */}
          <section id="accessibility" className="space-y-3 scroll-mt-20">
            <h2 className="text-xl sm:text-2xl font-bold text-white">6. Unicode Formatting Honesty</h2>
            <p className="text-sm text-[#93A5C4] leading-relaxed">
              Unicode text styling (like bold 𝐁 and italic 𝘐) utilizes mathematical alphanumeric characters. These look stylized visually but are read character-by-character as math formulas by screen-readers (making them completely inaccessible to visually impaired members) and are not indexed correctly by LinkedIn search filters. We warn users inline when their formatting ratio exceeds 30% of their text to encourage accessibility.
            </p>
          </section>

        </div>

        {/* Threat Model Table */}
        <div className="space-y-6 pt-8 border-t border-[rgba(148,171,255,0.10)]">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">Threat Model</h2>
            <p className="text-xs text-[#93A5C4] mt-1">Our evaluated security boundaries and mitigation systems.</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[rgba(148,171,255,0.10)] text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wider text-[#93A5C4]">
                  <th className="py-3 px-4">Threat</th>
                  <th className="py-3 px-4">Exposure</th>
                  <th className="py-3 px-4">Mitigation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(148,171,255,0.05)] text-xs text-[#93A5C4] leading-relaxed">
                <tr>
                  <td className="py-4 px-4 font-semibold text-white">Our DB breached</td>
                  <td className="py-4 px-4">LinkedIn tokens (encrypted), drafts</td>
                  <td className="py-4 px-4">AES-256-GCM at app layer; master key not in DB; <strong>no AI keys exist to steal</strong></td>
                </tr>
                <tr>
                  <td className="py-4 px-4 font-semibold text-white">XSS in app</td>
                  <td className="py-4 px-4">Could read IndexedDB keys</td>
                  <td className="py-4 px-4">Strict CSP (<code>default-src &apos;self&apos;</code>, no third-party scripts on <code>/app/*</code>), no <code>dangerouslySetInnerHTML</code>, DOMPurify on AI output, dependency audit in CI</td>
                </tr>
                <tr>
                  <td className="py-4 px-4 font-semibold text-white">Proxy compromise</td>
                  <td className="py-4 px-4">In-flight keys during requests</td>
                  <td className="py-4 px-4">Open-source proxy code, minimal deps, no logging by construction; users may use session-only mode</td>
                </tr>
                <tr>
                  <td className="py-4 px-4 font-semibold text-white">Malicious insider/us</td>
                  <td className="py-4 px-4">Same as proxy</td>
                  <td className="py-4 px-4">Public code + reproducible claims; &quot;verify, don&apos;t trust&quot; positioning</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Security Contact */}
        <div className="pt-8 border-t border-[rgba(148,171,255,0.10)] text-xs text-[#93A5C4] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <span>Responsible Disclosure? Contact us immediately at: <a href="mailto:security@raindeer.social" className="text-white hover:underline">security@raindeer.social</a></span>
          <span>&copy; {new Date().getFullYear()} Compose — by raindeer.social</span>
        </div>

      </div>
    </main>
  );
}
