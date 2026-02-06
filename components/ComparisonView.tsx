
import React from 'react';
import { AssetAnalysis } from '../types';
import StatCard from './StatCard';

interface ComparisonViewProps {
  data1: AssetAnalysis;
  data2: AssetAnalysis;
}

const ComparisonRow: React.FC<{ label: string, val1: string | number, val2: string | number, highlight?: 'high' | 'low' | 'none' }> = ({ label, val1, val2, highlight = 'none' }) => {
  const isVal1Higher = typeof val1 === 'number' && typeof val2 === 'number' && val1 > val2;
  const isVal2Higher = typeof val1 === 'number' && typeof val2 === 'number' && val2 > val1;

  const getVal1Class = () => {
    if (highlight === 'none') return 'text-zinc-300';
    if (highlight === 'high' && isVal1Higher) return 'text-emerald-400 font-black';
    if (highlight === 'low' && !isVal1Higher && typeof val1 === 'number') return 'text-emerald-400 font-black';
    return 'text-zinc-500';
  };

  const getVal2Class = () => {
    if (highlight === 'none') return 'text-zinc-300';
    if (highlight === 'high' && isVal2Higher) return 'text-emerald-400 font-black';
    if (highlight === 'low' && !isVal2Higher && typeof val2 === 'number') return 'text-emerald-400 font-black';
    return 'text-zinc-500';
  };

  return (
    <div className="grid grid-cols-3 border-b border-zinc-800/50 py-4 items-center group hover:bg-white/[0.02] transition-colors px-4">
      <div className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">{label}</div>
      <div className={`text-sm mono text-center ${getVal1Class()}`}>{val1}</div>
      <div className={`text-sm mono text-center ${getVal2Class()}`}>{val2}</div>
    </div>
  );
};

const ComparisonView: React.FC<ComparisonViewProps> = ({ data1, data2 }) => {
  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="grid grid-cols-2 gap-8">
        {/* Asset Headers */}
        <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-2xl p-8 backdrop-blur-md">
          <span className="text-[9px] font-black px-2.5 py-1 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400 uppercase tracking-[0.2em] mb-4 inline-block">Asset Alpha</span>
          <h2 className="text-4xl font-black text-white tracking-tighter mb-2">{data1.name}</h2>
          <div className="text-xl font-black text-zinc-600 mono">{data1.symbol}</div>
        </div>
        <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-2xl p-8 backdrop-blur-md">
          <span className="text-[9px] font-black px-2.5 py-1 rounded bg-purple-500/10 border border-purple-500/20 text-purple-400 uppercase tracking-[0.2em] mb-4 inline-block">Asset Beta</span>
          <h2 className="text-4xl font-black text-white tracking-tighter mb-2">{data2.name}</h2>
          <div className="text-xl font-black text-zinc-600 mono">{data2.symbol}</div>
        </div>
      </div>

      <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-2xl overflow-hidden backdrop-blur-md">
        <div className="grid grid-cols-3 bg-zinc-950/50 py-4 px-4 border-b border-zinc-800">
          <div className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.3em]">Metric Parameter</div>
          <div className="text-[10px] font-black text-white uppercase text-center tracking-[0.3em]">{data1.symbol}</div>
          <div className="text-[10px] font-black text-white uppercase text-center tracking-[0.3em]">{data2.symbol}</div>
        </div>
        
        <div className="py-2">
          <ComparisonRow label="Market Price" val1={data1.currentPrice} val2={data2.currentPrice} />
          <ComparisonRow label="24H Change %" val1={`${data1.changePercent.toFixed(2)}%`} val2={`${data2.changePercent.toFixed(2)}%`} highlight="high" />
          <ComparisonRow label="Market Cap" val1={data1.fundamentals.marketCap} val2={data2.fundamentals.marketCap} />
          <ComparisonRow label="PE Ratio" val1={data1.fundamentals.peRatio || 'N/A'} val2={data2.fundamentals.peRatio || 'N/A'} />
          <ComparisonRow label="Signal Status" val1={data1.forecastAlert.signal.replace('_', ' ')} val2={data2.forecastAlert.signal.replace('_', ' ')} />
          <ComparisonRow label="Conf. Score" val1={`${(data1.forecastAlert.probability * 100).toFixed(0)}%`} val2={`${(data2.forecastAlert.probability * 100).toFixed(0)}%`} highlight="high" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-8">
        <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-8">
          <h3 className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-4">Strategic Verdict: {data1.symbol}</h3>
          <p className="text-sm font-bold text-zinc-300 italic leading-relaxed">"{data1.forecastAlert.headline}"</p>
        </div>
        <div className="bg-blue-500/5 border border-blue-500/10 rounded-2xl p-8">
          <h3 className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-4">Strategic Verdict: {data2.symbol}</h3>
          <p className="text-sm font-bold text-zinc-300 italic leading-relaxed">"{data2.forecastAlert.headline}"</p>
        </div>
      </div>
    </div>
  );
};

export default ComparisonView;
