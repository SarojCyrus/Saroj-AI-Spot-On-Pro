
import React, { useState, useMemo } from 'react';
import { AssetAnalysis, SpeculatorEstimation, DividendRecord, InvestorObjective, TechnicalLevels, StrategicInsight, UnitEconomics } from '../types';
import StatCard from './StatCard';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  BarChart, Bar, Cell, ComposedChart, Line, ReferenceLine
} from 'recharts';

interface AnalysisViewProps {
  data: AssetAnalysis;
  onExecuteTrade?: () => void;
}

type ChartRange = '1W' | '1M' | '6M' | '1Y';

// Technical Analysis Utilities
const calculateSMA = (data: any[], period: number) => {
  return data.map((val, index) => {
    if (index < period - 1) return null;
    const slice = data.slice(index - period + 1, index + 1);
    const sum = slice.reduce((acc, curr) => acc + curr.price, 0);
    return Number((sum / period).toFixed(2));
  });
};

const calculateEMA = (data: any[], period: number) => {
  const k = 2 / (period + 1);
  let emaArr: (number | null)[] = [];
  let prevEma: number | null = null;

  data.forEach((val, index) => {
    if (index < period - 1) {
      emaArr.push(null);
    } else if (index === period - 1) {
      const slice = data.slice(0, period);
      const sma = slice.reduce((acc, curr) => acc + curr.price, 0) / period;
      prevEma = sma;
      emaArr.push(Number(sma.toFixed(2)));
    } else {
      const currentEma = (val.price - (prevEma as number)) * k + (prevEma as number);
      prevEma = currentEma;
      emaArr.push(Number(currentEma.toFixed(2)));
    }
  });
  return emaArr;
};

const calculateRSI = (data: any[], period: number = 14) => {
  let rsiArr: (number | null)[] = [];
  let gains: number[] = [];
  let losses: number[] = [];

  for (let i = 1; i < data.length; i++) {
    const diff = data[i].price - data[i - 1].price;
    gains.push(diff > 0 ? diff : 0);
    losses.push(diff < 0 ? Math.abs(diff) : 0);
  }

  for (let i = 0; i < data.length; i++) {
    if (i < period) {
      rsiArr.push(null);
      continue;
    }

    const avgGain = gains.slice(i - period, i).reduce((a, b) => a + b, 0) / period;
    const avgLoss = losses.slice(i - period, i).reduce((a, b) => a + b, 0) / period;

    if (avgLoss === 0) {
      rsiArr.push(100);
    } else {
      const rs = avgGain / avgLoss;
      rsiArr.push(Number((100 - (100 / (1 + rs))).toFixed(2)));
    }
  }
  return rsiArr;
};

