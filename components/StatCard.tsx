
import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  subValue?: string;
  icon?: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  customClasses?: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, subValue, icon, trend, customClasses }) => {
  const trendColor = trend === 'up' ? 'text-emerald-400' : trend === 'down' ? 'text-rose-400' : 'text-zinc-400';
  const defaultClasses = "bg-zinc-900/50 border-zinc-800";
  const activeClasses = customClasses || defaultClasses;

  return (
    <div className={`border rounded-xl p-4 transition-all duration-300 hover:scale-[1.02] ${activeClasses}`}>
      <div className="flex justify-between items-start mb-2">
        <span className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest">{label}</span>
        <div className="text-zinc-500">{icon}</div>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-bold tracking-tight text-white mono">{value}</span>
        {subValue && (
          <span className={`text-[10px] font-bold uppercase tracking-tight px-1.5 py-0.5 rounded bg-black/20 ${trendColor}`}>
            {subValue}
          </span>
        )}
      </div>
    </div>
  );
};

export default StatCard;
