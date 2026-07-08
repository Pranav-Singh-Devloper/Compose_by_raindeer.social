import React from 'react';

const LAYERS = [
  {
    num: '03',
    name: 'Paid Amplification (Multiplier)',
    desc: 'Thought Leader ads sponsor high-performing Layer 2 personal content to bypass organic page suppression.',
    ratio: 'Amplify what works'
  },
  {
    num: '02',
    name: 'Employee & Exec Advocacy (Engine)',
    desc: 'Original updates shared via individual personal networks. Handles 80%+ of B2B reach and high-trust inbound leads.',
    ratio: '80% of creative effort'
  },
  {
    num: '01',
    name: 'Company Page (Foundation)',
    desc: 'Capped reach (1.6%). Functions as canonical directory, milestone archive, and trust signal for Google/AI searches.',
    ratio: '1.6% Organic reach limit'
  }
];

export default function ThreeLayerModel() {
  return (
    <div className="my-8 p-6 bg-[#0D1524] border border-[rgba(148,171,255,0.10)] rounded-xl max-w-2xl mx-auto sm:mx-0 shadow-lg">
      <h3 className="text-base font-bold text-white mb-6 tracking-tight flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-[#4D8DFF] animate-pulse" />
        The Three-Layer LinkedIn Growth Model
      </h3>

      <div className="flex flex-col gap-4">
        {LAYERS.map((layer) => (
          <div
            key={layer.name}
            className="p-4 bg-[#131D31] hover:bg-[#1E3A8A]/15 border border-[rgba(148,171,255,0.06)] hover:border-[rgba(148,171,255,0.15)] rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition duration-200"
          >
            <div className="flex items-start gap-4">
              <span className="font-mono text-xs font-bold text-[#4D8DFF] bg-[#070B14] px-2 py-1 rounded border border-[rgba(148,171,255,0.06)]">
                L{layer.num}
              </span>
              <div className="flex flex-col">
                <span className="font-bold text-white text-xs sm:text-sm">{layer.name}</span>
                <span className="text-xs text-[#93A5C4] leading-relaxed mt-0.5">{layer.desc}</span>
              </div>
            </div>
            
            <div className="sm:text-right shrink-0">
              <span className="inline-block px-2.5 py-0.5 rounded bg-[#1E40AF]/20 text-[#60A5FA] border border-[#1E40AF]/40 font-mono text-[10px] font-bold uppercase tracking-wider">
                {layer.ratio}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
