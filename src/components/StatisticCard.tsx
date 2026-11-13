import React from 'react';

interface StatisticCardProps {
  count: string;
  label: string;
  iconName?: string;
}

export const StatisticCard: React.FC<StatisticCardProps> = ({ count, label }) => {
  return (
    <div className="bg-white rounded-lg border border-[#DEE2E6] p-5 text-center flex flex-col items-center justify-center shadow-xs hover:border-[#1054A3]/20 transition-colors">
      <div className="space-y-0.5">
        <div className="text-2xl md:text-3xl font-extrabold text-[#1054A3] tracking-tight font-sans tabular-nums">
          {count}
        </div>
        <div className="text-[11px] font-bold text-[#5C677D] uppercase tracking-wide">
          {label}
        </div>
      </div>
    </div>
  );
};
