import React from 'react';

const GATES = [
  {
    title: 'Gate 1: Quality Classification',
    time: '0–60 Minutes',
    desc: 'Automated filter rejects spam, templates, blocklisted tells, and engagement-bait before any users see it.',
    impact: 'Filters ~40% of posts'
  },
  {
    title: 'Gate 2: Audience Velocity',
    time: '60–90 Minutes',
    desc: 'Golden hour velocity check. Shown to 5-10% seed audience. Monitors Saves, Sends, and Comments.',
    impact: 'Decides 70% of reach'
  },
  {
    title: 'Gate 3: Expanded Feed',
    time: '90 Minutes +',
    desc: 'Amplification to 2nd/3rd degree networks and targeted interest groups based on positive velocity feedback.',
    impact: 'Compounding reach'
  }
];

export default function GatesFunnel() {
  return (
    <div className="my-8 p-6 bg-[#0D1524] border border-[rgba(148,171,255,0.10)] rounded-xl max-w-2xl mx-auto sm:mx-0 shadow-lg">
      <h3 className="text-base font-bold text-white mb-6 tracking-tight flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-[#34D399] animate-pulse" />
        The Three Algorithmic Gates Funnel
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
        {GATES.map((gate) => (
          <div
            key={gate.title}
            className="p-4 bg-[#131D31] border border-[rgba(148,171,255,0.06)] hover:border-[rgba(148,171,255,0.15)] rounded-lg flex flex-col justify-between gap-3 transition duration-200"
          >
            <div className="flex flex-col gap-1.5">
              <span className="font-mono text-[10px] text-[#4D8DFF] uppercase font-bold tracking-wider">
                {gate.time}
              </span>
              <h4 className="text-xs font-bold text-white">{gate.title}</h4>
              <p className="text-[11px] text-[#93A5C4] leading-relaxed">{gate.desc}</p>
            </div>
            
            <div className="border-t border-[rgba(148,171,255,0.06)] pt-2 mt-1">
              <span className="text-[10px] font-semibold text-[#34D399] font-mono uppercase">
                {gate.impact}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