const DividendLedger = ({ dividends }: { dividends?: DividendRecord[] }) => {
  if (!dividends || dividends.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 border border-dashed border-zinc-800 rounded-xl bg-zinc-950/30">
        <span className="text-[10px] font-black text-zinc-700 uppercase tracking-widest">No Dividend Distribution Records</span>
      </div>
    );
  }

  return (
    <div className="overflow-hidden">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-zinc-800">
            <th className="pb-3 text-[9px] font-black text-zinc-600 uppercase tracking-widest">Pay Date</th>
            <th className="pb-3 text-[9px] font-black text-zinc-600 uppercase tracking-widest">Amount</th>
            <th className="pb-3 text-[9px] font-black text-zinc-600 uppercase tracking-widest text-right">Type</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800/50">
          {dividends.map((div, idx) => (
            <tr key={idx} className="group hover:bg-white/[0.02] transition-colors">
              <td className="py-4 text-[11px] font-bold text-zinc-400 mono uppercase">{div.date}</td>
              <td className="py-4 text-xs font-black text-emerald-400 mono">{div.amount}</td>
              <td className="py-4 text-right">
                <span className="text-[9px] font-black text-zinc-500 uppercase px-1.5 py-0.5 bg-zinc-800 rounded">{div.type}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const ConvergenceChart = ({ estimations }: { estimations: SpeculatorEstimation[] }) => {
  const chartData = estimations.map(e => ({
    timeframe: e.timeframe,
    projected: e.projectedChangePercent,
    confidence: e.confidenceScore * 100
  }));

  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#18181b" />
          <XAxis 
            dataKey="timeframe" 
            stroke="#52525b" 
            fontSize={10} 
            tickLine={false} 
            axisLine={false} 
            fontFamily="JetBrains Mono"
          />
          <YAxis 
            yAxisId="left"
            stroke="#52525b" 
            fontSize={10} 
            tickLine={false} 
            axisLine={false} 
            tickFormatter={(val) => `${val}%`}
            fontFamily="JetBrains Mono"
          />
          <YAxis 
            yAxisId="right"
            orientation="right"
            stroke="#3b82f6" 
            fontSize={10} 
            tickLine={false} 
            axisLine={false} 
            tickFormatter={(val) => `${val}%`}
            fontFamily="JetBrains Mono"
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', fontSize: '10px', borderRadius: '8px' }}
            itemStyle={{ color: '#fafafa', fontFamily: 'JetBrains Mono' }}
          />
          <Bar yAxisId="left" dataKey="projected" radius={[4, 4, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.projected >= 0 ? '#10b981' : '#f43f5e'} />
            ))}
          </Bar>
          <Line yAxisId="right" type="monotone" dataKey="confidence" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6', r: 3 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

const UnitEconomicsCard = ({ data }: { data: UnitEconomics }) => {
  const ratioColor = data.ratio >= 3 ? 'text-emerald-400' : data.ratio >= 1 ? 'text-amber-400' : 'text-rose-400';
  const ratioBg = data.ratio >= 3 ? 'bg-emerald-500' : data.ratio >= 1 ? 'bg-amber-500' : 'bg-rose-500';

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 shadow-2xl relative overflow-hidden group hover:border-blue-500/30 transition-colors">
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
         <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
      </div>

      <div className="flex justify-between items-start mb-6 relative z-10">
        <div>
          <h3 className="text-lg font-black text-white uppercase tracking-tight">Unit Economics</h3>
          <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mt-1">LTV/CAC Efficiency Analysis</p>
        </div>
        <div className={`px-3 py-1 rounded border border-zinc-800 bg-zinc-950 flex flex-col items-center min-w-[80px]`}>
           <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Efficiency Ratio</span>
           <span className={`text-xl font-black ${ratioColor} mono`}>{data.ratio}x</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-8 mb-6 relative z-10">
         <div>
            <span className="text-[9px] font-black text-zinc-500 uppercase block mb-1">Customer LTV</span>
            <div className="text-2xl font-black text-white mono">{data.ltv}</div>
            <span className="text-[8px] text-zinc-600 uppercase">Lifetime Value</span>
         </div>
         <div className="text-right">
            <span className="text-[9px] font-black text-zinc-500 uppercase block mb-1">Acquisition Cost</span>
            <div className="text-2xl font-black text-rose-400 mono">{data.cac}</div>
            <span className="text-[8px] text-zinc-600 uppercase">Per New User</span>
         </div>
      </div>

      {/* Visualization Bar */}
      <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden flex mb-6 relative z-10">
         <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (data.ratio / 5) * 100)}%` }}></div>
      </div>

      <div className="flex justify-between items-center py-4 border-t border-zinc-800 relative z-10">
         <div className="flex flex-col">
            <span className="text-[9px] font-black text-zinc-500 uppercase">Est. Churn Rate</span>
            <span className="text-xs font-black text-white mono">{data.churnRate}</span>
         </div>
         <div className="flex flex-col items-end">
            <span className="text-[9px] font-black text-zinc-500 uppercase">Payback Period</span>
            <span className="text-xs font-black text-blue-400 mono">{data.paybackPeriod}</span>
         </div>
      </div>
      
      <p className="text-[9px] text-zinc-500 italic mt-2 relative z-10 leading-relaxed">
        {data.summary}
      </p>
    </div>
  );
};

const RangeVisualizer = ({ data }: { data: AssetAnalysis }) => {
  const low = Number(data.fundamentals?.fiftyTwoWeekLow || 0);
  const high = Number(data.fundamentals?.fiftyTwoWeekHigh || 0);
  const current = data.currentPrice || 0;
  
  const getPercent = (val: number) => (high === low) ? 50 : Math.max(0, Math.min(100, ((val - low) / (high - low)) * 100));
  const currentPos = getPercent(current);

  return (
    <div className="relative pt-6 pb-4">
      <div className="flex justify-between items-center mb-6">
        <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">USD{current.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
        <div className="px-2 py-0.5 rounded bg-zinc-800 text-[8px] font-black uppercase text-zinc-400">Neutral Zone</div>
      </div>
      <div className="h-1.5 w-full bg-zinc-950 border border-zinc-800 rounded-full relative">
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-10" style={{ left: `${currentPos}%` }}>
          <div className="w-4 h-4 rounded-full bg-blue-500 border-2 border-zinc-950 shadow-[0_0_15px_rgba(59,130,246,0.6)]" />
        </div>
      </div>
      <div className="flex justify-between mt-6">
        <div className="flex flex-col"><span className="text-[8px] font-black text-zinc-600 uppercase">52W LOW</span><span className="text-[11px] font-black text-zinc-400 mono">USD{low.toLocaleString()}</span></div>
        <div className="flex flex-col items-end"><span className="text-[8px] font-black text-zinc-600 uppercase">52W HIGH</span><span className="text-[11px] font-black text-zinc-400 mono">USD{high.toLocaleString()}</span></div>
      </div>
    </div>
  );
};

const ConsensusMeter = ({ ratings }: { ratings: AssetAnalysis['analystRatings'] }) => {
  if (!ratings) return null;
  const buy = (ratings.strongBuy || 0) + (ratings.buy || 0);
  const hold = ratings.hold || 0;
  const sell = (ratings.strongSell || 0) + (ratings.sell || 0);
  const total = ratings.totalAnalysts || (buy + hold + sell) || 1;

  const buyPct = (buy / total) * 100;
  const holdPct = (hold / total) * 100;
  const sellPct = (sell / total) * 100;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div className="space-y-1">
          <span className="text-[9px] font-black text-zinc-500 uppercase">Consensus</span>
          <div className="text-xl font-black text-white tracking-tight uppercase">{ratings.consensus || 'N/A'}</div>
        </div>
        <div className="text-right space-y-1">
          <span className="text-[9px] font-black text-zinc-500 uppercase">Coverage</span>
          <div className="text-sm font-black text-zinc-300 mono">{total} Analysts</div>
        </div>
      </div>
      <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden flex">
        <div className="h-full bg-emerald-500" style={{ width: `${buyPct}%` }} />
        <div className="h-full bg-zinc-600" style={{ width: `${holdPct}%` }} />
        <div className="h-full bg-rose-500" style={{ width: `${sellPct}%` }} />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div><div className="text-[9px] font-black text-zinc-600 uppercase mb-1 flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Buy</div><div className="text-xs font-black text-zinc-200 mono">{buyPct.toFixed(0)}% <span className="text-[9px] text-zinc-600">({buy})</span></div></div>
        <div className="text-center">
          <div className="text-[9px] font-black text-zinc-600 uppercase mb-1 flex items-center justify-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-zinc-600" /> Hold</div>
          <div className="text-xs font-black text-zinc-200 mono">{holdPct.toFixed(0)}% <span className="text-[9px] text-zinc-600">({hold})</span></div>
        </div>
        <div className="text-right">
          <div className="text-[9px] font-black text-zinc-600 uppercase mb-1 flex items-center justify-end gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Sell</div>
          <div className="text-xs font-black text-zinc-200 mono">{sellPct.toFixed(0)}% <span className="text-[9px] text-zinc-600">({sell})</span></div>
        </div>
      </div>
    </div>
  );
};

const SpeculatorObjectiveCard: React.FC<{ estimation: SpeculatorEstimation }> = ({ estimation }) => {
  const isPositive = (estimation?.projectedChangePercent || 0) >= 0;
  return (
    <div className="bg-zinc-900/50 border border-zinc-800/60 p-5 rounded-xl transition-all duration-300 hover:bg-zinc-800/40 group border-l-2" style={{ borderLeftColor: isPositive ? '#10b981' : '#f43f5e' }}>
      <div className="flex justify-between items-start mb-6">
        <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{estimation.timeframe}</span>
        <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${estimation.sentiment === 'BULLISH' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
          {estimation.sentiment}
        </div>
      </div>
      <div className="mb-6">
        <div className={`text-2xl font-black mono tracking-tighter ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
          {isPositive ? '+' : ''}{estimation.projectedChangePercent}%
        </div>
        <span className="text-[8px] font-black text-zinc-600 uppercase tracking-tighter">Target Projection</span>
      </div>
      <div className="space-y-3 pt-4 border-t border-zinc-800/50">
        <div>
          <span className="text-[8px] font-black text-zinc-600 uppercase block mb-1">Critical Driver</span>
          <p className="text-[10px] text-zinc-400 leading-tight font-medium line-clamp-2">{estimation.keyDriver}</p>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-[8px] font-black text-zinc-600 uppercase">Confidence</span>
          <span className="text-[9px] font-black text-blue-500 mono">{(estimation.confidenceScore * 100).toFixed(0)}%</span>
        </div>
      </div>
    </div>
  );
};

