import React from 'react';

const SIGNALS = [
  { rank: '01', name: 'Saves', weight: 'Strongest', desc: 'Indicates high reference value. Triggers immediate algorithmic longevity.' },
  { rank: '02', name: 'Sends (DMs)', weight: 'Very High', desc: 'Indicates high direct relevance. Shared to individual message threads.' },
  { rank: '03', name: 'Substantive Comments', weight: 'High (8-15x like value)', desc: 'Must be conversational (15+ words). Simple comments are discounted.' },
  { rank: '04', name: 'Dwell Time', weight: 'Medium', desc: 'Reader stayed on the post for 30+ seconds. Low dwell time with likes triggers penalties.' },
  { rank: '05', name: 'Plain Likes & Shares', weight: 'Low / Weakest', desc: 'Passive, low-information signals. Table-stakes but minor impact.' }
];

export default function SignalHierarchy() {
  return (
    <div className="my-8 p-6 bg-[#0D1524] border border-[rgba(148,171,255,0.10)] rounded-xl max-w-2xl mx-auto sm:mx-0 shadow-lg">
      <h3 className="text-base font-bold text-white mb-6 tracking-tight flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-[#4D8DFF] animate-pulse" />
        LinkedIn Algorithmic Signal Hierarchy (2026)
      </h3>

      <div className="relative pl-6 border-l border-[rgba(148,171,255,0.15)] flex flex-col gap-6">
        {SIGNALS.map((sig, idx) => (
          <div key={sig.name} className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            {/* Connected node */}
            <div className="absolute -left-[30px] top-1.5 w-2 h-2 rounded-full bg-[#1E40AF] border border-[#60A5FA]" />
            
            <div className="flex items-start gap-3">
              <span className="font-mono text-xs text-[#93A5C4] font-bold pt-0.5">{sig.rank}.</span>
              <div className="flex flex-col">
                <span className="font-bold text-white text-sm">{sig.name}</span>
                <span className="text-xs text-[#93A5C4] leading-relaxed mt-0.5">{sig.desc}</span>
              </div>
            </div>

            <div className="sm:text-right shrink-0">
              <span className={`inline-block px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase tracking-wider ${
                idx === 0 ? 'bg-[#34D399]/10 text-[#34D399]' :
                idx === 1 ? 'bg-[#60A5FA]/10 text-[#60A5FA]' :
                idx === 2 ? 'bg-[#FBBF24]/10 text-[#FBBF24]' :
                'bg-[#93A5C4]/15 text-[#93A5C4]'
              }`}>
                {sig.weight}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
