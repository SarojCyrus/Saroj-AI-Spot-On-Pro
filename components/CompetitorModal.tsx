
import React from 'react';
import { CompetitorAnalysisData } from '../types';

interface CompetitorModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: CompetitorAnalysisData | null;
  isLoading: boolean;
}

const CompetitorModal: React.FC<CompetitorModalProps> = ({ isOpen, onClose, data, isLoading }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-5xl h-[85vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-950/50 flex-shrink-0">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h3 className="text-sm font-black text-white uppercase tracking-[0.2em]">Strategic Market Intelligence</h3>
              <span className="px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-[9px] font-black text-blue-400 uppercase tracking-widest">
                Competitive Landscape
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 font-bold uppercase">
              {isLoading ? "Analyzing Global Markets..." : `Generated: ${new Date().toLocaleDateString()}`}
            </p>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-lg">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full space-y-6">
              <div className="w-12 h-12 border-4 border-blue-500/10 border-t-blue-500 rounded-full animate-spin"></div>
              <p className="text-zinc-500 text-xs font-black uppercase tracking-widest animate-pulse">Scanning Competitor Architectures...</p>
            </div>
          ) : data ? (
            <div className="space-y-10">
              
              {/* Executive Summary */}
              <div className="bg-zinc-950/50 border border-zinc-800 p-6 rounded-xl">
                <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-3">Executive Summary</span>
                <p className="text-sm text-zinc-300 leading-relaxed font-medium">{data.summary}</p>
              </div>

              {/* Competitors Grid */}
              <div>
                <h4 className="text-xs font-black text-white uppercase tracking-widest mb-6 flex items-center gap-2">
                  <div className="w-1 h-4 bg-rose-500"></div> Key Market Rivals
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {data.competitors.map((comp, idx) => (
                    <div key={idx} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-colors group">
                      <div className="flex justify-between items-start mb-4">
                        <h5 className="text-lg font-black text-white tracking-tight">{comp.name}</h5>
                        <span className="text-[8px] font-black uppercase px-2 py-1 rounded bg-zinc-800 text-zinc-400">{comp.tier}</span>
                      </div>
                      <div className="space-y-4">
                        <div>
                           <span className="text-[8px] font-black text-emerald-500 uppercase block mb-1">Core Strengths</span>
                           <ul className="list-disc list-inside text-[10px] text-zinc-400 space-y-1">
                             {comp.strengths.slice(0, 3).map((s, i) => <li key={i}>{s}</li>)}
                           </ul>
                        </div>
                        <div>
                           <span className="text-[8px] font-black text-rose-500 uppercase block mb-1">Vulnerabilities</span>
                           <ul className="list-disc list-inside text-[10px] text-zinc-400 space-y-1">
                             {comp.weaknesses.slice(0, 3).map((s, i) => <li key={i}>{s}</li>)}
                           </ul>
                        </div>
                        <div className="pt-3 border-t border-zinc-800">
                          <span className="text-[9px] font-black text-zinc-500 uppercase">Est. Cost: <span className="text-white">{comp.pricePoint}</span></span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Feature Matrix */}
              <div>
                <h4 className="text-xs font-black text-white uppercase tracking-widest mb-6 flex items-center gap-2">
                  <div className="w-1 h-4 bg-blue-500"></div> Feature Parity Analysis
                </h4>
                <div className="border border-zinc-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-zinc-950 text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                      <tr>
                        <th className="p-4 border-b border-zinc-800">Feature Vector</th>
                        <th className="p-4 border-b border-zinc-800">AiSpotOn Status</th>
                        <th className="p-4 border-b border-zinc-800">Market Standard</th>
                        <th className="p-4 border-b border-zinc-800 text-right">Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800 bg-zinc-900/50">
                      {data.featureMatrix.map((feat, idx) => (
                        <tr key={idx} className="hover:bg-zinc-800/30 transition-colors">
                          <td className="p-4 text-xs font-bold text-white">{feat.feature}</td>
                          <td className="p-4 text-[10px] text-zinc-300">{feat.aispotonStatus}</td>
                          <td className="p-4 text-[10px] text-zinc-500 italic">{feat.competitorBenchmark}</td>
                          <td className="p-4 text-right">
                            <span className={`px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest
                              ${feat.status === 'AHEAD' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 
                                feat.status === 'PARITY' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 
                                'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                              {feat.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Recommendations */}
              <div>
                <h4 className="text-xs font-black text-white uppercase tracking-widest mb-6 flex items-center gap-2">
                  <div className="w-1 h-4 bg-amber-500"></div> Strategic Roadmap
                </h4>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {data.recommendations.map((rec, idx) => (
                    <div key={idx} className="bg-zinc-950 border border-zinc-800 p-4 rounded-lg flex gap-4">
                      <div className="text-2xl font-black text-zinc-800 select-none">0{idx + 1}</div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-[9px] font-black text-amber-500 uppercase tracking-widest">{rec.area}</span>
                          <div className="flex gap-2">
                             <span className="text-[8px] font-black text-zinc-600 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800">EFFORT: {rec.effort}</span>
                             <span className="text-[8px] font-black text-zinc-600 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800">IMPACT: {rec.impact}</span>
                          </div>
                        </div>
                        <p className="text-sm font-bold text-zinc-300 leading-snug">{rec.action}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <span className="text-zinc-500 text-sm">Intelligence Core Idle. Initiate scan to begin.</span>
            </div>
          )}
        </div>
        
        {/* Footer */}
        <div className="p-4 bg-zinc-950 border-t border-zinc-800 flex justify-end">
           <button onClick={onClose} className="px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-[10px] font-black uppercase rounded-lg transition-colors">Close Report</button>
        </div>
      </div>
    </div>
  );
};

export default CompetitorModal;