const StrategicBlueprint: React.FC<{ insight?: StrategicInsight, levels?: TechnicalLevels }> = ({ insight, levels }) => {
  if (!insight && !levels) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in slide-in-from-bottom-4 duration-1000">
      
      {/* Strategic Blueprint (Bull vs Bear) */}
      {insight && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 shadow-2xl">
          <div className="flex items-center justify-between mb-8">
            <div>
               <h3 className="text-lg font-black text-white uppercase tracking-tight">Strategic Blueprint</h3>
               <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mt-1">Thesis Divergence Model</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8">
             <div className="space-y-4">
               <h4 className="text-xs font-black text-emerald-500 uppercase tracking-widest flex items-center gap-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div> Bull Case
               </h4>
               <ul className="space-y-3">
                 {insight.bullCase.map((point, idx) => (
                   <li key={idx} className="text-[10px] text-zinc-400 leading-snug flex items-start gap-2">
                     <span className="text-emerald-500/50 mt-0.5">➢</span> {point}
                   </li>
                 ))}
               </ul>
             </div>
             <div className="space-y-4 border-l border-zinc-800 pl-8">
               <h4 className="text-xs font-black text-rose-500 uppercase tracking-widest flex items-center gap-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-rose-500"></div> Bear Case
               </h4>
               <ul className="space-y-3">
                 {insight.bearCase.map((point, idx) => (
                   <li key={idx} className="text-[10px] text-zinc-400 leading-snug flex items-start gap-2">
                     <span className="text-rose-500/50 mt-0.5">➢</span> {point}
                   </li>
                 ))}
               </ul>
             </div>
          </div>
          <div className="mt-8 pt-6 border-t border-zinc-800">
            <span className="text-[9px] font-black text-zinc-600 uppercase block mb-2">Final Execution Verdict</span>
            <p className="text-sm font-bold text-white italic">"{insight.executionVerdict}"</p>
          </div>
        </div>
      )}

      {/* Technical Levels Dashboard */}
      {levels && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 shadow-2xl">
          <div className="flex items-center justify-between mb-8">
            <div>
               <h3 className="text-lg font-black text-white uppercase tracking-tight">Key Technical Levels</h3>
               <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mt-1">Algorithmic Support & Resistance</p>
            </div>
            <div className="text-[10px] font-black text-blue-500 bg-blue-500/10 px-2 py-1 rounded border border-blue-500/20 uppercase">
               PIVOT: {levels.pivot.toLocaleString()}
            </div>
          </div>
          
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
               {/* Resistance Block */}
               <div className="space-y-2">
                 <div className="flex justify-between items-center p-3 bg-rose-950/20 border border-rose-500/20 rounded-lg">
                    <span className="text-[9px] font-black text-rose-500 uppercase">Res 2</span>
                    <span className="text-xs font-black text-white mono">{levels.r2.toLocaleString()}</span>
                 </div>
                 <div className="flex justify-between items-center p-3 bg-rose-900/10 border border-rose-500/10 rounded-lg opacity-80">
                    <span className="text-[9px] font-black text-rose-400 uppercase">Res 1</span>
                    <span className="text-xs font-black text-white mono">{levels.r1.toLocaleString()}</span>
                 </div>
               </div>

               {/* Support Block */}
               <div className="space-y-2">
                 <div className="flex justify-between items-center p-3 bg-emerald-900/10 border border-emerald-500/10 rounded-lg opacity-80">
                    <span className="text-[9px] font-black text-emerald-400 uppercase">Sup 1</span>
                    <span className="text-xs font-black text-white mono">{levels.s1.toLocaleString()}</span>
                 </div>
                 <div className="flex justify-between items-center p-3 bg-emerald-950/20 border border-emerald-500/20 rounded-lg">
                    <span className="text-[9px] font-black text-emerald-500 uppercase">Sup 2</span>
                    <span className="text-xs font-black text-white mono">{levels.s2.toLocaleString()}</span>
                 </div>
               </div>
            </div>
            
            <p className="text-[9px] text-zinc-600 italic leading-relaxed text-center px-4">
              These levels are dynamically calculated based on recent volatility and volume profiles. Traders often use R1/R2 for take-profit zones and S1/S2 for stop-loss or entry zones.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

const AnalysisView: React.FC<AnalysisViewProps> = ({ data, onExecuteTrade }) => {
  const [selectedRange, setSelectedRange] = useState<ChartRange>('1M');
  const [indicators, setIndicators] = useState({ sma: false, ema: false, rsi: false });

  const currentPrice = data.currentPrice ?? 0;
  const change = data.change ?? 0;
  const changePercent = data.changePercent ?? 0;
  
  const rangeContent = useMemo(() => {
    switch (selectedRange) {
      case '1W': return data.historicalData?.oneWeek;
      case '6M': return data.historicalData?.sixMonths;
      case '1Y': return data.historicalData?.oneYear;
      default: return data.historicalData?.oneMonth;
    }
  }, [selectedRange, data]);

  const chartPoints = useMemo(() => 
    Array.isArray(rangeContent?.points) 
      ? rangeContent.points.map(p => ({ label: p?.label || '', price: p?.price ?? 0 })).filter(p => p.price > 0) 
      : [], [rangeContent]);

  const indicatorData = useMemo(() => {
    if (chartPoints.length === 0) return [];
    
    // Using simple periods adjusted for data density
    const smaPeriod = chartPoints.length > 20 ? 20 : Math.floor(chartPoints.length / 2) || 5;
    const emaPeriod = chartPoints.length > 20 ? 12 : Math.floor(chartPoints.length / 3) || 5;
    const rsiPeriod = chartPoints.length > 14 ? 14 : Math.floor(chartPoints.length / 2) || 5;

    const smaValues = calculateSMA(chartPoints, smaPeriod);
    const emaValues = calculateEMA(chartPoints, emaPeriod);
    const rsiValues = calculateRSI(chartPoints, rsiPeriod);

    return chartPoints.map((p, i) => ({
      ...p,
      sma: smaValues[i],
      ema: emaValues[i],
      rsi: rsiValues[i]
    }));
  }, [chartPoints]);

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto animate-in fade-in slide-in-from-bottom-4 duration-1000 pb-24">
      
      {/* HEADER SECTION */}
      <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-xl shadow-2xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative z-10">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-[9px] font-black px-2 py-0.5 rounded border border-blue-500/20 bg-blue-500/10 text-blue-400 uppercase tracking-widest">{data.assetType}</span>
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest bg-zinc-800 px-2 py-0.5 rounded">INSTITUTIONAL CORE</span>
              {data.marketStatus && (
                <span className={`text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded border ${
                  data.marketStatus.toLowerCase().includes('closed') 
                    ? 'border-zinc-700 bg-zinc-800 text-zinc-400' 
                    : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                }`}>
                  {data.marketStatus}
                </span>
              )}
            </div>
            <h2 className="text-5xl font-black tracking-tighter text-white flex flex-wrap items-baseline gap-4">
              {data.name} <span className="text-zinc-600 font-mono text-2xl">[{data.symbol}]</span>
            </h2>
          </div>
          <button 
            onClick={onExecuteTrade}
            className={`px-8 py-3 rounded-lg border font-black uppercase tracking-[0.3em] text-[10px] transition-all flex flex-col items-center gap-1 group ${
              data.forecastAlert?.signal.includes('BUY') 
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' 
                : 'border-rose-500/40 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
            }`}
          >
            <span>SIGNAL: {data.forecastAlert?.signal?.replace('_', ' ')}</span>
            <span className="text-[7px] opacity-50 group-hover:opacity-100 transition-opacity">Click to Execute Trade</span>
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-12 pt-8 border-t border-zinc-800">
          <div className="space-y-2">
            <span className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.2em] block">Price</span>
            <div className="flex items-baseline gap-4">
              <span className="text-6xl font-black text-white mono tracking-tighter">{currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              <span className="text-xl font-black text-zinc-600 mono">{data.currency}</span>
            </div>
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.2em] block">24H Change</span>
            <div className={`text-4xl font-black flex items-center gap-3 ${change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {change >= 0 ? '▲' : '▼'} {Math.abs(change).toLocaleString()} <span className="text-2xl opacity-70 font-mono">({changePercent.toFixed(2)}%)</span>
            </div>
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.2em] block">Last Retrieval</span>
            <div className="text-3xl font-black text-zinc-200 mono">{data.lastUpdated || 'SYNCED'}</div>
            <div className="text-[8px] font-bold text-blue-500 uppercase tracking-widest">• Grounding Engine: AiSpotOn 4.0</div>
          </div>
        </div>
      </div>

      {/* SPECULATOR OBJECTIVES (High Frequency) */}
      <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-xl p-8 shadow-xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-lg font-black text-white uppercase tracking-tight">Speculator Objectives</h3>
            <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mt-1">Multi-Horizon Projection Framework (High Frequency)</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest">Real-Time Synthesis</span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {(data.speculatorEstimations || []).map((est, idx) => (
            <SpeculatorObjectiveCard key={idx} estimation={est} />
          ))}
        </div>
      </div>

      {/* STRATEGIC BLUEPRINT */}
      <StrategicBlueprint insight={data.strategicInsight} levels={data.technicalLevels} />

      {/* UNIT ECONOMICS (LTV/CAC) - NEW */}
      {data.unitEconomics && data.assetType === 'STOCK' && (
        <div className="grid grid-cols-1">
           <UnitEconomicsCard data={data.unitEconomics} />
        </div>
      )}

      {/* INVESTOR OBJECTIVES (Strategic) */}
      {data.investorObjectives && data.investorObjectives.length > 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 shadow-2xl">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-black text-white uppercase tracking-tight">Institutional Investor Objectives</h3>
              <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mt-1">Strategic Outlook & Consensus Summary</p>
            </div>
            <div className="flex items-center gap-2">
               <span className="text-[8px] font-black text-zinc-500 uppercase px-2 py-1 rounded bg-zinc-950 border border-zinc-800">AI SYNTHESIS</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data.investorObjectives.map((obj, idx) => (
              <div key={idx} className="bg-zinc-950/50 border border-zinc-800 p-6 rounded-xl hover:border-zinc-700 transition-colors">
                <div className="flex justify-between items-center mb-4">
                   <span className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">{obj.label}</span>
                   <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${
                     obj.outlook === 'BULLISH' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 
                     obj.outlook === 'BEARISH' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 
                     'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                   }`}>
                     {obj.outlook}
                   </div>
                </div>
                
                <p className="text-xs font-bold text-zinc-300 leading-relaxed mb-6 min-h-[60px]">
                  {obj.summary}
                </p>

                <div className="pt-4 border-t border-zinc-800/50">
                   <span className="text-[8px] font-black text-zinc-600 uppercase block mb-2">Key Institutional Views</span>
                   <div className="flex flex-wrap gap-2">
                     {obj.keyInstitutions.map((inst, i) => (
                       <span key={i} className="text-[9px] font-bold text-zinc-500 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800">
                         {inst}
                       </span>
                     ))}
                   </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECOND TIER: TRAJECTORY & CONVERGENCE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 shadow-2xl">
          <div className="flex justify-between items-center mb-8">
            <div className="space-y-1">
              <h3 className="text-sm font-black uppercase text-white tracking-widest">52-Week Price Trajectory</h3>
              <p className="text-[9px] font-bold text-zinc-600 uppercase">Current Position vs Annual & Weekly Extremes</p>
            </div>
            <div className="text-[9px] font-black text-zinc-500 uppercase mono">Range Status</div>
          </div>
          <RangeVisualizer data={data} />
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 shadow-2xl">
          <div className="flex justify-between items-center mb-8">
            <div className="space-y-1">
              <h3 className="text-sm font-black uppercase text-white tracking-widest">Convergence Variance Chart</h3>
              <p className="text-[9px] font-bold text-zinc-600 uppercase">Projected Yield Convergence Across Horizons</p>
            </div>
          </div>
          <ConvergenceChart estimations={data.speculatorEstimations} />
          <div className="flex justify-center gap-6 mt-4">
             <div className="flex items-center gap-2"><div className="w-3 h-3 bg-emerald-500 rounded-sm" /><span className="text-[9px] font-black text-zinc-500 uppercase">Projected Change (%)</span></div>
             <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-500 rounded-full" /><span className="text-[9px] font-black text-zinc-500 uppercase">Confidence Score (%)</span></div>
          </div>
        </div>
      </div>

      {/* THIRD TIER: CORE & CONSENSUS & DIVIDENDS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-xl shadow-2xl lg:col-span-1">
          <h3 className="text-sm font-black uppercase tracking-widest text-zinc-400 mb-8">Financial Core</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <StatCard label="Market Cap" value={data.fundamentals?.marketCap || 'N/A'} />
            <StatCard label="Dividend Yield" value={data.fundamentals?.dividendYield || 'N/A'} />
            <StatCard label="P/E Ratio" value={data.fundamentals?.peRatio || 'N/A'} />
            <StatCard label="EPS" value={data.fundamentals?.eps || 'N/A'} />
          </div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-xl shadow-2xl lg:col-span-1">
          <h3 className="text-sm font-black uppercase tracking-widest text-zinc-400 mb-8">Wall Street Consensus</h3>
          <ConsensusMeter ratings={data.analystRatings} />
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-xl shadow-2xl lg:col-span-1">
          <h3 className="text-sm font-black uppercase tracking-widest text-zinc-400 mb-8">Dividend Yield Ledger</h3>
          <DividendLedger dividends={data.dividendHistory} />
        </div>
      </div>

      {/* TRAJECTORY ENGINE CHART */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div>
            <h3 className="text-xl font-black text-white uppercase tracking-tight">Market Trajectory Engine</h3>
            <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mt-1">Institutional Technical Overlay View • Ground Cache Active</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {/* Range Toggles */}
            <div className="flex p-1 bg-zinc-950 rounded-lg border border-zinc-800 w-fit">
              {(['1W', '1M', '6M', '1Y'] as ChartRange[]).map((range) => (
                <button key={range} onClick={() => setSelectedRange(range)} className={`px-4 py-1.5 text-[9px] font-black uppercase transition-all rounded-md ${selectedRange === range ? 'bg-blue-600 text-white' : 'text-zinc-600'}`}>{range}</button>
              ))}
            </div>
            
            {/* Technical Toggles */}
            <div className="flex p-1 bg-zinc-950 rounded-lg border border-zinc-800 w-fit">
              <button 
                onClick={() => setIndicators(prev => ({ ...prev, sma: !prev.sma }))} 
                className={`px-3 py-1.5 text-[8px] font-black uppercase transition-all rounded-md flex items-center gap-2 ${indicators.sma ? 'text-amber-400' : 'text-zinc-700'}`}
              >
                <div className={`w-1.5 h-1.5 rounded-full ${indicators.sma ? 'bg-amber-400' : 'bg-zinc-800'}`} /> SMA
              </button>
              <button 
                onClick={() => setIndicators(prev => ({ ...prev, ema: !prev.ema }))} 
                className={`px-3 py-1.5 text-[8px] font-black uppercase transition-all rounded-md flex items-center gap-2 ${indicators.ema ? 'text-purple-400' : 'text-zinc-700'}`}
              >
                <div className={`w-1.5 h-1.5 rounded-full ${indicators.ema ? 'bg-purple-400' : 'bg-zinc-800'}`} /> EMA
              </button>
              <button 
                onClick={() => setIndicators(prev => ({ ...prev, rsi: !prev.rsi }))} 
                className={`px-3 py-1.5 text-[8px] font-black uppercase transition-all rounded-md flex items-center gap-2 ${indicators.rsi ? 'text-cyan-400' : 'text-zinc-700'}`}
              >
                <div className={`w-1.5 h-1.5 rounded-full ${indicators.rsi ? 'bg-cyan-400' : 'bg-zinc-800'}`} /> RSI
              </button>
            </div>
          </div>
        </div>

        {/* MAIN PRICE CHART */}
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={indicatorData}>
              <defs>
                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#18181b" vertical={false} />
              <XAxis dataKey="label" stroke="#3f3f46" fontSize={9} tickLine={false} axisLine={false} fontFamily="JetBrains Mono" />
              <YAxis domain={['auto', 'auto']} stroke="#3f3f46" fontSize={9} tickLine={false} axisLine={false} orientation="right" fontFamily="JetBrains Mono" />
              <Tooltip content={<CustomTooltip currency={data.currency} indicators={indicators} />} />
              
              <Area type="monotone" dataKey="price" stroke="#3b82f6" fillOpacity={1} fill="url(#colorPrice)" strokeWidth={2} isAnimationActive={false} />
              
              {indicators.sma && <Line type="monotone" dataKey="sma" stroke="#fbbf24" strokeWidth={1.5} dot={false} strokeDasharray="5 5" isAnimationActive={false} />}
              {indicators.ema && <Line type="monotone" dataKey="ema" stroke="#a855f7" strokeWidth={1.5} dot={false} isAnimationActive={false} />}
              
              {/* Technical Level Lines (only show if close to current range) */}
              {data.technicalLevels && (
                 <>
                   <ReferenceLine y={data.technicalLevels.pivot} stroke="#3b82f6" strokeDasharray="3 3" opacity={0.5} label={{ value: 'P', position: 'right', fill: '#3b82f6', fontSize: 9 }} />
                   <ReferenceLine y={data.technicalLevels.r1} stroke="#f43f5e" strokeDasharray="3 3" opacity={0.5} />
                   <ReferenceLine y={data.technicalLevels.s1} stroke="#10b981" strokeDasharray="3 3" opacity={0.5} />
                 </>
              )}

            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* RSI OSCILLATOR PANE */}
        {indicators.rsi && (
          <div className="mt-6 pt-6 border-t border-zinc-800/50 animate-in slide-in-from-top-2 duration-300">
            <div className="flex justify-between items-center mb-4">
               <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">RSI (14) Oscillator</span>
               <div className="flex gap-4">
                  <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-rose-500/30" /><span className="text-[8px] font-bold text-rose-500 uppercase">Overbought (70)</span></div>
                  <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500/30" /><span className="text-[8px] font-bold text-emerald-500 uppercase">Oversold (30)</span></div>
               </div>
            </div>
            <div className="h-[100px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={indicatorData}>
                  <defs>
                    <linearGradient id="rsiGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.2}/>
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <YAxis domain={[0, 100]} hide />
                  <XAxis dataKey="label" hide />
                  <ReferenceLine y={70} stroke="#f43f5e" strokeDasharray="3 3" opacity={0.3} />
                  <ReferenceLine y={30} stroke="#10b981" strokeDasharray="3 3" opacity={0.3} />
                  <Tooltip content={<div className="bg-zinc-950 border border-zinc-800 p-2 text-[10px] mono text-white rounded">RSI: {`{value}`}</div>} />
                  <Area type="monotone" dataKey="rsi" stroke="#06b6d4" fill="url(#rsiGrad)" strokeWidth={1.5} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* INSTITUTIONAL REFERENCES (SOURCES) */}
      {data.sources && data.sources.length > 0 && (
        <div className="bg-zinc-900/20 border-t border-zinc-800 p-8 pt-10 mt-12">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1">
              <h3 className="text-[10px] font-black uppercase text-zinc-500 tracking-[0.3em]">Institutional References</h3>
              <p className="text-[9px] font-bold text-zinc-700 uppercase">Verification & Grounding Logic Protocol 4.0</p>
            </div>
            <div className="flex flex-wrap gap-3">
              {data.sources.map((source, idx) => (
                <a 
                  key={idx} 
                  href={source.uri} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-bold text-zinc-400 hover:text-white hover:border-blue-500/50 transition-all mono uppercase flex items-center gap-2 group"
                >
                  <svg className="w-3 h-3 text-zinc-600 group-hover:text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                  {source.title.length > 20 ? source.title.substring(0, 20) + '...' : source.title}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const CustomTooltip = ({ active, payload, label, currency, indicators }: any) => {
  if (active && payload && payload.length) {
    const priceData = payload.find((p: any) => p.dataKey === 'price');
    const smaData = payload.find((p: any) => p.dataKey === 'sma');
    const emaData = payload.find((p: any) => p.dataKey === 'ema');
    const rsiData = payload.find((p: any) => p.dataKey === 'rsi');

    return (
      <div className="bg-zinc-950 border border-zinc-800 p-4 rounded-xl shadow-[0_0_30px_rgba(0,0,0,0.5)] min-w-[160px]">
        <p className="text-[10px] font-black text-zinc-500 uppercase mb-3 mono border-b border-zinc-800 pb-2">{label}</p>
        <div className="space-y-2">
          {priceData && (
            <div className="flex justify-between items-center gap-4">
              <span className="text-[9px] font-bold text-zinc-400 uppercase">Price</span>
              <span className="text-sm font-black text-white mono">{currency}{priceData.value.toLocaleString()}</span>
            </div>
          )}
          {indicators.sma && smaData && (
            <div className="flex justify-between items-center gap-4">
              <span className="text-[9px] font-bold text-amber-500 uppercase">SMA</span>
              <span className="text-[11px] font-black text-amber-400 mono">{currency}{smaData.value.toLocaleString()}</span>
            </div>
          )}
          {indicators.ema && emaData && (
            <div className="flex justify-between items-center gap-4">
              <span className="text-[9px] font-bold text-purple-500 uppercase">EMA</span>
              <span className="text-[11px] font-black text-purple-400 mono">{currency}{emaData.value.toLocaleString()}</span>
            </div>
          )}
          {indicators.rsi && rsiData && (
            <div className="flex justify-between items-center gap-4">
              <span className="text-[9px] font-bold text-cyan-500 uppercase">RSI</span>
              <span className="text-[11px] font-black text-cyan-400 mono">{rsiData.value}</span>
            </div>
          )}
        </div>
      </div>
    );
  }
  return null;
};

export default AnalysisView;
